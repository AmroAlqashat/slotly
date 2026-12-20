import Link from 'next/link';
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

export default function BusinessSignupPage() {
  return (
    <Card className="w-full max-w-2xl">
      <CardHeader>
        <CardTitle>List your business</CardTitle>
        <CardDescription>
          Create a business account and start taking bookings.
        </CardDescription>
      </CardHeader>

      <form>
        <CardContent className="flex flex-col gap-8">
          {/* form error */}

          <section className="flex flex-col gap-4">
            <h3 className="font-medium">Owner</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor="ownerFirstName">First name</Label>
                <Input id="ownerFirstName" />
                {/* ownerFirstName error */}
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="ownerLastName">Last name</Label>
                <Input id="ownerLastName" />
                {/* ownerLastName error */}
              </div>
            </div>
          </section>

          <section className="flex flex-col gap-4">
            <h3 className="font-medium">Business</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor="businessName">Business name</Label>
                <Input id="businessName" />
                {/* businessName error */}
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="businessCategory">Category</Label>
                <NativeSelect
                  id="businessCategory"
                  className="w-full"
                  defaultValue=""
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
                {/* businessCategory error */}
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                placeholder="Tell customers what you offer."
              />
              {/* description error */}
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="address">Address</Label>
              <Input id="address" />
              {/* address error */}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor="phone">Phone</Label>
                <Input id="phone" type="tel" placeholder="+962791234567" />
                {/* phone error */}
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="secondaryPhone">
                  Secondary phone{' '}
                  <span className="text-muted-foreground">(optional)</span>
                </Label>
                <Input
                  id="secondaryPhone"
                  type="tel"
                  placeholder="+962791234567"
                />
                {/* secondaryPhone error */}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor="openingTime">Opens at</Label>
                <Input id="openingTime" type="time" />
                {/* openingTime error */}
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="closingTime">Closes at</Label>
                <Input id="closingTime" type="time" />
                {/* closingTime error */}
              </div>
            </div>
          </section>

          <section className="flex flex-col gap-4">
            <h3 className="font-medium">Account</h3>
            <div className="flex flex-col gap-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" placeholder="you@example.com" />
              {/* email error */}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor="password">Password</Label>
                <Input id="password" type="password" />
                {/* password error */}
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="confirmPassword">Confirm password</Label>
                <Input id="confirmPassword" type="password" />
                {/* confirmPassword error */}
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              At least 8 characters, with 1 uppercase letter, 1 number, and 1
              symbol.
            </p>
          </section>
        </CardContent>

        <CardFooter className="mt-6 flex flex-col gap-4">
          <Button type="submit" className="w-full">
            Create business account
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
