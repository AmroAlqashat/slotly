'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useMe } from '@/hooks/use-me';
import { homeFor } from '@/lib/routes';
import { LoadingScreen } from '@/components/loading-screen';

export function GuestGuard({ children }: { children: React.ReactNode }) {
  const { data: me, isPending } = useMe();
  const router = useRouter();

  useEffect(() => {
    if (me) router.replace(homeFor(me.role));
  }, [me, router]);

  if (me || isPending) return <LoadingScreen />;

  return children;
}
