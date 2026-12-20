import Link from 'next/link';

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-muted/40 px-6 py-12">
      <Link href="/" className="text-2xl font-bold">
        Slotly
      </Link>
      {children}
    </div>
  );
}
