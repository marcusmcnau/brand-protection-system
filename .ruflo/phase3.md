# Ruflo Build Brief — Phase 3: Case Detail & Evidence Collection

> Read this file + CLAUDE.md + PROJECT_STATUS.md before writing any code.

---

## OBJECTIVE

Build Phase 3 of the Brand Protection System. This phase adds:
1. A full case detail page
2. Case status transitions (state machine enforced)
3. Evidence upload with SHA-256 hashing
4. Case notes

---

## FILES TO BUILD

### 1. `src/app/(admin)/cases/[id]/page.tsx`
Server component. Fetches case by ID, verifies user has access to that org.
Shows:
- Case title, status (StateBadge), priority, threat_type, target_brand, description
- Assigned user name
- Created date, resolved date if applicable
- "Change Status" button — opens a dropdown of valid NEXT states only (enforce state machine)
- CaseTimeline component below (status history)
- EvidenceList panel on right/bottom
- Takedown summary count

### 2. `src/app/api/cases/[id]/route.ts`
- `GET /api/cases/[id]` — fetch single case with relations
- `PATCH /api/cases/[id]` — update status only
  - Enforce state machine — only allow valid next states
  - NEVER allow skipping `pending_review`
  - Write to `case_status_history` on every change
  - Write to `audit_logs` on every change
  - Return 403 if user role doesn't allow the transition

Valid state transitions:
```
new                     → collecting_evidence
collecting_evidence     → analyzing
analyzing               → pending_review
pending_review          → client_visible       (requires analyst+ role)
client_visible          → enforcement_in_progress
enforcement_in_progress → resolved
resolved                → archived
```

### 3. `src/components/cases/CaseTimeline.tsx`
- Displays `case_status_history` as a vertical timeline
- Each entry: from_status → to_status, who changed it, when, optional note
- Most recent at top

### 4. `src/app/api/evidence/route.ts`
- `GET /api/evidence?case_id=xxx` — list evidence for a case
- `POST /api/evidence` — create evidence record
  - Accepts: case_id, organization_id, type, source_url, confidence_score, visibility, metadata
  - Validates all fields with Zod
  - Checks org membership
  - Sets review_status = 'pending', version = 1
  - Writes audit log

### 5. `src/components/evidence/EvidenceList.tsx`
- Lists evidence items for a case
- Shows: type icon, source_url (truncated), confidence score bar, visibility badge, review_status
- Empty state when no evidence

### 6. `src/components/evidence/EvidenceViewer.tsx`
- Renders a single evidence item in detail
- Shows all fields from the Evidence type
- Confidence score shown as colored bar (red < 0.4, yellow < 0.75, green >= 0.75)
- Review status badge
- "Approve" / "Reject" buttons (only for analysts+, only when pending)

### 7. `src/components/shared/ConfidenceBadge.tsx`
- Props: score (0.0–1.0)
- Renders: colored pill — Low (red), Medium (yellow), High (green)
- Uses getConfidenceLevel() from src/types/index.ts

---

## CRITICAL RULES (from CLAUDE.md)

- State transitions: NEVER skip `pending_review`. NEVER auto-promote to `client_visible`.
- Every state change: write to BOTH `case_status_history` AND `audit_logs`.
- Evidence: every item needs confidence_score, visibility, review_status, version.
- Never expose internal evidence to client-visible routes.
- All API routes must check org membership before returning data.
- Fail safely — no partial writes. Use transactions where possible.

---

## TECH NOTES

- Use `createClient()` from `@/lib/supabase/server` in server components and API routes
- Import types from `@/types`
- Import `cn()` from `@/lib/utils`
- UI components are in `@/components/ui/`
- All pages are Next.js 14 App Router (async server components by default)
- Use `'use client'` only when you need interactivity (onClick, useState, etc.)
