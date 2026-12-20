import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { Me } from '@/lib/types';

export function useLoginRedirect() {
  const router = useRouter();
  const queryClient = useQueryClient();

  return async () => {
    const me = await api<Me>('/auth/me');
    queryClient.setQueryData(['me'], me);
    router.push(
      me.role === 'CUSTOMER'
        ? '/customer/businesses'
        : '/business/appointments',
    );
  };
}
