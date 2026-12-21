import { cn } from '@/lib/utils';
import type { Appointment } from '@/lib/types';

const styles: Record<Appointment['status'], string> = {
  PENDING: 'bg-amber-100 text-amber-800',
  CONFIRMED: 'bg-emerald-100 text-emerald-800',
  COMPLETED: 'bg-muted text-muted-foreground',
};

export function StatusBadge({ status }: { status: Appointment['status'] }) {
  return (
    <span
      className={cn(
        'rounded-full px-2 py-0.5 text-xs font-medium capitalize',
        styles[status],
      )}
    >
      {status.toLowerCase()}
    </span>
  );
}
