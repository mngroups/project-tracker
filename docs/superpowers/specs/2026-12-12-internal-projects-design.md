# Project Tracker — internal projects (design)

Date: 2026-12-12 · Status: approved · Repos: `project-tracker-api` (BE), `project-tracker` (FE)

## Context

Project Tracker is built for client work: every project carries a PM contact, staging link, milestones the **client approves**, UAT sessions, billing (contract value, invoices, PPN, NPWP), client emails and an optional intake/Discovery link. The team also has its own work (no client, no billing) and wants to track it in the same app. Today there is no way to mark a project as "ours": every project drags in the client approval flow, billing and client emails.

Visibility is already right for this: `org`-scope callers (the team) see every project; `member`-scope callers (clients) only see projects where they have a `project_members` row (`src/features/projects/scope.ts`). Scope is derived from permissions in `src/auth-context.ts`: `project:manage`, `project.internal:view` or `project.intake:manage` → `org`, otherwise `member`. `project_members` rows are only created by `addMember` (client access); project creation adds none. So an internal project, which refuses `addMember`, is invisible to clients without touching `visibleProjects`.

## Decisions made with the owner

| Topic                          | Decision                                                  |
| ------------------------------ | --------------------------------------------------------- |
| Who uses it                    | The team itself, for internal work                        |
| What an internal project lacks | No client, no billing                                     |
| Milestones                     | Finish directly, no approval step                         |
| Approach                       | A: a `kind` column on `projects` (`client` \| `internal`) |

## Goals / non-goals / anti-goals

**Goals:** the team can create an internal project and run it with milestones, tasks, files, notes and activity; the client-only parts are hidden in the FE **and refused by the BE**; the project list tells the two kinds apart and can filter by kind.

**Non-goals:** a team workload / capacity view, time tracking, internal sign-off on milestones, a separate app or menu for internal work, changes to how client projects behave.

**Anti-goals (fails even if it works):**
- A client sees an internal project, or anything from it, through the list, home, feed, bell, insights or email.
- An internal project sends any email (approval request/reminder, invoice, weekly summary) or can hold billing data.
- Any client-project behaviour changes (existing projects must behave exactly as today).

## Approaches considered

- **A. `kind` column on `projects` — chosen.** One place for all projects; tasks, files, activity, notes, progress and insights keep working. Cost: each client-only feature must check `kind`, so the rule lives in several services (mitigated by one shared guard, below).
- **B. Separate internal-project feature/tables.** Clean, but duplicates milestones, tasks, files, activity and progress, which would drift. Rejected.
- **C. No flag, convention ("no client members + no billing = internal").** No migration, but milestones would still wait on a client approval that never comes, emails could still fire, and nothing stops billing being filled in. Doesn't meet the need. Rejected.

## Design

### Data (BE)

- `projects.kind text not null default 'client'` with check `kind in ('client','internal')`; `PROJECT_KINDS = ["client","internal"] as const` next to the other enums in `src/db/schema/projects.ts`. Drizzle migration; existing rows become `client`.
- No new milestone status. A completed internal milestone is stored as `approved` (so progress, forecast and "done" counts need no change) with `decided_by`/`decided_at` set to the person who completed it. The FE shows it as **"Selesai"** on internal projects. _(Builder call recorded here: reuse `approved` rather than add a `completed` status.)_

### API (BE)

- `kind` is in the project response, accepted on create (`createBodySchema`, default `client`) and filterable on list (`?kind=client|internal`).
- **Permissions** _(my call)_: create, kind switch and the complete/reopen actions need `project:manage`, like every other project write. The list filter needs only `project:view`.
- **Changing kind** on update _(my call)_: `internal → client` always allowed. `client → internal` refused (422, Indonesian message) if the project has client members, billing set up (`contract_value` not null or `payment_scheme` not null), any invoice, any UAT session, an `intake_id`, or any milestone in `awaiting_approval` / `changes_requested` (those states have no way forward in the internal flow). On a successful switch to internal, `pm_email`, `pm_phone`, `staging_url`, `staging_version` are cleared in the same update. Past weekly-update records and activity stay as history.
- **Partial updates** _(my call)_: the guard validates the request against the **resulting** kind (`body.kind ?? stored.kind`). Switching to `client` and setting billing in one request is allowed. Switching to `internal` while sending client or billing fields is refused.
- **One guard**, e.g. `assertClientProject(project)` in `features/projects`, throwing 422 with a clear message, used by every client-only write:
  - billing routes (all `PUT/POST/PATCH` in `features/billing/routes.ts`) and billing fields on project create/update (`contract_value`, `ppn_enabled`, `payment_scheme`, `billing_*`, `retainer_*`) — refused for internal;
  - client fields on create/update: `pm_email`, `pm_phone`, `staging_url`, `staging_version`, `intake_id` — refused (not silently ignored) for internal; `pm_name` stays allowed as "Penanggung jawab";
  - adding project members (client access) — refused for internal;
  - UAT session create — refused for internal;
  - milestone `submit` / `approve` / `request_changes` — refused for internal.
