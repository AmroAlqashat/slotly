'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { useMe } from '@/hooks/use-me';
import { useLogout } from '@/hooks/use-logout';

export function AppHeader() {
  const { data: me } = useMe();
  const { mutate: logout, isPending } = useLogout();

  return (
    <header className="border-b">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-6">
        <Link href="/" className="text-lg font-bold">
          Slotly
        </Link>
        <div className="flex items-center gap-4">
          <span className="text-sm text-muted-foreground">{me?.email}</span>
          <Button
            variant="outline"
            size="sm"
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
