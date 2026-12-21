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
import {
  NativeSelect,
  NativeSelectOption,
} from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';
import { businessCategories } from '@/lib/categories';
import { api } from '@/lib/api';
import { setFormErrors } from '@/lib/form-errors';
import {
  PHONE_REGEX,
  TIME_REGEX,
  confirmPasswordField,
  emailField,
  nameField,
  newPasswordField,
  phoneField,
} from '@/lib/schemas';
import { useLoginRedirect } from '@/hooks/use-login-redirect';

const textField = (label: string, min: number) =>
  z
    .string()
    .trim()
    .min(1, `${label} is required.`)
    .min(min, `${label} must be at least ${min} characters long.`)
    .max(200, `${label} cannot exceed 200 characters.`);

const timeField = (label: string) =>
  z
    .string()
    .min(1, `${label} is required.`)
    .regex(TIME_REGEX, `${label} must be in HH:mm format.`);

const businessSignupSchema = z
  .object({
    ownerFirstName: nameField('Owner first name'),
    ownerLastName: nameField('Owner last name'),
    businessName: nameField('Business name'),
    businessCategory: z.string().min(1, 'Business category is required.'),
    description: textField('Description', 10),
    address: textField('Address', 5),
    phone: phoneField,
    secondaryPhone: z
      .string()
      .trim()
      .refine(
        (value) => value === '' || PHONE_REGEX.test(value),
        'Secondary phone must be in international format, e.g. +962791234567.',
      ),
    openingTime: timeField('Opening time'),
    closingTime: timeField('Closing time'),
    email: emailField,
    password: newPasswordField,
    confirmPassword: confirmPasswordField,
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  })
  .refine((data) => data.closingTime > data.openingTime, {
    message: 'Closing time must be after opening time.',
    path: ['closingTime'],
  });

type BusinessSignupForm = z.infer<typeof businessSignupSchema>;

