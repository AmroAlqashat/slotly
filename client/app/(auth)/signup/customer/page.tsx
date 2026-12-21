'use client';

import Link from 'next/link';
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
import {
  confirmPasswordField,
  emailField,
  nameField,
  newPasswordField,
  phoneField,
} from '@/lib/schemas';
import { useLoginRedirect } from '@/hooks/use-login-redirect';

const customerSignupSchema = z
  .object({
    firstName: nameField('First name'),
    lastName: nameField('Last name'),
    email: emailField,
    phone: phoneField,
    password: newPasswordField,
    confirmPassword: confirmPasswordField,
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });

type CustomerSignupForm = z.infer<typeof customerSignupSchema>;

export default function CustomerSignupPage() {
  const loginRedirect = useLoginRedirect();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<CustomerSignupForm>({
    resolver: zodResolver(customerSignupSchema),
  });

  const { mutate, isPending } = useMutation({
    mutationFn: async (data: CustomerSignupForm) => {
      await api('/auth/signup/customer', {
        method: 'POST',
        body: JSON.stringify(data),
      });
      await api('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: data.email, password: data.password }),
      });
    },
    onSuccess: loginRedirect,
    onError: (error) => setFormErrors(error, setError),
  });

  function onSubmit(data: CustomerSignupForm) {
    mutate(data);
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle>Create your account</CardTitle>
        <CardDescription>
          Sign up to find businesses and book appointments.
        </CardDescription>
      </CardHeader>

      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <CardContent className="flex flex-col gap-4">
          {errors.root && (
            <p className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
              {errors.root.message}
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
            label="Email"
            htmlFor="email"
            error={errors.email?.message}
          >
            <Input
              id="email"
              type="email"
              placeholder="you@example.com"
              aria-invalid={!!errors.email}
              {...register('email')}
            />
          </FormField>

          <FormField
            label="Phone"
            htmlFor="phone"
            error={errors.phone?.message}
          >
            <Input
              id="phone"
              type="tel"
              placeholder="+962791234567"
              aria-invalid={!!errors.phone}
              {...register('phone')}
            />
          </FormField>

          <FormField
            label="Password"
            htmlFor="password"
            error={errors.password?.message}
            hint="At least 8 characters, with 1 uppercase letter, 1 number, and 1 symbol."
          >
            <Input
              id="password"
              type="password"
              aria-invalid={!!errors.password}
              {...register('password')}
            />
          </FormField>

          <FormField
            label="Confirm password"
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
        </CardContent>

        <CardFooter className="mt-6 flex flex-col gap-4">
          <Button type="submit" className="w-full" disabled={isPending}>
            {isPending ? 'Creating account…' : 'Sign up'}
          </Button>
          <p className="text-sm text-muted-foreground">
            Already have an account?{' '}
            <Link href="/login" className="underline">
              Log in
            </Link>
          </p>
          <p className="text-sm text-muted-foreground">
            Own a business?{' '}
            <Link href="/signup/business" className="underline">
              List it on Slotly
            </Link>
          </p>
        </CardFooter>
      </form>
    </Card>
  );
}
