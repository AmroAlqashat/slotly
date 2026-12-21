'use client';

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
import { EmptyState } from '@/components/empty-state';
import { FormField } from '@/components/form-field';
import { LoadingScreen } from '@/components/loading-screen';
import { useMe } from '@/hooks/use-me';
import { api } from '@/lib/api';
import { setFormErrors } from '@/lib/form-errors';
import {
  confirmPasswordField,
  emailField,
  nameField,
  newPasswordField,
  phoneField,
} from '@/lib/schemas';
import type { CustomerProfile } from '@/lib/types';

const detailsSchema = z.object({
  firstName: nameField('First name'),
  lastName: nameField('Last name'),
  email: emailField,
  phone: phoneField,
  currentPassword: z.string(),
});

type DetailsForm = z.infer<typeof detailsSchema>;

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required.'),
    password: newPasswordField,
    confirmPassword: confirmPasswordField,
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });

type PasswordForm = z.infer<typeof passwordSchema>;

export default function ProfilePage() {
  const { data: me } = useMe();
  const customerId = me?.customerId;

  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ['customer', customerId],
    queryFn: () => api<CustomerProfile>(`/customers/${customerId}`),
    enabled: !!customerId,
  });

  if (isPending) return <LoadingScreen />;

  return (
    <main className="mx-auto max-w-2xl px-6 py-10">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold">Profile</h1>
        <p className="mt-1 text-muted-foreground">
          Manage your details and password.
        </p>
      </div>

      {isError ? (
        <EmptyState
          title="Could not load your profile"
          description="Something went wrong. Please try again."
        >
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            Try again
          </Button>
        </EmptyState>
      ) : (
        <div className="flex flex-col gap-6">
          <DetailsCard profile={data} />
          <PasswordCard customerId={data.id} />
        </div>
      )}
    </main>
  );
}

function DetailsCard({ profile }: { profile: CustomerProfile }) {
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    setError,
    watch,
    reset,
    formState: { errors, isDirty },
  } = useForm<DetailsForm>({
    resolver: zodResolver(detailsSchema),
    defaultValues: { ...profile, currentPassword: '' },
  });

  const emailChanged = watch('email').trim().toLowerCase() !== profile.email;

  const { mutate, isPending, isSuccess } = useMutation({
    mutationFn: ({ email, currentPassword, ...data }: DetailsForm) =>
      api<CustomerProfile>(`/customers/${profile.id}`, {
        method: 'PATCH',
        body: JSON.stringify(
          emailChanged ? { ...data, email, currentPassword } : data,
        ),
      }),
    onSuccess: (updated) => {
      queryClient.setQueryData(['customer', profile.id], updated);
      queryClient.invalidateQueries({ queryKey: ['me'] });
      reset({ ...updated, currentPassword: '' });
    },
    onError: (error) => setFormErrors(error, setError),
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Your details</CardTitle>
        <CardDescription>How businesses see and contact you.</CardDescription>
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
              Your details were saved.
            </p>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="First name"
              htmlFor="firstName"
              error={errors.firstName?.message}
            >
              <Input
                id="firstName"
                aria-invalid={!!errors.firstName}
                {...register('firstName')}
              />
            </FormField>
            <FormField
              label="Last name"
              htmlFor="lastName"
              error={errors.lastName?.message}
            >
              <Input
                id="lastName"
                aria-invalid={!!errors.lastName}
                {...register('lastName')}
              />
            </FormField>
          </div>

          <FormField
            label="Phone"
            htmlFor="phone"
            error={errors.phone?.message}
          >
            <Input
              id="phone"
              type="tel"
              aria-invalid={!!errors.phone}
              {...register('phone')}
            />
          </FormField>

          <FormField
            label="Email"
            htmlFor="email"
            error={errors.email?.message}
          >
            <Input
              id="email"
              type="email"
              aria-invalid={!!errors.email}
              {...register('email')}
            />
          </FormField>

          {emailChanged && (
            <FormField
              label="Current password"
              htmlFor="detailsCurrentPassword"
              error={errors.currentPassword?.message}
              hint="Required to change your email."
            >
              <Input
                id="detailsCurrentPassword"
                type="password"
                aria-invalid={!!errors.currentPassword}
                {...register('currentPassword')}
              />
            </FormField>
          )}
        </CardContent>

        <CardFooter className="mt-6 justify-end">
          <Button type="submit" disabled={!isDirty || isPending}>
            {isPending ? 'Saving…' : 'Save changes'}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}

function PasswordCard({ customerId }: { customerId: string }) {
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors },
  } = useForm<PasswordForm>({ resolver: zodResolver(passwordSchema) });

  const { mutate, isPending, isSuccess } = useMutation({
    mutationFn: (data: PasswordForm) =>
      api(`/customers/${customerId}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
    onSuccess: () => reset(),
    onError: (error) => setFormErrors(error, setError),
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Change password</CardTitle>
        <CardDescription>
          Use a strong password you don&apos;t use elsewhere.
        </CardDescription>
      </CardHeader>

      <form onSubmit={handleSubmit((data) => mutate(data))} noValidate>
        <CardContent className="flex flex-col gap-4">
          {errors.root && (
            <p className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
              {errors.root.message}
            </p>
          )}
          {isSuccess && (
            <p className="rounded-md bg-emerald-50 p-3 text-sm text-emerald-800">
              Your password was changed.
            </p>
          )}

          <FormField
            label="Current password"
            htmlFor="currentPassword"
            error={errors.currentPassword?.message}
          >
            <Input
              id="currentPassword"
              type="password"
              aria-invalid={!!errors.currentPassword}
              {...register('currentPassword')}
            />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="New password"
              htmlFor="password"
              error={errors.password?.message}
            >
              <Input
                id="password"
                type="password"
                aria-invalid={!!errors.password}
                {...register('password')}
              />
            </FormField>
            <FormField
              label="Confirm new password"
              htmlFor="confirmPassword"
              error={errors.confirmPassword?.message}
            >
              <Input
                id="confirmPassword"
                type="password"
                aria-invalid={!!errors.confirmPassword}
                {...register('confirmPassword')}
              />
            </FormField>
          </div>
          <p className="text-xs text-muted-foreground">
            At least 8 characters, with 1 uppercase letter, 1 number, and 1
            symbol.
          </p>
        </CardContent>

        <CardFooter className="mt-6 justify-end">
          <Button type="submit" disabled={isPending}>
            {isPending ? 'Changing…' : 'Change password'}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
