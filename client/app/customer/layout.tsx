import { AppHeader } from '@/components/app-header';
import { RoleGuard } from '@/components/role-guard';

const links = [
  { href: '/customer/businesses', label: 'Browse' },
  { href: '/customer/appointments', label: 'My appointments' },
  { href: '/customer/profile', label: 'Profile' },
];

export default function CustomerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <RoleGuard role="CUSTOMER">
      <AppHeader links={links} />
      {children}
    </RoleGuard>
  );
}
