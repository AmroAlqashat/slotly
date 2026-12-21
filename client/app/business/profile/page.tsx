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
import {
  NativeSelect,
  NativeSelectOption,
} from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';
import { ChangePasswordCard } from '@/components/change-password-card';
import { EmptyState } from '@/components/empty-state';
import { FormField } from '@/components/form-field';
import { LoadingScreen } from '@/components/loading-screen';
import { useMe } from '@/hooks/use-me';
import { api } from '@/lib/api';
import { businessCategories } from '@/lib/categories';
import { setFormErrors } from '@/lib/form-errors';
import {
  emailField,
  nameField,
  phoneField,
  secondaryPhoneField,
  textField,
} from '@/lib/schemas';
import type { BusinessProfile } from '@/lib/types';

const profileSchema = z.object({
  ownerFirstName: nameField('Owner first name'),
  ownerLastName: nameField('Owner last name'),
  businessName: nameField('Business name'),
  businessCategory: z.string().min(1, 'Business category is required.'),
  description: textField('Description', 10),
  address: textField('Address', 5),
  phone: phoneField,
  secondaryPhone: secondaryPhoneField,
  email: emailField,
  currentPassword: z.string(),
});

type ProfileForm = z.infer<typeof profileSchema>;

export default function BusinessProfilePage() {
  const { data: me } = useMe();
  const businessId = me?.businessId;

  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ['business-profile', businessId],
    queryFn: () => api<BusinessProfile>(`/businesses/${businessId}/profile`),
    enabled: !!businessId,
  });

  if (isPending) return <LoadingScreen />;

  return (
    <main className="mx-auto max-w-2xl px-6 py-10">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold">Profile</h1>
        <p className="mt-1 text-muted-foreground">
          What customers see about your business, and your account.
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
          <ProfileCard profile={data} />
          <ChangePasswordCard endpoint={`/businesses/${data.id}/profile`} />
        </div>
      )}
    </main>
  );
}

function ProfileCard({ profile }: { profile: BusinessProfile }) {
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    setError,
    watch,
    reset,
    formState: { errors, isDirty },
  } = useForm<ProfileForm>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      ...profile,
      secondaryPhone: profile.secondaryPhone ?? '',
      currentPassword: '',
    },
  });

  const emailChanged = watch('email').trim().toLowerCase() !== profile.email;

  const { mutate, isPending, isSuccess } = useMutation({
    mutationFn: ({ email, currentPassword, ...data }: ProfileForm) =>
      api<BusinessProfile>(`/businesses/${profile.id}/profile`, {
        method: 'PATCH',
        body: JSON.stringify({
          ...data,
          secondaryPhone: data.secondaryPhone || null,
          ...(emailChanged && { email, currentPassword }),
        }),
      }),
    onSuccess: (updated) => {
      queryClient.setQueryData(['business-profile', profile.id], updated);
      queryClient.invalidateQueries({ queryKey: ['me'] });
      reset({
        ...updated,
        secondaryPhone: updated.secondaryPhone ?? '',
        currentPassword: '',
      });
    },
    onError: (error) => setFormErrors(error, setError),
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Business details</CardTitle>
        <CardDescription>Shown on your public business page.</CardDescription>
      </CardHeader>

      <form onSubmit={handleSubmit((data) => mutate(data))} noValidate>
        <CardContent className="flex flex-col gap-8">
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
                  type="tel"
                  aria-invalid={!!errors.phone}
                  {...register('phone')}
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
                  type="tel"
                  aria-invalid={!!errors.secondaryPhone}
                  {...register('secondaryPhone')}
                />
              </FormField>
            </div>
          </section>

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
                htmlFor="profileCurrentPassword"
                error={errors.currentPassword?.message}
                hint="Required to change your email."
              >
                <Input
                  id="profileCurrentPassword"
                  type="password"
                  aria-invalid={!!errors.currentPassword}
                  {...register('currentPassword')}
                />
              </FormField>
            )}
          </section>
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
