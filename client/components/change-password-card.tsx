'use client';

import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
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
import { FormField } from '@/components/form-field';
import { api } from '@/lib/api';
import { setFormErrors } from '@/lib/form-errors';
import { confirmPasswordField, newPasswordField } from '@/lib/schemas';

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

export function ChangePasswordCard({ endpoint }: { endpoint: string }) {
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors },
  } = useForm<PasswordForm>({ resolver: zodResolver(passwordSchema) });

  const { mutate, isPending, isSuccess } = useMutation({
    mutationFn: (data: PasswordForm) =>
      api(endpoint, {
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
