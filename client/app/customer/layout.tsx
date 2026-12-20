import { RoleGuard } from '@/components/role-guard';

export default function CustomerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <RoleGuard role="CUSTOMER">{children}</RoleGuard>;
}
