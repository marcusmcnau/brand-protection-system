import { CASE_STATUS_LABELS, CASE_STATUS_COLORS, type CaseStatus } from '@/types'
import { cn } from '@/lib/utils'

interface StateBadgeProps {
  status: CaseStatus
  className?: string
}

export function StateBadge({ status, className }: StateBadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium',
        CASE_STATUS_COLORS[status],
        className
      )}
    >
      {CASE_STATUS_LABELS[status]}
    </span>
  )
}
