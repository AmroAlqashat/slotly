'use client';

import { useState } from 'react';
import { CalendarDays, Clock, Phone } from 'lucide-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { EmptyState } from '@/components/empty-state';
import { StatusBadge } from '@/components/status-badge';
import { TabSwitcher } from '@/components/tab-switcher';
import { api } from '@/lib/api';
import { formatDate, formatTime } from '@/lib/dates';
import type { BusinessAppointment } from '@/lib/types';

type Tab = 'upcoming' | 'past';
type Action = 'confirm' | 'complete' | 'reject';

export default function BusinessAppointmentsPage() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<Tab>('upcoming');
  const [rejectingId, setRejectingId] = useState<string | null>(null);

  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ['business-appointments', tab],
    queryFn: () =>
      api<BusinessAppointment[]>(`/businesses/appointments?tab=${tab}`),
  });

  const update = useMutation({
    mutationFn: ({ id, action }: { id: string; action: Action }) =>
      action === 'reject'
        ? api(`/businesses/appointments/${id}`, { method: 'DELETE' })
        : api(`/businesses/appointments/${id}/${action}`, { method: 'PATCH' }),
    onSuccess: () => {
      setRejectingId(null);
      queryClient.invalidateQueries({ queryKey: ['business-appointments'] });
    },
  });

  const appointments = data ?? [];
  const now = new Date();

  return (
    <main className="mx-auto max-w-6xl px-6 py-12">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold">Appointments</h1>
        <p className="mt-1 text-muted-foreground">
          Confirm new bookings and mark visits as completed.
        </p>
      </div>

      <TabSwitcher
        tabs={['upcoming', 'past'] as const}
        value={tab}
        onChange={(value) => {
          update.reset();
          setTab(value);
        }}
      />

      {update.isError && (
        <p className="mb-4 rounded-md bg-destructive/10 p-3 text-sm text-destructive">
          {update.error.message}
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
              ? 'New bookings from customers will show up here.'
              : 'Completed appointments will show up here.'
          }
        />
      ) : (
        <div className="flex flex-col gap-3">
          {appointments.map((appointment) => {
            const isBusy =
              update.isPending && update.variables.id === appointment.id;
            const hasStarted = new Date(appointment.startsAt) <= now;

            return (
              <Card key={appointment.id}>
                <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold">
                        {appointment.customer.firstName}{' '}
                        {appointment.customer.lastName}
                      </span>
                      <StatusBadge status={appointment.status} />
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
                        <Phone className="size-4" />
                        {appointment.customer.phone}
                      </span>
                    </div>
                  </div>

                  {appointment.status === 'PENDING' &&
                    (rejectingId === appointment.id ? (
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setRejectingId(null)}
                          disabled={isBusy}
                        >
                          Keep
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() =>
                            update.mutate({
                              id: appointment.id,
                              action: 'reject',
                            })
                          }
                          disabled={isBusy}
                        >
                          {isBusy ? 'Rejecting…' : 'Yes, reject'}
                        </Button>
                      </div>
                    ) : (
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            update.reset();
                            setRejectingId(appointment.id);
                          }}
                          disabled={isBusy}
                        >
                          Reject
                        </Button>
                        <Button
                          size="sm"
                          onClick={() =>
                            update.mutate({
                              id: appointment.id,
                              action: 'confirm',
                            })
                          }
                          disabled={isBusy}
                        >
                          {isBusy ? 'Confirming…' : 'Confirm'}
                        </Button>
                      </div>
                    ))}

                  {appointment.status === 'CONFIRMED' && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        update.mutate({
                          id: appointment.id,
                          action: 'complete',
                        })
                      }
                      disabled={!hasStarted || isBusy}
                      title={
                        hasStarted
                          ? undefined
                          : 'You can complete it after it starts.'
                      }
                    >
                      {isBusy ? 'Saving…' : 'Mark completed'}
                    </Button>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </main>
  );
}
