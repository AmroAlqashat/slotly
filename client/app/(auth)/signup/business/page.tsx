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
import { Label } from '@/components/ui/label';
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
              <div className="flex flex-col gap-2">
                <Label htmlFor="ownerFirstName">First name</Label>
                <Input
                  id="ownerFirstName"
                  aria-invalid={!!errors.ownerFirstName}
                  {...register('ownerFirstName')}
                />
                {errors.ownerFirstName && (
                  <p className="text-sm text-destructive">
                    {errors.ownerFirstName.message}
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="ownerLastName">Last name</Label>
                <Input
                  id="ownerLastName"
                  aria-invalid={!!errors.ownerLastName}
                  {...register('ownerLastName')}
                />
                {errors.ownerLastName && (
                  <p className="text-sm text-destructive">
                    {errors.ownerLastName.message}
                  </p>
                )}
              </div>
            </div>
          </section>

          <section className="flex flex-col gap-4">
            <h3 className="font-medium">Business</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor="businessName">Business name</Label>
                <Input
                  id="businessName"
                  aria-invalid={!!errors.businessName}
                  {...register('businessName')}
                />
                {errors.businessName && (
                  <p className="text-sm text-destructive">
                    {errors.businessName.message}
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="businessCategory">Category</Label>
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
                {errors.businessCategory && (
                  <p className="text-sm text-destructive">
                    {errors.businessCategory.message}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                aria-invalid={!!errors.description}
                {...register('description')}
                placeholder="Tell customers what you offer."
              />
              {errors.description && (
                <p className="text-sm text-destructive">
                  {errors.description.message}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="address">Address</Label>
              <Input
                id="address"
                aria-invalid={!!errors.address}
                {...register('address')}
              />
              {errors.address && (
                <p className="text-sm text-destructive">
                  {errors.address.message}
                </p>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor="phone">Phone</Label>
                <Input
                  id="phone"
                  aria-invalid={!!errors.phone}
                  {...register('phone')}
                  type="tel"
                  placeholder="+962791234567"
                />
                {errors.phone && (
                  <p className="text-sm text-destructive">
                    {errors.phone.message}
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="secondaryPhone">
                  Secondary phone{' '}
                  <span className="text-muted-foreground">(optional)</span>
                </Label>
                <Input
                  id="secondaryPhone"
                  aria-invalid={!!errors.secondaryPhone}
                  {...register('secondaryPhone')}
                  type="tel"
                  placeholder="+962791234567"
                />
                {errors.secondaryPhone && (
                  <p className="text-sm text-destructive">
                    {errors.secondaryPhone.message}
                  </p>
                )}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor="openingTime">Opens at</Label>
                <Input
                  id="openingTime"
                  aria-invalid={!!errors.openingTime}
                  {...register('openingTime')}
                  type="time"
                />
                {errors.openingTime && (
                  <p className="text-sm text-destructive">
                    {errors.openingTime.message}
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="closingTime">Closes at</Label>
                <Input
                  id="closingTime"
                  aria-invalid={!!errors.closingTime}
                  {...register('closingTime')}
                  type="time"
                />
                {errors.closingTime && (
                  <p className="text-sm text-destructive">
                    {errors.closingTime.message}
                  </p>
                )}
              </div>
            </div>
          </section>

          <section className="flex flex-col gap-4">
            <h3 className="font-medium">Account</h3>
            <div className="flex flex-col gap-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                aria-invalid={!!errors.email}
                {...register('email')}
                type="email"
                placeholder="you@example.com"
              />
              {errors.email && (
                <p className="text-sm text-destructive">
                  {errors.email.message}
                </p>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  aria-invalid={!!errors.password}
                  {...register('password')}
                  type="password"
                />
                {errors.password && (
                  <p className="text-sm text-destructive">
                    {errors.password.message}
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="confirmPassword">Confirm password</Label>
                <Input
                  id="confirmPassword"
                  aria-invalid={!!errors.confirmPassword}
                  {...register('confirmPassword')}
                  type="password"
                />
                {errors.confirmPassword && (
                  <p className="text-sm text-destructive">
                    {errors.confirmPassword.message}
                  </p>
                )}
              </div>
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
