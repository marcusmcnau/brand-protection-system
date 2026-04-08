# CLAUDE.md — Brand Protection System
> Master project guide for AI agents (Claude, Ruflo, or any LLM). Read this before touching any code.

---

## WHAT THIS SYSTEM IS

A **production-grade, multi-tenant brand protection platform** that helps organizations detect, investigate, and take down fraudulent domains, counterfeit listings, and brand impersonation threats.

Operators (internal staff) manage investigations on behalf of client organizations. Clients get a read-only portal to view their case status, threats, and reports.

---

## TECH STACK

| Layer | Technology |
|---|---|
| Framework | Next.js 14 (App Router) |
| Language | TypeScript (strict) |
| Database | Supabase (PostgreSQL) |
| Auth | Supabase Auth |
| Storage | Supabase Storage (evidence artifacts) |
| Styling | Tailwind CSS + shadcn/ui |
| AI | Anthropic Claude API |
| Web scraping | Playwright |
| Deployment | Vercel |
| Agent orchestration | Ruflo (claude-flow) |

---

## REPOSITORY LAYOUT

```
brand-protection-system/
├── CLAUDE.md                    ← YOU ARE HERE
├── PROJECT_STATUS.md            ← current stage + next actions
├── README.md
├── .env.example                 ← all required env vars
├── .gitignore
├── package.json
├── next.config.ts
├── tsconfig.json
├── tailwind.config.ts
├── middleware.ts                ← Supabase session refresh
├── supabase/
│   └── migrations/
│       └── 001_initial_schema.sql
├── src/
│   ├── app/                     ← Next.js App Router
│   │   ├── layout.tsx
│   │   ├── page.tsx             ← redirect to /dashboard or /login
│   │   ├── globals.css
│   │   ├── (auth)/
│   │   │   └── login/page.tsx
│   │   ├── (admin)/             ← internal staff routes
│   │   │   ├── layout.tsx
│   │   │   ├── dashboard/page.tsx
│   │   │   ├── cases/
│   │   │   │   ├── page.tsx
│   │   │   │   └── [id]/page.tsx
│   │   │   ├── evidence/[id]/page.tsx
│   │   │   ├── takedowns/page.tsx
│   │   │   ├── reports/page.tsx
│   │   │   └── organizations/page.tsx
│   │   ├── (client)/            ← client-facing portal
│   │   │   ├── layout.tsx
│   │   │   └── portal/
│   │   │       ├── page.tsx
│   │   │       ├── cases/page.tsx
│   │   │       └── reports/page.tsx
│   │   └── api/
│   │       ├── cases/route.ts
│   │       ├── evidence/route.ts
│   │       ├── jobs/route.ts
│   │       └── ai/
│   │           ├── summarize/route.ts
│   │           └── cluster/route.ts
│   ├── components/
│   │   ├── ui/                  ← shadcn/ui base components
│   │   ├── layout/              ← Sidebar, Header, NavLinks
│   │   ├── cases/               ← CaseCard, CaseTimeline, Statebadge
│   │   ├── evidence/            ← EvidenceList, EvidenceViewer
│   │   └── shared/              ← ConfidenceBadge, AuditLog, etc.
│   ├── lib/
│   │   ├── supabase/
│   │   │   ├── client.ts        ← browser client
│   │   │   ├── server.ts        ← server client (RSC/actions)
│   │   │   └── middleware.ts    ← session helper
│   │   ├── ai/
│   │   │   ├── client.ts        ← Anthropic SDK wrapper
│   │   │   └── prompts.ts       ← versioned prompt templates
│   │   ├── queue/
│   │   │   └── jobs.ts          ← job creation helpers
│   │   └── utils.ts
│   └── types/
│       └── index.ts             ← all TypeScript types
```

---

## ANTI-HALLUCINATION RULES (CRITICAL)

- **Never invent data** — all outputs must be traceable to source evidence
- **Always attach confidence scores** to AI-generated findings
- **Mark uncertain items** as `low_confidence`
- **Never overwrite** higher-authority data with lower-authority outputs
- **AI outputs** must be stored with: model name, timestamp, prompt version, source links

---

## IMPLEMENTATION STANDARDS

Before writing any code for a feature:
1. Identify which system it belongs to: `admin`, `client`, or `investigation`
2. Define any schema changes needed
3. Define state transitions involved
4. Define visibility rules (internal / review / client)
5. Define failure handling and rollback

