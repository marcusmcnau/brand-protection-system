# PROJECT_STATUS.md — Brand Protection System

> This file is the single source of truth for project stage and next actions.
> Update this file at the END of every build session.
> AI agents should READ this before starting any work.

---

## CURRENT PHASE: Phase 3 — Case Detail & Evidence Collection

**Status: ⬜ Not Started**
**Last updated: 2026-04-07**

---

## COMPLETED ✅

### Phase 1 — Foundation & Core Schema
- [x] GitHub repository: `github.com/marcusmcnau/brand-protection-system`
- [x] Ruflo fork: `github.com/marcusmcnau/ruflo`
- [x] `CLAUDE.md` — master AI project guide
- [x] `package.json`, `next.config.ts`, `tsconfig.json`, `tailwind.config.ts`
- [x] `.env.example`, `.gitignore`
- [x] `src/types/index.ts` — all TypeScript types
- [x] `supabase/migrations/001_initial_schema.sql` — full database schema
- [x] Supabase client/server helpers (`src/lib/supabase/`)
- [x] `middleware.ts` — session refresh + route protection
- [x] `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/globals.css`
- [x] `.claude/settings.json` — ruflo config

### Phase 2 — Authentication & Admin Shell
- [x] `src/lib/utils.ts` — cn(), formatDate, priorityLabel, etc.
- [x] shadcn/ui base components: Button, Input, Label, Card, Badge, Separator
- [x] `src/app/(auth)/login/page.tsx` — login form with validation
- [x] `src/app/(auth)/login/actions.ts` — loginAction + logoutAction server actions
- [x] `src/components/layout/Sidebar.tsx` — dark sidebar with nav links
- [x] `src/components/layout/Header.tsx` — page header with user + logout
- [x] `src/app/(admin)/layout.tsx` — admin shell with auth guard
- [x] `src/app/(admin)/dashboard/page.tsx` — KPI cards + recent cases
- [x] `src/components/cases/StateBadge.tsx` — case status badge
- [x] `src/components/cases/CaseCard.tsx` — case list card with priority + meta
- [x] `src/app/(admin)/cases/page.tsx` — paginated cases list with filters + search
- [x] `src/app/api/cases/route.ts` — GET (paginated list) + POST (create) with auth + audit log

---

## NEXT UP — Phase 3: Case Detail & Evidence Collection

Build in this order:

### 1. Case Detail Page
- `src/app/(admin)/cases/[id]/page.tsx`
  - Full case info: title, status, priority, threat type, description
  - Status timeline (CaseStatusHistory)
  - Evidence list panel
  - Takedown list panel
  - "Move to next state" action button (with review gate enforcement)

### 2. Case Status Transition API
- `src/app/api/cases/[id]/route.ts` — GET single, PATCH (status transition only)
  - Enforce state machine: no skipping states
  - Log every transition to `case_status_history`
  - Write audit log on every change
  - `pending_review` → `client_visible` requires analyst role minimum

### 3. Evidence Upload
- `src/app/api/evidence/route.ts` — POST (create evidence record)
- `src/components/evidence/EvidenceList.tsx`
- `src/components/evidence/EvidenceViewer.tsx`
  - Support `screenshot`, `html`, `identifier`, `whois` types
  - Upload artifact to Supabase Storage
  - Compute SHA-256 hash of artifact before upload
  - Store confidence_score, visibility, review_status

### 4. Case Notes
- Add notes/comments to a case
- `src/app/api/cases/[id]/notes/route.ts`

---

## PHASE ROADMAP

| Phase | Name | Status |
|---|---|---|
| 1 | Foundation & Core Schema | ✅ Complete |
| 2 | Authentication & Admin Shell | ✅ Complete |
| 3 | Case Detail & Evidence Collection | ⬜ Not Started |
| 4 | Takedown Workflow | ⬜ Not Started |
| 5 | AI Integration (summarization, clustering) | ⬜ Not Started |
| 6 | Job Queue & Background Workers | ⬜ Not Started |
| 7 | Client Portal | ⬜ Not Started |
| 8 | Reporting & PDF Export | ⬜ Not Started |
| 9 | Suppression System | ⬜ Not Started |
| 10 | Audit Logs & Compliance UI | ⬜ Not Started |
| 11 | Production Hardening & Deployment | ⬜ Not Started |

---

## ARCHITECTURE DECISIONS LOG

| Date | Decision | Reason |
|---|---|---|
| 2026-04-07 | Next.js 14 App Router | Full-stack, RSC, server actions |
| 2026-04-07 | Supabase | Postgres + Auth + Storage in one |
| 2026-04-07 | shadcn/ui | Accessible, composable, zero runtime |
| 2026-04-07 | Ruflo for orchestration | Multi-agent parallel builds |
| 2026-04-07 | Zod for API validation | Type-safe parsing, great errors |
| 2026-04-07 | Server Actions for auth | Simpler than API routes for forms |

---

## KNOWN ISSUES / BLOCKERS

- Supabase project not yet created — developer must create project at supabase.com and run `supabase/migrations/001_initial_schema.sql`
- `.env.local` not yet filled in — see `.env.example`
- `npm install` has not been run yet — run before starting dev server

---

## NOTES FOR NEXT AI SESSION

When you start a new session on this project:
1. Read `CLAUDE.md` for full system rules and architecture
2. Read this file (`PROJECT_STATUS.md`) for current phase
3. Start with **Phase 3: Case Detail & Evidence Collection** (listed above)
4. Key rules to remember:
   - ALL state transitions must go through the state machine — no skipping
   - `pending_review` → `client_visible` requires human approval (never auto-transition)
   - Every state change writes to `case_status_history` AND `audit_logs`
   - Evidence artifacts must be hashed (SHA-256) before storage
   - AI outputs must store model + timestamp + prompt version
