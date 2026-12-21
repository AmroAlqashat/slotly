import Link from 'next/link';
import {
  Briefcase,
  CalendarClock,
  Car,
  CircleCheck,
  Dumbbell,
  HeartPulse,
  Scissors,
  Search,
} from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import { GuestGuard } from '@/components/guest-guard';

const steps = [
  {
    icon: Search,
    title: 'Find a business',
    text: 'Search by name or category.',
  },
  {
    icon: CalendarClock,
    title: 'Pick a time',
    text: 'See open slots and book the one that fits.',
  },
  {
    icon: CircleCheck,
    title: 'Get confirmed',
    text: 'The business confirms and you are all set.',
  },
];

const categories = [
  { icon: Scissors, label: 'Hair & Beauty' },
  { icon: HeartPulse, label: 'Health & Wellness' },
  { icon: Dumbbell, label: 'Fitness & Training' },
  { icon: Briefcase, label: 'Consulting' },
  { icon: Car, label: 'Auto Service' },
];

export default function Home() {
  return (
    <GuestGuard>
      <div className="flex min-h-screen flex-col">
        <header className="border-b">
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
            <Link href="/" className="text-xl font-bold">
              Slotly
            </Link>
            <Link
              href="/login"
              className={buttonVariants({ variant: 'ghost' })}
            >
              Log in
            </Link>
          </div>
        </header>

        <main className="flex-1">
          <section className="mx-auto max-w-6xl px-6 py-24 text-center">
            <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
              Book appointments in seconds
            </h1>
            <p className="mx-auto mt-4 max-w-xl text-lg text-muted-foreground">
              Slotly connects you with local businesses. Pick a service, choose
              a free slot, and you are booked.
            </p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <Link
                href="/signup/customer"
                className={buttonVariants({ size: 'lg' })}
              >
                Book an appointment
              </Link>
              <Link
                href="/signup/business"
                className={buttonVariants({
                  variant: 'outline',
                  size: 'lg',
                  className: 'border-foreground/20',
                })}
              >
                List your business
              </Link>
            </div>
          </section>

          <section className="border-y bg-muted/40">
            <div className="mx-auto max-w-6xl px-6 py-16">
              <h2 className="text-center text-2xl font-semibold">
                How it works
              </h2>
              <div className="mt-10 grid gap-8 sm:grid-cols-3">
                {steps.map(({ icon: Icon, title, text }) => (
                  <div key={title} className="text-center">
                    <Icon className="mx-auto size-8" />
                    <h3 className="mt-3 font-medium">{title}</h3>
                    <p className="mt-1 text-sm text-muted-foreground">{text}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="mx-auto max-w-6xl px-6 py-16">
            <h2 className="text-center text-2xl font-semibold">Categories</h2>
            <div className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-5">
              {categories.map(({ icon: Icon, label }) => (
                <div
                  key={label}
                  className="flex flex-col items-center gap-2 rounded-lg border p-4 text-center"
                >
                  <Icon className="size-6" />
                  <span className="text-sm">{label}</span>
                </div>
              ))}
            </div>
          </section>
        </main>

        <footer className="border-t py-6 text-center text-sm text-muted-foreground">
          © 2026 Slotly
        </footer>
      </div>
    </GuestGuard>
  );
}