---

## DATA AUTHORITY HIERARCHY

From highest to lowest authority — never overwrite a higher tier with a lower one:
1. Raw artifacts (screenshots, HTML) — source of truth
2. Extracted structured data
3. Analyst-reviewed conclusions
4. AI-generated summaries
5. Client-visible summaries

---

## WORKFLOW STATE MACHINES

### Case States
```
new → collecting_evidence → analyzing → pending_review → client_visible
    → enforcement_in_progress → resolved → archived
```

### Takedown States
```
draft → ready_for_review → submitted → awaiting_response
      → accepted | rejected → closed
```

### Report States
```
draft → review_required → approved → published → archived
```

**Rule: No skipping review-required states. Ever.**

---

## PERMISSIONS MATRIX

| Role | View CRM | Edit Cases | Submit Takedowns | Publish Reports |
|---|---|---|---|---|
| super_admin | ✅ | ✅ | ✅ | ✅ |
| analyst | ✅ | ✅ | ❌ | ❌ |
| case_manager | ✅ | ✅ | ✅ | ✅ |
| client_owner | Limited | ❌ | ❌ | View only |
| client_viewer | Limited | ❌ | ❌ | View only |

---

## EVIDENCE OBJECT STANDARD

Every evidence item in the database must have:
```ts
{
  id: UUID
  organization_id: UUID
  case_id: UUID
  type: 'screenshot' | 'html' | 'identifier' | 'whois' | 'other'
  source_url: string
  collected_at: timestamp
  collected_by: UUID (user_id)
  raw_artifact_id: UUID (storage reference)
  confidence_score: number (0.0–1.0)
  visibility: 'internal' | 'review' | 'client'
  review_status: 'pending' | 'approved' | 'rejected'
  version: number
  hash: string (SHA-256 of raw artifact)
}
```

---

## JOB / QUEUE MODEL

Each job requires:
- `job_type`: one of `crawl_site | extract_identifiers | generate_screenshot | similarity_analysis | cluster_update | report_generation`
- `input_payload`: JSON
- `idempotency_key`: string (prevents duplicates)
- `retry_limit`: number
- `failure_state`: enum
- `logs`: JSONB array

Jobs must be **idempotent** — running the same job twice must not create duplicates.

---

## SUPPRESSION SYSTEM

Three suppression types:
- `suppress_domain` — ignore a specific domain
- `suppress_identifier` — ignore a specific email/phone/registrant
- `suppress_pattern` — ignore matching patterns (regex)

Three scopes:
- `case` — scoped to one case
- `organization` — scoped to one org
- `global_internal` — system-wide, internal only

---

## CLIENT PUBLICATION POLICY

**Auto-publish allowed:**
- Status updates
- New domain detected (low confidence)

**Never auto-publish (requires human review):**
- Attribution claims
- Legal conclusions
- High-confidence fraud claims

---

## AI GOVERNANCE

All AI outputs must be stored with:
- Model name + version
- Timestamp
- Prompt template version
- Source evidence links
- Confidence score

Allowed AI tasks: summarization, extraction, clustering suggestions.
Restricted (human must approve): final conclusions, legal claims, client-facing outputs.

---

## ERROR HANDLING

- Fail safely — no partial writes
- Log clearly — structured JSON logs
- Never expose internal data to client-facing routes
- All errors must be caught and stored

---

## ENVIRONMENT VARIABLES REQUIRED

See `.env.example` for all required variables. Key ones:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `ANTHROPIC_API_KEY`

---

## RUFLO / CLAUDE-FLOW USAGE

This project uses [Ruflo](https://github.com/marcusmcnau/ruflo) for multi-agent orchestration. To start a build session:

```bash
# In the project root
npx claude-flow@alpha "Build the next phase described in PROJECT_STATUS.md"
```

Ruflo agents should:
1. Read `PROJECT_STATUS.md` first to know what phase to build
2. Follow the state machines and permission rules in this file
3. Never skip review gates
4. Always write tests for new API routes

---

## HOW TO RUN LOCALLY

```bash
npm install
cp .env.example .env.local
# Fill in .env.local with your Supabase + Anthropic keys
npm run dev
```

Supabase: create a project at supabase.com, run the migration in `supabase/migrations/001_initial_schema.sql` in the SQL editor.

---

## FINAL RULE

Build the simplest system that is: **correct, safe, auditable, and scalable.**
