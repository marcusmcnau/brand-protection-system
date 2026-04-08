# Brand Protection System

A production-grade, multi-tenant brand protection platform for detecting, investigating, and taking down fraudulent domains, counterfeit listings, and brand impersonation threats.

## Quick Start

```bash
npm install
cp .env.example .env.local
# Fill in your Supabase + Anthropic keys
npm run dev
```

## For AI Agents

Read `CLAUDE.md` for the full system spec, rules, and architecture.
Read `PROJECT_STATUS.md` for the current build phase and what to work on next.

## Tech Stack

- **Framework**: Next.js 14 (App Router) + TypeScript
- **Database**: Supabase (PostgreSQL + Auth + Storage)
- **UI**: Tailwind CSS + shadcn/ui
- **AI**: Anthropic Claude API
- **Agent orchestration**: [Ruflo](https://github.com/marcusmcnau/ruflo)

## Repository

`github.com/marcusmcnau/brand-protection-system`
