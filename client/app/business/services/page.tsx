'use client';

import { useState } from 'react';
import { Clock, Plus } from 'lucide-react';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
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
import { Textarea } from '@/components/ui/textarea';
import { EmptyState } from '@/components/empty-state';
import { FormField } from '@/components/form-field';
import { api } from '@/lib/api';
import { setFormErrors } from '@/lib/form-errors';
import { cn } from '@/lib/utils';
import type { BusinessService } from '@/lib/types';

const serviceSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Name is required.')
    .min(2, 'Name must be at least 2 characters long.')
    .max(200, 'Name cannot exceed 200 characters.'),
  description: z
    .string()
    .trim()
    .max(500, 'Description cannot exceed 500 characters.'),
  durationMinutes: z
    .number({ error: 'Duration is required.' })
    .int('Duration must be a whole number of minutes.')
    .min(5, 'Duration must be at least 5 minutes.')
    .max(480, 'Duration cannot exceed 480 minutes.'),
  price: z
    .number({ error: 'Price is required.' })
    .min(0, 'Price cannot be negative.')
    .multipleOf(0.01, 'Price can have up to 2 decimals.'),
});

type ServiceForm = z.infer<typeof serviceSchema>;

export default function ServicesPage() {
  const queryClient = useQueryClient();
  const [editingId, setEditingId] = useState<string | 'new' | null>(null);

  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ['business-services'],
    queryFn: () => api<BusinessService[]>('/businesses/services'),
  });

  const toggle = useMutation({
    mutationFn: (service: BusinessService) =>
      api(`/businesses/services/${service.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !service.isActive }),
      }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ['business-services'] }),
  });

  const services = data ?? [];

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <div className="mb-8 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Services</h1>
          <p className="mt-1 text-muted-foreground">
            What customers can book, how long it takes, and what it costs.
          </p>
        </div>
        {editingId !== 'new' && (
          <Button onClick={() => setEditingId('new')}>
            <Plus />
            Add service
          </Button>
        )}
      </div>

      {toggle.isError && (
        <p className="mb-4 rounded-md bg-destructive/10 p-3 text-sm text-destructive">
          {toggle.error.message}
        </p>
      )}

      <div className="flex flex-col gap-3">
        {editingId === 'new' && (
          <ServiceFormCard onDone={() => setEditingId(null)} />
        )}

        {isPending ? (
          Array.from({ length: 3 }, (_, index) => (
            <div
              key={index}
              className="h-28 animate-pulse rounded-xl bg-muted"
            />
          ))
        ) : isError ? (
          <EmptyState
            title="Could not load services"
            description="Something went wrong. Please try again."
          >
            <Button variant="outline" size="sm" onClick={() => refetch()}>
              Try again
            </Button>
          </EmptyState>
        ) : services.length === 0 && editingId !== 'new' ? (
          <EmptyState
            title="No services yet"
            description="Add your first service so customers can book it."
          />
        ) : (
          services.map((service) =>
            editingId === service.id ? (
              <ServiceFormCard
                key={service.id}
                service={service}
                onDone={() => setEditingId(null)}
              />
            ) : (
              <Card
                key={service.id}
                className={cn(!service.isActive && 'opacity-60')}
              >
                <CardHeader>
                  <div className="flex items-center gap-2">
                    <CardTitle>{service.name}</CardTitle>
                    {!service.isActive && (
                      <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                        Hidden
                      </span>
                    )}
                  </div>
                  {service.description && (
                    <CardDescription>{service.description}</CardDescription>
                  )}
                </CardHeader>
                <CardContent className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    <span className="flex items-center gap-1.5">
                      <Clock className="size-4" />
                      {service.durationMinutes} min
                    </span>
                    <span className="font-medium text-foreground">
                      {service.price} JOD
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => toggle.mutate(service)}
                      disabled={
                        toggle.isPending && toggle.variables.id === service.id
                      }
                    >
                      {service.isActive ? 'Hide' : 'Show'}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setEditingId(service.id)}
                    >
                      Edit
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ),
          )
        )}
      </div>
    </main>
  );
}

function ServiceFormCard({
  service,
  onDone,
}: {
  service?: BusinessService;
  onDone: () => void;
}) {
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<ServiceForm>({
    resolver: zodResolver(serviceSchema),
    defaultValues: service
      ? {
          name: service.name,
          description: service.description ?? '',
          durationMinutes: service.durationMinutes,
          price: Number(service.price),
        }
      : { name: '', description: '' },
  });

  const { mutate, isPending } = useMutation({
    mutationFn: (data: ServiceForm) =>
      service
        ? api(`/businesses/services/${service.id}`, {
            method: 'PATCH',
            body: JSON.stringify({
              ...data,
              description: data.description || null,
            }),
          })
        : api('/businesses/services', {
            method: 'POST',
            body: JSON.stringify({
              ...data,
              description: data.description || undefined,
            }),
          }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['business-services'] });
      onDone();
    },
    onError: (error) => setFormErrors(error, setError),
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>{service ? 'Edit service' : 'New service'}</CardTitle>
      </CardHeader>

      <form onSubmit={handleSubmit((data) => mutate(data))} noValidate>
        <CardContent className="flex flex-col gap-4">
          {errors.root && (
            <p className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
              {errors.root.message}
            </p>
          )}

          <FormField label="Name" htmlFor="name" error={errors.name?.message}>
            <Input
              id="name"
              aria-invalid={!!errors.name}
              {...register('name')}
            />
          </FormField>

          <FormField
            label={
              <>
                Description{' '}
                <span className="text-muted-foreground">(optional)</span>
              </>
            }
            htmlFor="description"
            error={errors.description?.message}
          >
            <Textarea
              id="description"
              aria-invalid={!!errors.description}
              {...register('description')}
            />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="Duration (minutes)"
              htmlFor="durationMinutes"
              error={errors.durationMinutes?.message}
            >
              <Input
                id="durationMinutes"
                type="number"
                min={5}
                max={480}
                step={5}
                aria-invalid={!!errors.durationMinutes}
                {...register('durationMinutes', { valueAsNumber: true })}
              />
            </FormField>
            <FormField
              label="Price (JOD)"
              htmlFor="price"
              error={errors.price?.message}
            >
              <Input
                id="price"
                type="number"
                min={0}
                step={0.01}
                aria-invalid={!!errors.price}
                {...register('price', { valueAsNumber: true })}
              />
            </FormField>
          </div>
        </CardContent>

        <CardFooter className="mt-6 justify-end gap-2">
          <Button type="button" variant="outline" onClick={onDone}>
            Cancel
          </Button>
          <Button type="submit" disabled={isPending}>
            {isPending ? 'Saving…' : service ? 'Save changes' : 'Add service'}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
