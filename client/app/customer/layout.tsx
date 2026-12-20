import { AppHeader } from '@/components/app-header';
import { RoleGuard } from '@/components/role-guard';

export default function CustomerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <RoleGuard role="CUSTOMER">
      <AppHeader />
      {children}
    </RoleGuard>
  );
}
