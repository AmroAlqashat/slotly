import { AppHeader } from '@/components/app-header';
import { RoleGuard } from '@/components/role-guard';

const links = [{ href: '/business/appointments', label: 'Appointments' }];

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
