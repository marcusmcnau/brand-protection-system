import { createClient } from '@/lib/supabase/server'
import { Header } from '@/components/layout/Header'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  TrendingUp,
  FolderOpen,
  ShieldOff,
} from 'lucide-react'
import Link from 'next/link'
import { CASE_STATUS_LABELS, CASE_STATUS_COLORS, type CaseStatus } from '@/types'
import { formatDateRelative } from '@/lib/utils'

async function getDashboardStats(orgId?: string) {
  const supabase = await createClient()

  // Run queries in parallel
  const [activeCasesRes, resolvedCasesRes, pendingReviewRes, recentCasesRes, takedownsRes] =
    await Promise.all([
      supabase
        .from('cases')
        .select('id', { count: 'exact', head: true })
        .not('status', 'in', '("resolved","archived")'),
      supabase
        .from('cases')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'resolved'),
      supabase
        .from('cases')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'pending_review'),
      supabase
        .from('cases')
        .select('id, title, status, priority, created_at, threat_type')
        .order('created_at', { ascending: false })
        .limit(6),
      supabase.from('takedowns').select('id, status', { count: 'exact' }),
    ])

  const takedowns = takedownsRes.data ?? []
  const acceptedTakedowns = takedowns.filter((t) => t.status === 'accepted').length
  const submittedTakedowns = takedowns.filter((t) =>
    ['submitted', 'awaiting_response', 'accepted', 'rejected'].includes(t.status)
  ).length
  const takedownSuccessRate =
    submittedTakedowns > 0 ? Math.round((acceptedTakedowns / submittedTakedowns) * 100) : 0

  return {
    activeThreats: activeCasesRes.count ?? 0,
    resolvedThreats: resolvedCasesRes.count ?? 0,
    pendingReview: pendingReviewRes.count ?? 0,
    takedownSuccessRate,
    recentCases: recentCasesRes.data ?? [],
  }
}

export default async function DashboardPage() {
  const stats = await getDashboardStats()

  const kpiCards = [
    {
      title: 'Active Threats',
      value: stats.activeThreats,
      icon: AlertTriangle,
      color: 'text-orange-600',
      bg: 'bg-orange-50',
      description: 'Open cases across all orgs',
    },
    {
      title: 'Resolved Threats',
      value: stats.resolvedThreats,
      icon: CheckCircle2,
      color: 'text-emerald-600',
      bg: 'bg-emerald-50',
      description: 'Successfully closed cases',
    },
    {
      title: 'Pending Review',
      value: stats.pendingReview,
      icon: Clock,
      color: 'text-yellow-600',
      bg: 'bg-yellow-50',
      description: 'Cases awaiting analyst review',
    },
    {
      title: 'Takedown Success Rate',
      value: `${stats.takedownSuccessRate}%`,
      icon: TrendingUp,
      color: 'text-blue-600',
      bg: 'bg-blue-50',
      description: 'Accepted / submitted takedowns',
    },
  ]

  return (
    <div>
      <Header title="Dashboard" subtitle="Overview of all brand protection activity" />

      <div className="px-8 py-6 space-y-8">
        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
          {kpiCards.map((kpi) => {
            const Icon = kpi.icon
            return (
              <Card key={kpi.title} className="border-slate-200">
                <CardContent className="p-6">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-sm font-medium text-slate-500">{kpi.title}</p>
                      <p className="text-3xl font-bold text-slate-900 mt-1">{kpi.value}</p>
                      <p className="text-xs text-slate-400 mt-1">{kpi.description}</p>
                    </div>
                    <div className={`flex items-center justify-center w-11 h-11 rounded-xl ${kpi.bg}`}>
                      <Icon className={`w-5 h-5 ${kpi.color}`} />
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>

        {/* Recent Cases */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-slate-900">Recent Cases</h2>
            <Link
              href="/cases"
              className="text-sm text-primary font-medium hover:underline"
            >
              View all →
            </Link>
          </div>

          {stats.recentCases.length === 0 ? (
            <Card className="border-dashed border-slate-300">
              <CardContent className="flex flex-col items-center justify-center py-16 text-center">
                <FolderOpen className="w-10 h-10 text-slate-300 mb-3" />
                <p className="text-sm font-medium text-slate-500">No cases yet</p>
                <p className="text-xs text-slate-400 mt-1">
                  Cases will appear here once they are created.
                </p>
                <Link
                  href="/cases"
                  className="mt-4 text-sm text-primary font-medium hover:underline"
                >
                  Create your first case →
                </Link>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-3">
              {stats.recentCases.map((c) => (
                <Link key={c.id} href={`/cases/${c.id}`}>
                  <Card className="border-slate-200 hover:border-primary/50 hover:shadow-sm transition-all cursor-pointer">
                    <CardContent className="flex items-center gap-4 p-4">
                      <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-slate-100 flex-shrink-0">
                        <ShieldOff className="w-4 h-4 text-slate-500" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-slate-900 truncate">{c.title}</p>
                        <p className="text-xs text-slate-400 mt-0.5">
                          {c.threat_type ?? 'Unknown threat'} · {formatDateRelative(c.created_at)}
                        </p>
                      </div>
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          CASE_STATUS_COLORS[c.status as CaseStatus]
                        }`}
                      >
                        {CASE_STATUS_LABELS[c.status as CaseStatus]}
                      </span>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
