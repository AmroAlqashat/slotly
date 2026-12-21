'use client';

import Link from 'next/link';
import { ArrowLeft, Clock, MapPin, Phone } from 'lucide-react';
import { Button, buttonVariants } from '@/components/ui/button';
import { EmptyState } from '@/components/empty-state';
import { LoadingScreen } from '@/components/loading-screen';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useMe } from '@/hooks/use-me';
import { formatTime, lastBookingDate, todayDate } from '@/lib/dates';
import { cn } from '@/lib/utils';
import { api } from '@/lib/api';
import { categoryLabel } from '@/lib/categories';
import { BussinessDetails } from '@/lib/types';

const DAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

export default function BusinessPage() {
  const { id } = useParams<{ id: string }>();
  const { data, isPending, isError } = useQuery({
    queryKey: ['business', id],
    queryFn: () => api<BussinessDetails>(`/customers/businesses/${id}`),
  });

  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: me } = useMe();
  const [serviceId, setServiceId] = useState<string | null>(null);
  const [date, setDate] = useState(todayDate);
  const [slot, setSlot] = useState<string | null>(null);

  const { data: slots, isPending: slotsPending } = useQuery({
    queryKey: ['slots', id, serviceId, date],
    queryFn: () => {
      const params = new URLSearchParams();
      params.set('serviceId', serviceId!);
      params.set('date', date);
      return api<string[]>(`/customers/businesses/${id}/slots?${params}`);
    },
    enabled: !!serviceId,
  });

  const booking = useMutation({
    mutationFn: () =>
      api(`/customers/${me?.customerId}/appointments`, {
        method: 'POST',
        body: JSON.stringify({ serviceId, startsAt: slot }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['appointments'] });
      router.push('/customer/appointments');
    },
    onError: () =>
      queryClient.invalidateQueries({
        queryKey: ['slots', id, serviceId, date],
      }),
  });

  function selectService(id: string) {
    setServiceId(id);
    setSlot(null);
    booking.reset();
  }

  function selectDate(value: string) {
    setDate(value);
    setSlot(null);
    booking.reset();
  }

  if (isPending) return <LoadingScreen />;

  if (isError) {
    return (
      <main className="mx-auto max-w-5xl px-6 py-10">
        <EmptyState
          title="Business not found"
          description="It may have been removed, or the link is wrong."
        >
          <Link
            href="/customer/businesses"
            className={buttonVariants({ variant: 'outline', size: 'sm' })}
          >
            Back to businesses
          </Link>
        </EmptyState>
      </main>
    );
  }

  const business = data;
  const selectedService = business.services.find(
    (service) => service.id === serviceId,
  );

  return (
    <main className="mx-auto max-w-5xl px-6 py-10">
      <Link
        href="/customer/businesses"
        className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        All businesses
      </Link>

      <div className="mb-8">
        <p className="text-sm font-medium text-muted-foreground">
          {categoryLabel(business.businessCategory)}
        </p>
        <h1 className="text-3xl font-semibold">{business.businessName}</h1>
        {business.description && (
          <p className="mt-2 max-w-2xl text-muted-foreground">
            {business.description}
          </p>
        )}
        <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <MapPin className="size-4" />
            {business.address}
          </span>
          <span className="flex items-center gap-1.5">
            <Phone className="size-4" />
            {business.phone}
            {business.secondaryPhone && ` · ${business.secondaryPhone}`}
          </span>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="flex flex-col gap-3 lg:col-span-2">
          <h2 className="text-lg font-semibold">Services</h2>
          {business.services.map((service) => (
            <Card key={service.id}>
              <CardHeader>
                <CardTitle>{service.name}</CardTitle>
                {service.description && (
                  <CardDescription>{service.description}</CardDescription>
                )}
              </CardHeader>
              <CardContent className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  <span className="flex items-center gap-1.5">
                    <Clock className="size-4" />
                    {service.durationMinutes} min
                  </span>
                  <span className="font-medium text-foreground">
                    {service.price} JOD
                  </span>
                </div>
                <Button
                  size="sm"
                  variant={service.id === serviceId ? 'secondary' : 'default'}
                  onClick={() => selectService(service.id)}
                >
                  {service.id === serviceId ? 'Selected' : 'Book'}
                </Button>
              </CardContent>
            </Card>
          ))}
        </section>

        <section className="flex flex-col gap-3">
          {selectedService && (
            <>
              <h2 className="text-lg font-semibold">Book</h2>
              <Card>
                <CardHeader>
                  <CardTitle>{selectedService.name}</CardTitle>
                  <CardDescription>
                    {selectedService.durationMinutes} min ·{' '}
                    {selectedService.price} JOD
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-4">
                  <div className="flex flex-col gap-2">
                    <Label htmlFor="date">Date</Label>
                    <Input
                      id="date"
                      type="date"
                      value={date}
                      min={todayDate()}
                      max={lastBookingDate()}
                      onChange={(event) => selectDate(event.target.value)}
                    />
                  </div>

                  <div className="flex flex-col gap-2">
                    <Label>Time</Label>
                    {slotsPending ? (
                      <p className="text-sm text-muted-foreground">
                        Loading times…
                      </p>
                    ) : !slots || slots.length === 0 ? (
                      <p className="text-sm text-muted-foreground">
                        No free times on this day.
                      </p>
                    ) : (
                      <div className="grid grid-cols-3 gap-2">
                        {slots.map((time) => (
                          <button
                            key={time}
                            type="button"
                            onClick={() => setSlot(time)}
                            className={cn(
                              'rounded-md border px-2 py-1.5 text-sm transition-colors hover:bg-muted',
                              time === slot &&
                                'border-primary bg-primary text-primary-foreground hover:bg-primary',
                            )}
                          >
                            {formatTime(time)}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {booking.isError && (
                    <p className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
                      {booking.error.message}
                    </p>
                  )}

                  <Button
                    disabled={!slot || booking.isPending}
                    onClick={() => booking.mutate()}
                  >
                    {booking.isPending ? 'Booking…' : 'Confirm booking'}
                  </Button>
                </CardContent>
              </Card>
            </>
          )}

          <h2 className="text-lg font-semibold">Opening hours</h2>
          <Card>
            <CardContent>
              <ul className="flex flex-col gap-2 text-sm">
                {DAYS.map((day, dayOfWeek) => {
                  const hours = business.availability.find(
                    (slot) => slot.dayOfWeek === dayOfWeek,
                  );
                  return (
                    <li key={day} className="flex justify-between">
                      <span>{day}</span>
                      <span className="text-muted-foreground">
                        {hours
                          ? `${hours.startTime} – ${hours.endTime}`
                          : 'Closed'}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </CardContent>
          </Card>
        </section>
      </div>
    </main>
  );
}
