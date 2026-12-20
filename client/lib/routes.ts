import type { Me } from '@/lib/types';

export function homeFor(role: Me['role']) {
  return role === 'CUSTOMER'
    ? '/customer/businesses'
    : '/business/appointments';
}
