// ============================================================
// Brand Protection System — TypeScript Types
// Keep in sync with supabase/migrations/001_initial_schema.sql
// ============================================================

export type UserRole =
  | 'super_admin'
  | 'analyst'
  | 'case_manager'
  | 'client_owner'
  | 'client_viewer'

export type CaseStatus =
  | 'new'
  | 'collecting_evidence'
  | 'analyzing'
  | 'pending_review'
  | 'client_visible'
  | 'enforcement_in_progress'
  | 'resolved'
  | 'archived'

export type EvidenceType =
  | 'screenshot'
  | 'html'
  | 'identifier'
  | 'whois'
  | 'social_media'
  | 'other'

export type VisibilityLevel = 'internal' | 'review' | 'client'

export type ReviewStatus = 'pending' | 'approved' | 'rejected'

export type TakedownStatus =
  | 'draft'
  | 'ready_for_review'
  | 'submitted'
  | 'awaiting_response'
  | 'accepted'
  | 'rejected'
  | 'closed'

export type ReportStatus =
  | 'draft'
  | 'review_required'
  | 'approved'
  | 'published'
  | 'archived'

export type JobType =
  | 'crawl_site'
  | 'extract_identifiers'
  | 'generate_screenshot'
  | 'similarity_analysis'
  | 'cluster_update'
  | 'report_generation'

export type JobStatus = 'queued' | 'running' | 'completed' | 'failed' | 'cancelled'

export type SuppressionType = 'suppress_domain' | 'suppress_identifier' | 'suppress_pattern'

export type SuppressionScope = 'case' | 'organization' | 'global_internal'

// ============================================================
// DATABASE ROW TYPES
// ============================================================

export interface Organization {
  id: string
  name: string
  slug: string
  logo_url: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface UserProfile {
  id: string
  full_name: string | null
  avatar_url: string | null
  is_internal: boolean
  created_at: string
  updated_at: string
}

export interface OrgMember {
  id: string
  organization_id: string
  user_id: string
  role: UserRole
  invited_by: string | null
  joined_at: string
}

export interface Case {
  id: string
  organization_id: string
  title: string
  description: string | null
  status: CaseStatus
  assigned_to: string | null
  priority: number
  threat_type: string | null
  target_brand: string | null
  created_by: string
  created_at: string
  updated_at: string
  resolved_at: string | null
  archived_at: string | null
}

export interface CaseStatusHistory {
  id: string
  case_id: string
  from_status: CaseStatus | null
  to_status: CaseStatus
  changed_by: string
  note: string | null
  changed_at: string
}

export interface Evidence {
  id: string
  organization_id: string
  case_id: string
  type: EvidenceType
  source_url: string
  collected_at: string
  collected_by: string
  raw_artifact_path: string | null
  confidence_score: number
  visibility: VisibilityLevel
  review_status: ReviewStatus
  reviewed_by: string | null
  reviewed_at: string | null
  version: number
  hash: string | null
  metadata: Record<string, unknown>
  created_at: string
  updated_at: string
}

export interface Takedown {
  id: string
  organization_id: string
  case_id: string
  target_url: string
  target_platform: string | null
  status: TakedownStatus
  submitted_at: string | null
  response_received_at: string | null
  resolution: string | null
  created_by: string
  reviewed_by: string | null
  created_at: string
  updated_at: string
}

export interface Report {
  id: string
  organization_id: string
  case_id: string | null
  title: string
  status: ReportStatus
  content: Record<string, unknown> | null
  published_at: string | null
  created_by: string
  approved_by: string | null
  created_at: string
  updated_at: string
}

export interface Job {
  id: string
  organization_id: string | null
  case_id: string | null
  job_type: JobType
  status: JobStatus
  input_payload: Record<string, unknown>
  output_payload: Record<string, unknown> | null
  idempotency_key: string
  retry_count: number
  retry_limit: number
  failure_reason: string | null
  logs: Array<{ timestamp: string; message: string; level: string }>
  scheduled_at: string
  started_at: string | null
  completed_at: string | null
  created_at: string
}

export interface Suppression {
  id: string
  type: SuppressionType
  scope: SuppressionScope
  value: string
  organization_id: string | null
  case_id: string | null
  reason: string | null
  created_by: string
  expires_at: string | null
  created_at: string
}

export interface AiOutput {
  id: string
  organization_id: string | null
  case_id: string | null
  evidence_id: string | null
  task_type: string
  model_name: string
  model_version: string | null
  prompt_template: string
  prompt_version: number
  input_summary: string | null
  output_text: string | null
  confidence_score: number | null
  source_evidence: string[] | null
  reviewed_by: string | null
  review_status: ReviewStatus
  created_at: string
}

export interface AuditLog {
  id: string
  actor_id: string | null
  action: string
  entity_type: string
  entity_id: string | null
  org_id: string | null
  old_value: Record<string, unknown> | null
  new_value: Record<string, unknown> | null
  ip_address: string | null
  user_agent: string | null
  created_at: string
}

// ============================================================
// API / UI HELPER TYPES
// ============================================================

export interface CaseWithRelations extends Case {
  organization?: Organization
  assigned_user?: UserProfile
  evidence_count?: number
  takedown_count?: number
}

export interface EvidenceWithRelations extends Evidence {
  case?: Case
  collector?: UserProfile
  reviewer?: UserProfile
}

export interface ApiResponse<T> {
  data: T | null
  error: string | null
}

export interface PaginatedResponse<T> {
  data: T[]
  count: number
  page: number
  pageSize: number
}

// Confidence level helper
export type ConfidenceLevel = 'low' | 'medium' | 'high'

export function getConfidenceLevel(score: number): ConfidenceLevel {
  if (score < 0.4) return 'low'
  if (score < 0.75) return 'medium'
  return 'high'
}

// Case status display helpers
export const CASE_STATUS_LABELS: Record<CaseStatus, string> = {
  new: 'New',
  collecting_evidence: 'Collecting Evidence',
  analyzing: 'Analyzing',
  pending_review: 'Pending Review',
  client_visible: 'Active (Client Visible)',
  enforcement_in_progress: 'Enforcement In Progress',
  resolved: 'Resolved',
  archived: 'Archived',
}

export const CASE_STATUS_COLORS: Record<CaseStatus, string> = {
  new: 'bg-slate-100 text-slate-700',
  collecting_evidence: 'bg-blue-100 text-blue-700',
  analyzing: 'bg-purple-100 text-purple-700',
  pending_review: 'bg-yellow-100 text-yellow-700',
  client_visible: 'bg-green-100 text-green-700',
  enforcement_in_progress: 'bg-orange-100 text-orange-700',
  resolved: 'bg-emerald-100 text-emerald-700',
  archived: 'bg-gray-100 text-gray-500',
}
