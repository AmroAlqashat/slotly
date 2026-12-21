'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { useMe } from '@/hooks/use-me';
import { useLogout } from '@/hooks/use-logout';
import { homeFor } from '@/lib/routes';
import { cn } from '@/lib/utils';

export function AppHeader({
  links,
}: {
  links: { href: string; label: string }[];
}) {
  const pathname = usePathname();
  const { data: me } = useMe();
  const { mutate: logout, isPending } = useLogout();

  return (
    <header className="border-b">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
        <div className="flex items-center gap-8">
          <Link
            href={me ? homeFor(me.role) : '/'}
            className="text-xl font-bold"
          >
            Slotly
          </Link>
          <nav className="flex items-center gap-6">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  'transition-colors hover:text-foreground',
                  pathname.startsWith(link.href)
                    ? 'font-medium text-foreground'
                    : 'text-muted-foreground',
                )}
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-sm text-muted-foreground">{me?.email}</span>
          <Button
            variant="outline"
            onClick={() => logout()}
            disabled={isPending}
          >
            {isPending ? 'Logging out…' : 'Log out'}
          </Button>
        </div>
      </div>
    </header>
  );
}
