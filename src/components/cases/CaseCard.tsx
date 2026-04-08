import Link from 'next/link'
import { ShieldOff, Calendar, User } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { StateBadge } from './StateBadge'
import { type Case, type CaseStatus } from '@/types'
import { formatDateRelative, priorityLabel, priorityColor, truncate } from '@/lib/utils'

interface CaseCardProps {
  case_: Case & { assigned_user_name?: string }
}

export function CaseCard({ case_: c }: CaseCardProps) {
  return (
    <Link href={`/cases/${c.id}`}>
      <Card className="border-slate-200 hover:border-primary/40 hover:shadow-sm transition-all cursor-pointer group">
        <CardContent className="p-5">
          <div className="flex items-start gap-4">
            {/* Icon */}
            <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-slate-100 group-hover:bg-primary/10 transition-colors flex-shrink-0 mt-0.5">
              <ShieldOff className="w-5 h-5 text-slate-500 group-hover:text-primary transition-colors" />
            </div>

            {/* Content */}
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-slate-900 truncate group-hover:text-primary transition-colors">
                    {c.title}
                  </h3>
                  {c.description && (
                    <p className="text-xs text-slate-500 mt-0.5">
                      {truncate(c.description, 100)}
                    </p>
                  )}
                </div>
                <StateBadge status={c.status as CaseStatus} />
              </div>

              {/* Meta row */}
              <div className="flex items-center gap-4 mt-3 flex-wrap">
                {/* Priority */}
                <span
                  className={`inline-flex items-center rounded px-1.5 py-0.5 text-xs font-medium ${priorityColor(
                    c.priority
                  )}`}
                >
                  P{c.priority} · {priorityLabel(c.priority)}
                </span>

                {/* Threat type */}
                {c.threat_type && (
                  <span className="text-xs text-slate-400">{c.threat_type}</span>
                )}

                {/* Target brand */}
                {c.target_brand && (
                  <span className="text-xs font-medium text-slate-600">{c.target_brand}</span>
                )}

                {/* Date */}
                <span className="flex items-center gap-1 text-xs text-slate-400 ml-auto">
                  <Calendar className="w-3 h-3" />
                  {formatDateRelative(c.created_at)}
                </span>

                {/* Assigned */}
                {c.assigned_user_name && (
                  <span className="flex items-center gap-1 text-xs text-slate-400">
                    <User className="w-3 h-3" />
                    {c.assigned_user_name}
                  </span>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  )
}
