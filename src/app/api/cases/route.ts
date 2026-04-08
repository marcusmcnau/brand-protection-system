import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { z } from 'zod'
import type { ApiResponse, PaginatedResponse, Case } from '@/types'

// ── Validation schemas ────────────────────────────────────────────────────────

const createCaseSchema = z.object({
  organization_id: z.string().uuid(),
  title: z.string().min(3).max(200),
  description: z.string().max(2000).optional(),
  priority: z.number().int().min(1).max(5).default(2),
  threat_type: z.string().max(100).optional(),
  target_brand: z.string().max(100).optional(),
})

// ── GET /api/cases ────────────────────────────────────────────────────────────
// Returns paginated list of cases accessible to the authenticated user

export async function GET(req: NextRequest): Promise<NextResponse<PaginatedResponse<Case> | ApiResponse<null>>> {
  try {
    const supabase = await createClient()

    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json({ data: null, error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = req.nextUrl
    const page = Math.max(1, parseInt(searchParams.get('page') ?? '1', 10))
    const pageSize = Math.min(100, parseInt(searchParams.get('pageSize') ?? '20', 10))
    const status = searchParams.get('status')
    const orgId = searchParams.get('org_id')
    const q = searchParams.get('q')

    let query = supabase
      .from('cases')
      .select('*', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range((page - 1) * pageSize, page * pageSize - 1)

    if (status) query = query.eq('status', status)
    if (orgId) query = query.eq('organization_id', orgId)
    if (q) query = query.ilike('title', `%${q}%`)

    const { data, count, error } = await query

    if (error) {
      console.error('[GET /api/cases]', error)
      return NextResponse.json({ data: null, error: 'Failed to fetch cases' }, { status: 500 })
    }

    return NextResponse.json({
      data: data as Case[],
      count: count ?? 0,
      page,
      pageSize,
    })
  } catch (err) {
    console.error('[GET /api/cases] unexpected error', err)
    return NextResponse.json({ data: null, error: 'Internal server error' }, { status: 500 })
  }
}

// ── POST /api/cases ───────────────────────────────────────────────────────────
// Creates a new case. Requires analyst, case_manager, or super_admin role.

export async function POST(req: NextRequest): Promise<NextResponse<ApiResponse<Case>>> {
  try {
    const supabase = await createClient()

    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json({ data: null, error: 'Unauthorized' }, { status: 401 })
    }

    // Parse + validate body
    const body = await req.json().catch(() => null)
    if (!body) {
      return NextResponse.json({ data: null, error: 'Invalid JSON body' }, { status: 400 })
    }

    const parsed = createCaseSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { data: null, error: parsed.error.issues.map((i) => i.message).join(', ') },
        { status: 422 }
      )
    }

    // Verify user has permission in the org
    const { data: membership } = await supabase
      .from('org_members')
      .select('role')
      .eq('organization_id', parsed.data.organization_id)
      .eq('user_id', user.id)
      .single()

    if (!membership || !['super_admin', 'analyst', 'case_manager'].includes(membership.role)) {
      return NextResponse.json({ data: null, error: 'Forbidden' }, { status: 403 })
    }

    // Insert case — initial state is always 'new'
    const { data: newCase, error: insertError } = await supabase
      .from('cases')
      .insert({
        ...parsed.data,
        status: 'new',
        created_by: user.id,
      })
      .select()
      .single()

    if (insertError || !newCase) {
      console.error('[POST /api/cases]', insertError)
      return NextResponse.json({ data: null, error: 'Failed to create case' }, { status: 500 })
    }

    // Write initial status history
    await supabase.from('case_status_history').insert({
      case_id: newCase.id,
      from_status: null,
      to_status: 'new',
      changed_by: user.id,
      note: 'Case created',
    })

    // Write audit log
    await supabase.from('audit_logs').insert({
      actor_id: user.id,
      action: 'case.created',
      entity_type: 'case',
      entity_id: newCase.id,
      org_id: parsed.data.organization_id,
      new_value: newCase,
    })

    return NextResponse.json({ data: newCase as Case, error: null }, { status: 201 })
  } catch (err) {
    console.error('[POST /api/cases] unexpected error', err)
    return NextResponse.json({ data: null, error: 'Internal server error' }, { status: 500 })
  }
}
