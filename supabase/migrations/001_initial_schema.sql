-- ============================================================
-- Brand Protection System — Initial Schema
-- Run this in your Supabase project's SQL editor
-- ============================================================

-- Enable UUID generation
create extension if not exists "uuid-ossp";
create extension if not exists "pgcrypto";

-- ============================================================
-- ORGANIZATIONS (tenants)
-- ============================================================
create table public.organizations (
  id           uuid primary key default uuid_generate_v4(),
  name         text not null,
  slug         text not null unique,
  logo_url     text,
  is_active    boolean not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- ============================================================
-- USERS (extends Supabase auth.users)
-- ============================================================
create table public.user_profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  full_name    text,
  avatar_url   text,
  is_internal  boolean not null default false,  -- internal staff vs client user
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- ============================================================
-- ORG MEMBERSHIP + ROLES
-- ============================================================
create type public.user_role as enum (
  'super_admin',
  'analyst',
  'case_manager',
  'client_owner',
  'client_viewer'
);

create table public.org_members (
  id              uuid primary key default uuid_generate_v4(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id         uuid not null references public.user_profiles(id) on delete cascade,
  role            public.user_role not null,
  invited_by      uuid references public.user_profiles(id),
  joined_at       timestamptz not null default now(),
  unique(organization_id, user_id)
);

-- ============================================================
-- CASES
-- ============================================================
create type public.case_status as enum (
  'new',
  'collecting_evidence',
  'analyzing',
  'pending_review',
  'client_visible',
  'enforcement_in_progress',
  'resolved',
  'archived'
);

create table public.cases (
  id                uuid primary key default uuid_generate_v4(),
  organization_id   uuid not null references public.organizations(id) on delete cascade,
  title             text not null,
  description       text,
  status            public.case_status not null default 'new',
  assigned_to       uuid references public.user_profiles(id),
  priority          smallint not null default 2 check (priority between 1 and 5),
  threat_type       text,                        -- e.g. 'counterfeit_domain', 'impersonation'
  target_brand      text,
  created_by        uuid not null references public.user_profiles(id),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  resolved_at       timestamptz,
  archived_at       timestamptz
);

-- Case state transition log
create table public.case_status_history (
  id          uuid primary key default uuid_generate_v4(),
  case_id     uuid not null references public.cases(id) on delete cascade,
  from_status public.case_status,
  to_status   public.case_status not null,
  changed_by  uuid not null references public.user_profiles(id),
  note        text,
  changed_at  timestamptz not null default now()
);

-- ============================================================
-- EVIDENCE
-- ============================================================
create type public.evidence_type as enum (
  'screenshot',
  'html',
  'identifier',
  'whois',
  'social_media',
  'other'
);

create type public.visibility_level as enum (
  'internal',
  'review',
  'client'
);

create type public.review_status as enum (
  'pending',
  'approved',
  'rejected'
);

create table public.evidence (
  id                uuid primary key default uuid_generate_v4(),
  organization_id   uuid not null references public.organizations(id) on delete cascade,
  case_id           uuid not null references public.cases(id) on delete cascade,
  type              public.evidence_type not null,
  source_url        text not null,
  collected_at      timestamptz not null default now(),
  collected_by      uuid not null references public.user_profiles(id),
  raw_artifact_path text,                        -- Supabase Storage path
  confidence_score  numeric(3,2) not null default 0.5 check (confidence_score between 0 and 1),
  visibility        public.visibility_level not null default 'internal',
  review_status     public.review_status not null default 'pending',
  reviewed_by       uuid references public.user_profiles(id),
  reviewed_at       timestamptz,
  version           integer not null default 1,
  hash              text,                        -- SHA-256 of raw artifact
  metadata          jsonb default '{}'::jsonb,   -- flexible extra fields
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

-- ============================================================
-- TAKEDOWNS
-- ============================================================
create type public.takedown_status as enum (
  'draft',
  'ready_for_review',
  'submitted',
  'awaiting_response',
  'accepted',
  'rejected',
  'closed'
);

create table public.takedowns (
  id                uuid primary key default uuid_generate_v4(),
  organization_id   uuid not null references public.organizations(id) on delete cascade,
  case_id           uuid not null references public.cases(id) on delete cascade,
  target_url        text not null,
  target_platform   text,
  status            public.takedown_status not null default 'draft',
  submitted_at      timestamptz,
  response_received_at timestamptz,
  resolution        text,
  created_by        uuid not null references public.user_profiles(id),
  reviewed_by       uuid references public.user_profiles(id),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

-- ============================================================
-- REPORTS
-- ============================================================
create type public.report_status as enum (
  'draft',
  'review_required',
  'approved',
  'published',
  'archived'
);

create table public.reports (
  id                uuid primary key default uuid_generate_v4(),
  organization_id   uuid not null references public.organizations(id) on delete cascade,
  case_id           uuid references public.cases(id),
  title             text not null,
  status            public.report_status not null default 'draft',
  content           jsonb,                       -- structured report content
  published_at      timestamptz,
  created_by        uuid not null references public.user_profiles(id),
  approved_by       uuid references public.user_profiles(id),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

-- ============================================================
-- JOB QUEUE
-- ============================================================
create type public.job_type as enum (
  'crawl_site',
  'extract_identifiers',
  'generate_screenshot',
  'similarity_analysis',
  'cluster_update',
  'report_generation'
);

create type public.job_status as enum (
  'queued',
  'running',
  'completed',
  'failed',
  'cancelled'
);

create table public.jobs (
  id               uuid primary key default uuid_generate_v4(),
  organization_id  uuid references public.organizations(id) on delete cascade,
  case_id          uuid references public.cases(id) on delete set null,
  job_type         public.job_type not null,
  status           public.job_status not null default 'queued',
  input_payload    jsonb not null default '{}'::jsonb,
  output_payload   jsonb,
  idempotency_key  text not null unique,
  retry_count      integer not null default 0,
  retry_limit      integer not null default 3,
  failure_reason   text,
  logs             jsonb not null default '[]'::jsonb,
  scheduled_at     timestamptz not null default now(),
  started_at       timestamptz,
  completed_at     timestamptz,
  created_at       timestamptz not null default now()
);

-- ============================================================
-- SUPPRESSIONS
-- ============================================================
create type public.suppression_type as enum (
  'suppress_domain',
  'suppress_identifier',
  'suppress_pattern'
);

create type public.suppression_scope as enum (
  'case',
  'organization',
  'global_internal'
);

create table public.suppressions (
  id              uuid primary key default uuid_generate_v4(),
  type            public.suppression_type not null,
  scope           public.suppression_scope not null,
  value           text not null,                 -- domain/identifier/pattern
  organization_id uuid references public.organizations(id) on delete cascade,
  case_id         uuid references public.cases(id) on delete cascade,
  reason          text,
  created_by      uuid not null references public.user_profiles(id),
  expires_at      timestamptz,
  created_at      timestamptz not null default now()
);

-- ============================================================
-- AI OUTPUTS (governance log)
-- ============================================================
create table public.ai_outputs (
  id               uuid primary key default uuid_generate_v4(),
  organization_id  uuid references public.organizations(id) on delete cascade,
  case_id          uuid references public.cases(id) on delete set null,
  evidence_id      uuid references public.evidence(id) on delete set null,
  task_type        text not null,                -- 'summarize', 'cluster', 'extract', etc.
  model_name       text not null,
  model_version    text,
  prompt_template  text not null,               -- versioned prompt key
  prompt_version   integer not null default 1,
  input_summary    text,
  output_text      text,
  confidence_score numeric(3,2),
  source_evidence  uuid[],                       -- evidence IDs used as input
  reviewed_by      uuid references public.user_profiles(id),
  review_status    public.review_status not null default 'pending',
  created_at       timestamptz not null default now()
);

-- ============================================================
-- AUDIT LOG
-- ============================================================
create table public.audit_logs (
  id          uuid primary key default uuid_generate_v4(),
  actor_id    uuid references public.user_profiles(id),
  action      text not null,                     -- e.g. 'case.status_changed'
  entity_type text not null,                     -- 'case', 'evidence', 'takedown', etc.
  entity_id   uuid,
  org_id      uuid references public.organizations(id),
  old_value   jsonb,
  new_value   jsonb,
  ip_address  text,
  user_agent  text,
  created_at  timestamptz not null default now()
);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

alter table public.organizations enable row level security;
alter table public.user_profiles enable row level security;
alter table public.org_members enable row level security;
alter table public.cases enable row level security;
alter table public.evidence enable row level security;
alter table public.takedowns enable row level security;
alter table public.reports enable row level security;
alter table public.jobs enable row level security;
alter table public.suppressions enable row level security;
alter table public.ai_outputs enable row level security;
alter table public.audit_logs enable row level security;

-- Users can read their own profile
create policy "users_read_own_profile"
  on public.user_profiles for select
  using (auth.uid() = id);

-- Users can read orgs they belong to
create policy "members_read_own_org"
  on public.organizations for select
  using (
    exists (
      select 1 from public.org_members
      where org_members.organization_id = organizations.id
        and org_members.user_id = auth.uid()
    )
  );

-- Members can read cases in their org
create policy "members_read_org_cases"
  on public.cases for select
  using (
    exists (
      select 1 from public.org_members
      where org_members.organization_id = cases.organization_id
        and org_members.user_id = auth.uid()
    )
  );

-- Client users only see client_visible cases
create policy "clients_see_only_client_visible_cases"
  on public.cases for select
  using (
    not exists (
      select 1 from public.org_members
      where org_members.organization_id = cases.organization_id
        and org_members.user_id = auth.uid()
        and org_members.role in ('client_owner', 'client_viewer')
    )
    or status in ('client_visible', 'enforcement_in_progress', 'resolved')
  );

-- ============================================================
-- INDEXES
-- ============================================================
create index idx_cases_org on public.cases(organization_id);
create index idx_cases_status on public.cases(status);
create index idx_cases_assigned on public.cases(assigned_to);
create index idx_evidence_case on public.evidence(case_id);
create index idx_evidence_org on public.evidence(organization_id);
create index idx_jobs_status on public.jobs(status);
create index idx_jobs_idempotency on public.jobs(idempotency_key);
create index idx_audit_logs_entity on public.audit_logs(entity_type, entity_id);
create index idx_audit_logs_actor on public.audit_logs(actor_id);
create index idx_org_members_user on public.org_members(user_id);
