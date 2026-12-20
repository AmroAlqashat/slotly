import { AppHeader } from '@/components/app-header';
import { RoleGuard } from '@/components/role-guard';

export default function BusinessLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <RoleGuard role="BUSINESS">
      <AppHeader />
      {children}
    </RoleGuard>
  );
}