export default function BusinessSignupPage() {
  const loginRedirect = useLoginRedirect();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<BusinessSignupForm>({
    resolver: zodResolver(businessSignupSchema),
    defaultValues: { businessCategory: '' },
  });

  const { mutate, isPending } = useMutation({
    mutationFn: async (data: BusinessSignupForm) => {
      await api('/auth/signup/business', {
        method: 'POST',
        body: JSON.stringify({
          ...data,
          secondaryPhone: data.secondaryPhone || undefined,
        }),
      });
      await api('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: data.email, password: data.password }),
      });
    },
    onSuccess: loginRedirect,
    onError: (error) => setFormErrors(error, setError),
  });

  function onSubmit(data: BusinessSignupForm) {
    mutate(data);
  }

  return (
    <Card className="w-full max-w-2xl">
      <CardHeader>
        <CardTitle>List your business</CardTitle>
        <CardDescription>
          Create a business account and start taking bookings.
        </CardDescription>
      </CardHeader>

      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <CardContent className="flex flex-col gap-8">
          {errors.root && (
            <p className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
              {errors.root.message}
            </p>
          )}

          <section className="flex flex-col gap-4">
            <h3 className="font-medium">Owner</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                label="First name"
                htmlFor="ownerFirstName"
                error={errors.ownerFirstName?.message}
              >
                <Input
                  id="ownerFirstName"
                  aria-invalid={!!errors.ownerFirstName}
                  {...register('ownerFirstName')}
                />
              </FormField>

              <FormField
                label="Last name"
                htmlFor="ownerLastName"
                error={errors.ownerLastName?.message}
              >
                <Input
                  id="ownerLastName"
                  aria-invalid={!!errors.ownerLastName}
                  {...register('ownerLastName')}
                />
              </FormField>
            </div>
          </section>

          <section className="flex flex-col gap-4">
            <h3 className="font-medium">Business</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                label="Business name"
                htmlFor="businessName"
                error={errors.businessName?.message}
              >
                <Input
                  id="businessName"
                  aria-invalid={!!errors.businessName}
                  {...register('businessName')}
                />
              </FormField>

              <FormField
                label="Category"
                htmlFor="businessCategory"
                error={errors.businessCategory?.message}
              >
                <NativeSelect
                  id="businessCategory"
                  className="w-full"
                  aria-invalid={!!errors.businessCategory}
                  {...register('businessCategory')}
                >
                  <NativeSelectOption value="" disabled>
                    Select a category
                  </NativeSelectOption>
                  {businessCategories.map(({ value, label }) => (
                    <NativeSelectOption key={value} value={value}>
                      {label}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </FormField>
            </div>

            <FormField
              label="Description"
              htmlFor="description"
              error={errors.description?.message}
            >
              <Textarea
                id="description"
                aria-invalid={!!errors.description}
                {...register('description')}
                placeholder="Tell customers what you offer."
              />
            </FormField>

            <FormField
              label="Address"
              htmlFor="address"
              error={errors.address?.message}
            >
              <Input
                id="address"
                aria-invalid={!!errors.address}
                {...register('address')}
              />
            </FormField>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                label="Phone"
                htmlFor="phone"
                error={errors.phone?.message}
              >
                <Input
                  id="phone"
                  aria-invalid={!!errors.phone}
                  {...register('phone')}
                  type="tel"
                  placeholder="+962791234567"
                />
              </FormField>

              <FormField
                label={
                  <>
                    Secondary phone{' '}
                    <span className="text-muted-foreground">(optional)</span>
                  </>
                }
                htmlFor="secondaryPhone"
                error={errors.secondaryPhone?.message}
              >
                <Input
                  id="secondaryPhone"
                  aria-invalid={!!errors.secondaryPhone}
                  {...register('secondaryPhone')}
                  type="tel"
                  placeholder="+962791234567"
                />
              </FormField>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                label="Opens at"
                htmlFor="openingTime"
                error={errors.openingTime?.message}
              >
                <Input
                  id="openingTime"
                  aria-invalid={!!errors.openingTime}
                  {...register('openingTime')}
                  type="time"
                />
              </FormField>

              <FormField
                label="Closes at"
                htmlFor="closingTime"
                error={errors.closingTime?.message}
              >
                <Input
                  id="closingTime"
                  aria-invalid={!!errors.closingTime}
                  {...register('closingTime')}
                  type="time"
                />
              </FormField>
            </div>
          </section>

          <section className="flex flex-col gap-4">
            <h3 className="font-medium">Account</h3>
            <FormField
              label="Email"
              htmlFor="email"
              error={errors.email?.message}
            >
              <Input
                id="email"
                aria-invalid={!!errors.email}
                {...register('email')}
                type="email"
                placeholder="you@example.com"
              />
            </FormField>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                label="Password"
                htmlFor="password"
                error={errors.password?.message}
              >
                <Input
                  id="password"
                  aria-invalid={!!errors.password}
                  {...register('password')}
                  type="password"
                />
              </FormField>

              <FormField
                label="Confirm password"
                htmlFor="confirmPassword"
                error={errors.confirmPassword?.message}
              >
                <Input
                  id="confirmPassword"
                  aria-invalid={!!errors.confirmPassword}
                  {...register('confirmPassword')}
                  type="password"
                />
              </FormField>
            </div>
            <p className="text-xs text-muted-foreground">
              At least 8 characters, with 1 uppercase letter, 1 number, and 1
              symbol.
            </p>
          </section>
        </CardContent>

        <CardFooter className="mt-6 flex flex-col gap-4">
          <Button type="submit" className="w-full" disabled={isPending}>
            {isPending ? 'Creating account…' : 'Create business account'}
          </Button>
          <p className="text-sm text-muted-foreground">
            Already have an account?{' '}
            <Link href="/login" className="underline">
              Log in
            </Link>
          </p>
          <p className="text-sm text-muted-foreground">
            Looking to book?{' '}
            <Link href="/signup/customer" className="underline">
              Sign up as a customer
            </Link>
          </p>
        </CardFooter>
      </form>
    </Card>
  );
}
