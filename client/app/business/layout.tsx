import { AppHeader } from '@/components/app-header';
import { RoleGuard } from '@/components/role-guard';

const links = [
  { href: '/business/appointments', label: 'Appointments' },
  { href: '/business/services', label: 'Services' },
  { href: '/business/hours', label: 'Hours' },
  { href: '/business/profile', label: 'Profile' },
];

export default function BusinessLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <RoleGuard role="BUSINESS">
      <AppHeader links={links} />
      {children}
    </RoleGuard>
  );
}
