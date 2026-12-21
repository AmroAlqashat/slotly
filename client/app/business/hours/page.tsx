'use client';

import { z } from 'zod';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { EmptyState } from '@/components/empty-state';
import { LoadingScreen } from '@/components/loading-screen';
import { api } from '@/lib/api';
import { setFormErrors } from '@/lib/form-errors';
import { TIME_REGEX } from '@/lib/schemas';
import type { Availability } from '@/lib/types';

const DAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

const daySchema = z
  .object({
    dayOfWeek: z.number(),
    isOpen: z.boolean(),
    startTime: z.string(),
    endTime: z.string(),
  })
  .refine(
    (day) =>
      !day.isOpen ||
      (TIME_REGEX.test(day.startTime) && TIME_REGEX.test(day.endTime)),
    { message: 'Enter both times.', path: ['endTime'] },
  )
  .refine((day) => !day.isOpen || day.endTime > day.startTime, {
    message: 'Closing must be after opening.',
    path: ['endTime'],
  });

const hoursSchema = z.object({ days: z.array(daySchema) });

type HoursForm = z.infer<typeof hoursSchema>;

function toFormValues(availability: Availability[]): HoursForm {
  return {
    days: DAYS.map((_, dayOfWeek) => {
      const day = availability.find((item) => item.dayOfWeek === dayOfWeek);
      return {
        dayOfWeek,
        isOpen: !!day,
        startTime: day?.startTime ?? '09:00',
        endTime: day?.endTime ?? '17:00',
      };
    }),
  };
}

export default function HoursPage() {
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ['business-availability'],
    queryFn: () => api<Availability[]>('/businesses/availability'),
  });

  if (isPending) return <LoadingScreen />;

  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold">Working hours</h1>
        <p className="mt-1 text-muted-foreground">
          Customers can only book inside these hours.
        </p>
      </div>

      {isError ? (
        <EmptyState
          title="Could not load your hours"
          description="Something went wrong. Please try again."
        >
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            Try again
          </Button>
        </EmptyState>
      ) : (
        <HoursCard availability={data} />
      )}
    </main>
  );
}

function HoursCard({ availability }: { availability: Availability[] }) {
  const queryClient = useQueryClient();

  const {
    handleSubmit,
    setError,
    reset,
    control,
    register,
    watch,
    formState: { errors, isDirty },
  } = useForm<HoursForm>({
    resolver: zodResolver(hoursSchema),
    defaultValues: toFormValues(availability),
  });

  const { fields } = useFieldArray({ control, name: 'days' });

  const { mutate, isPending, isSuccess } = useMutation({
    mutationFn: (data: HoursForm) =>
      api<Availability[]>('/businesses/availability', {
        method: 'PUT',
        body: JSON.stringify({
          days: data.days
            .filter((day) => day.isOpen)
            .map(({ dayOfWeek, startTime, endTime }) => ({
              dayOfWeek,
              startTime,
              endTime,
            })),
        }),
      }),
    onSuccess: (updated) => {
      queryClient.setQueryData(['business-availability'], updated);
      queryClient.invalidateQueries({ queryKey: ['slots'] });
      reset(toFormValues(updated));
    },
    onError: (error) => setFormErrors(error, setError),
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Weekly schedule</CardTitle>
        <CardDescription>
          Uncheck a day to close it. Times are in Amman time.
        </CardDescription>
      </CardHeader>

      <form onSubmit={handleSubmit((data) => mutate(data))} noValidate>
        <CardContent className="flex flex-col gap-4">
          {errors.root && (
            <p className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
              {errors.root.message}
            </p>
          )}
          {isSuccess && !isDirty && (
            <p className="rounded-md bg-emerald-50 p-3 text-sm text-emerald-800">
              Your hours were saved.
            </p>
          )}

          <ul className="flex flex-col divide-y">
            {fields.map((field, index) => {
              const isOpen = watch(`days.${index}.isOpen`);
              const error = errors.days?.[index]?.endTime?.message;

              return (
                <li key={field.id} className="flex flex-col gap-2 py-3">
                  <div className="flex flex-wrap items-center gap-4">
                    <label className="flex w-36 items-center gap-2 text-sm font-medium">
                      <input
                        type="checkbox"
                        {...register(`days.${index}.isOpen`)}
                        className="size-4 accent-primary"
                      />
                      {DAYS[index]}
                    </label>
                    {isOpen ? (
                      <div className="flex items-center gap-2">
                        <Input
                          type="time"
                          className="w-32"
                          aria-label={`${DAYS[index]} opening time`}
                          {...register(`days.${index}.startTime`)}
                          aria-invalid={!!error}
                        />
                        <span className="text-sm text-muted-foreground">
                          to
                        </span>
                        <Input
                          type="time"
                          className="w-32"
                          aria-label={`${DAYS[index]} closing time`}
                          {...register(`days.${index}.endTime`)}
                          aria-invalid={!!error}
                        />
                      </div>
                    ) : (
                      <span className="text-sm text-muted-foreground">
                        Closed
                      </span>
                    )}
                  </div>
                  {error && (
                    <p className="text-sm text-destructive sm:pl-40">{error}</p>
                  )}
                </li>
              );
            })}
          </ul>
        </CardContent>

        <CardFooter className="mt-2 justify-end">
          <Button type="submit" disabled={!isDirty || isPending}>
            {isPending ? 'Saving…' : 'Save hours'}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