- **New milestone actions, internal only:**
  - `POST /v1/projects/:id/milestones/:milestoneId/complete` (`project:manage`): from `pending | in_progress` → `approved`; records activity `milestone_completed`; no email/notification to clients.
  - `POST /v1/projects/:id/milestones/:milestoneId/reopen` (`project:manage`) _(my call — team owns its own milestones, mistakes happen)_: `approved → in_progress`, clearing `decided_by`, `decided_by_name`, `decided_at`, `decision_note` (history lives in the activity feed); records activity `milestone_reopened`.
  - Both refused (422) on client projects. Edit/delete rules for an `approved` milestone stay as today (reopen first).
- **Activity, bell, insights:** `milestone_completed` / `milestone_reopened` are added to the activity types and to `MILESTONE_TYPES` in `features/insights/service.ts`, so the "this week" insight counts them. The bell (`features/notifications`) already lists unseen activity through `visibleProjects`, so the team sees internal-project activity there with no change. `home.awaiting` only lists `awaiting_approval`, which internal projects never reach.
- **Email and jobs:** `enqueueReminders`, `reconcileActionEmails`, `enqueueWeeklySummaries` and the invoice triggers skip `kind = 'internal'` explicitly (don't rely on "no recipients"). The outbox dispatcher also drops a queued row whose project is now internal, which covers rows queued before a switch. The weekly update record (`features/updates`) is not generated for internal projects.
- OpenAPI regenerated; `repo-rules` / openapi tests updated.

### UI (FE)

- **Create project form:** a "Jenis project" choice — _Klien_ (default) / _Internal_ — at the top. Choosing Internal hides PM contact, staging, intake and billing fields; "PM" becomes "Penanggung jawab".
- **Project list:** an "Internal" badge on internal rows; a kind filter (Semua / Klien / Internal). Follows the table pattern already in use.
- **Project detail, internal:**
  - Tabs: Ringkasan, Aktivitas, Milestone, File. No Pembayaran.
  - Hidden: Hubungi PM (`contact-pm`), client access panel, approval banner/modal, latest weekly update card, staging link, UAT entry points.
  - Milestone menu: "Tandai selesai" (pending/in_progress) and "Buka lagi" (selesai), replacing "Ajukan approval". Status label "Selesai" instead of "Disetujui".
  - Header shows the "Internal" badge.
- **Edit project:** kind can be switched in the edit form; a refused switch shows the BE's message (per repo convention, show `data.reason`/message from the API).
- Clients never reach any of this (BE scope), so no client-side gating beyond the above.
- Mobile 390px and desktop 1440/1920 screenshot checks per the repo's UI rules.

### Rollout

1. BE: migration + `kind` + guard + complete/reopen + job skips, released first (backward compatible: default `client`, new field is additive).
2. FE: consume `kind`, new form/list/detail behaviour, behind no flag (nothing changes for client projects).
   Coverage stays at the repo default (80%); every guard and both new actions get unit + DB tests, including "client project unchanged" regressions.

## Left to the builder

- Exact Indonesian copy for refusal messages and empty states.
- Whether the kind filter lives in the URL query (preferred, matches other list filters if they do).
- Activity feed rendering for `milestone_completed` / `milestone_reopened` (reuse existing milestone activity styling).
- Whether `home` / `insights` need any change for staff (expected: none; verify internal projects appear only for org scope).
