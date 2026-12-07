import { OfficeTag, PolicyCard } from '@/shared/components/ui';
import { cn } from '@/shared/utils/cn';
import type { ClaimSlip as Slip } from '../../utils/claims';

type Props = { slip: Slip; className?: string };

/**
 * A claim as a slip: the claimer, a small office tag, and the claimed hand as mini policy faces,
 * Liberals first. Screen readers get the sentence instead.
 */
export function ClaimSlip({ slip, className }: Props) {
  return (
    <span className={cn('inline-flex max-w-full min-w-0 items-center gap-1.5', className)}>
      <span className="sr-only">{slip.sentence}</span>
      <span aria-hidden className="min-w-0 truncate">
        {slip.name}
      </span>
      <OfficeTag aria-hidden office={slip.office} />
      <span aria-hidden className="shrink-0 opacity-70">
        claims
      </span>
      <span aria-hidden className="flex shrink-0 items-center">
        {slip.hand.map((policy, i) => (
          <PolicyCard
            key={i}
            policy={policy}
            size="xs"
            className={cn(i > 0 && '-ml-1.5', i % 2 === 1 ? 'rotate-3' : '-rotate-2')}
          />
        ))}
      </span>
    </span>
  );
}
