'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useMe } from '@/hooks/use-me';
import { homeFor } from '@/lib/routes';
import { LoadingScreen } from '@/components/loading-screen';

export function GuestGuard({ children }: { children: React.ReactNode }) {
  const { data: me, isPending, isError } = useMe();
  const router = useRouter();

  useEffect(() => {
    if (me && !isError) router.replace(homeFor(me.role));
  }, [me, isError, router]);

  if (isPending || (me && !isError)) return <LoadingScreen />;

  return children;
}
