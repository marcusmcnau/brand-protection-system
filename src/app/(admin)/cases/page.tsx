import { createClient } from '@/lib/supabase/server'
import { Header } from '@/components/layout/Header'
import { CaseCard } from '@/components/cases/CaseCard'
import { Button } from '@/components/ui/button'
import { FolderOpen, Plus } from 'lucide-react'
import Link from 'next/link'
import type { Case, CaseStatus } from '@/types'

const STATUS_FILTERS: { label: string; value: string }[] = [
  { label: 'All', value: 'all' },
  { label: 'New', value: 'new' },
  { label: 'Collecting Evidence', value: 'collecting_evidence' },
  { label: 'Analyzing', value: 'analyzing' },
  { label: 'Pending Review', value: 'pending_review' },
  { label: 'Active', value: 'client_visible' },
  { label: 'Enforcement', value: 'enforcement_in_progress' },
  { label: 'Resolved', value: 'resolved' },
]

interface CasesPageProps {
  searchParams: Promise<{ status?: string; q?: string; page?: string }>
}

export default async function CasesPage({ searchParams }: CasesPageProps) {
  const params = await searchParams
  const statusFilter = params.status ?? 'all'
  const query = params.q ?? ''
  const page = parseInt(params.page ?? '1', 10)
  const pageSize = 20

  const supabase = await createClient()

  let casesQuery = supabase
    .from('cases')
    .select('*', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range((page - 1) * pageSize, page * pageSize - 1)

  if (statusFilter !== 'all') {
    casesQuery = casesQuery.eq('status', statusFilter)
  }

  if (query) {
    casesQuery = casesQuery.ilike('title', `%${query}%`)
  }

  const { data: cases, count, error } = await casesQuery

  const totalPages = Math.ceil((count ?? 0) / pageSize)

  return (
    <div>
      <Header
        title="Cases"
        subtitle={`${count ?? 0} total cases`}
      />

      <div className="px-8 py-6 space-y-5">
        {/* Toolbar */}
        <div className="flex items-center justify-between gap-4 flex-wrap">
          {/* Search */}
          <form className="flex-1 max-w-sm">
            <input
              name="q"
              defaultValue={query}
              placeholder="Search cases…"
              className="w-full h-9 px-3 text-sm rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
          </form>

          {/* New case button */}
          <Button asChild size="sm">
            <Link href="/cases/new">
              <Plus className="w-4 h-4 mr-1.5" />
              New Case
            </Link>
          </Button>
        </div>

        {/* Status filter tabs */}
        <div className="flex items-center gap-1 overflow-x-auto pb-1">
          {STATUS_FILTERS.map((f) => (
            <Link
              key={f.value}
              href={`/cases?status=${f.value}${query ? `&q=${query}` : ''}`}
              className={`flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                statusFilter === f.value
                  ? 'bg-primary text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:border-primary/50'
              }`}
            >
              {f.label}
            </Link>
          ))}
        </div>

        {/* Cases list */}
        {error ? (
          <div className="rounded-lg bg-red-50 border border-red-200 p-4 text-sm text-red-700">
            Error loading cases. Please refresh.
          </div>
        ) : cases && cases.length > 0 ? (
          <div className="space-y-3">
            {cases.map((c) => (
              <CaseCard key={c.id} case_={c as Case} />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <FolderOpen className="w-12 h-12 text-slate-200 mb-3" />
            <p className="text-sm font-medium text-slate-500">No cases found</p>
            <p className="text-xs text-slate-400 mt-1">
              {query || statusFilter !== 'all'
                ? 'Try adjusting your filters.'
                : 'Create your first case to get started.'}
            </p>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between pt-4">
            <p className="text-sm text-slate-500">
              Page {page} of {totalPages}
            </p>
            <div className="flex gap-2">
              {page > 1 && (
                <Button variant="outline" size="sm" asChild>
                  <Link href={`/cases?status=${statusFilter}&page=${page - 1}${query ? `&q=${query}` : ''}`}>
                    Previous
                  </Link>
                </Button>
              )}
              {page < totalPages && (
                <Button variant="outline" size="sm" asChild>
                  <Link href={`/cases?status=${statusFilter}&page=${page + 1}${query ? `&q=${query}` : ''}`}>
                    Next
                  </Link>
                </Button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
