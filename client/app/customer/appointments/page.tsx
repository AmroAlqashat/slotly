'use client';

import { useState } from 'react';
import Link from 'next/link';
import { CalendarDays, Clock, MapPin } from 'lucide-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { EmptyState } from '@/components/empty-state';
import { useMe } from '@/hooks/use-me';
import { api } from '@/lib/api';
import { formatDate, formatTime } from '@/lib/dates';
import { cn } from '@/lib/utils';
import type { Appointment } from '@/lib/types';

type Tab = 'upcoming' | 'past';

const statusStyles: Record<Appointment['status'], string> = {
  PENDING: 'bg-amber-100 text-amber-800',
  CONFIRMED: 'bg-emerald-100 text-emerald-800',
  COMPLETED: 'bg-muted text-muted-foreground',
};

export default function AppointmentsPage() {
  const queryClient = useQueryClient();
  const { data: me } = useMe();
  const customerId = me?.customerId;
  const [tab, setTab] = useState<Tab>('upcoming');
  const [confirmingId, setConfirmingId] = useState<string | null>(null);

  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ['appointments', tab],
    queryFn: () =>
      api<Appointment[]>(`/customers/${customerId}/appointments?tab=${tab}`),
    enabled: !!customerId,
  });

  const cancel = useMutation({
    mutationFn: (appointmentId: string) =>
      api(`/customers/${customerId}/appointments/${appointmentId}`, {
        method: 'DELETE',
      }),
    onSuccess: () => {
      setConfirmingId(null);
      queryClient.invalidateQueries({ queryKey: ['appointments'] });
      queryClient.invalidateQueries({ queryKey: ['slots'] });
    },
  });

  const appointments = data ?? [];

  return (
    <main className="mx-auto max-w-5xl px-6 py-10">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold">My appointments</h1>
        <p className="mt-1 text-muted-foreground">
          Your upcoming bookings and past visits.
        </p>
      </div>

      <div className="mb-6 inline-flex rounded-lg border p-1">
        {(['upcoming', 'past'] as const).map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => setTab(value)}
            className={cn(
              'rounded-md px-4 py-1.5 text-sm font-medium capitalize transition-colors',
              tab === value
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {value}
          </button>
        ))}
      </div>

      {cancel.isError && (
        <p className="mb-4 rounded-md bg-destructive/10 p-3 text-sm text-destructive">
          {cancel.error.message}
        </p>
      )}

      {isPending ? (
        <div className="flex flex-col gap-3">
          {Array.from({ length: 3 }, (_, index) => (
            <div
              key={index}
              className="h-28 animate-pulse rounded-xl bg-muted"
            />
          ))}
        </div>
      ) : isError ? (
        <EmptyState
          title="Could not load appointments"
          description="Something went wrong. Please try again."
        >
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            Try again
          </Button>
        </EmptyState>
      ) : appointments.length === 0 ? (
        <EmptyState
          title={
            tab === 'upcoming' ? 'No upcoming appointments' : 'No past visits'
          }
          description={
            tab === 'upcoming'
              ? 'Find a business and book your next appointment.'
              : 'Completed appointments will show up here.'
          }
        >
          {tab === 'upcoming' && (
            <Link
              href="/customer/businesses"
              className={buttonVariants({ size: 'sm' })}
            >
              Browse businesses
            </Link>
          )}
        </EmptyState>
      ) : (
        <div className="flex flex-col gap-3">
          {appointments.map((appointment) => (
            <Card key={appointment.id}>
              <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/customer/businesses/${appointment.business.id}`}
                      className="font-semibold hover:underline"
                    >
                      {appointment.business.businessName}
                    </Link>
                    <span
                      className={cn(
                        'rounded-full px-2 py-0.5 text-xs font-medium capitalize',
                        statusStyles[appointment.status],
                      )}
                    >
                      {appointment.status.toLowerCase()}
                    </span>
                  </div>
                  <p className="text-sm">
                    {appointment.service.name} · {appointment.price} JOD
                  </p>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                    <span className="flex items-center gap-1.5">
                      <CalendarDays className="size-4" />
                      {formatDate(appointment.startsAt)}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Clock className="size-4" />
                      {formatTime(appointment.startsAt)} –{' '}
                      {formatTime(appointment.endsAt)}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <MapPin className="size-4" />
                      {appointment.business.address}
                    </span>
                  </div>
                </div>

                {appointment.status !== 'COMPLETED' &&
                  (confirmingId === appointment.id ? (
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setConfirmingId(null)}
                        disabled={cancel.isPending}
                      >
                        Keep
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => cancel.mutate(appointment.id)}
                        disabled={cancel.isPending}
                      >
                        {cancel.isPending ? 'Cancelling…' : 'Yes, cancel'}
                      </Button>
                    </div>
                  ) : (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        cancel.reset();
                        setConfirmingId(appointment.id);
                      }}
                    >
                      Cancel
                    </Button>
                  ))}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </main>
  );
}
