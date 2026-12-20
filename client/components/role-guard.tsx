'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useMe } from '@/hooks/use-me';
import { homeFor } from '@/lib/routes';
import { LoadingScreen } from '@/components/loading-screen';
import type { Me } from '@/lib/types';

export function RoleGuard({
  role,
  children,
}: {
  role: Me['role'];
  children: React.ReactNode;
}) {
  const { data: me, isError } = useMe();
  const router = useRouter();

  useEffect(() => {
    if (isError) router.replace('/login');
    else if (me && me.role !== role) router.replace(homeFor(me.role));
  }, [isError, me, role, router]);

  if (isError || !me || me.role !== role) return <LoadingScreen />;

  return children;
}
