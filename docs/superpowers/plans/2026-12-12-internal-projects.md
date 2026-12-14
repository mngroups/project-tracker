# Internal Projects Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let the team create `internal` projects (no client, no billing) whose milestones finish without approval, with every client-only path refused by the BE and hidden in the FE.

**Architecture:** A `kind` column on `projects` (`client` default | `internal`). One guard in `features/projects` (`assertClientProject`) is called by every client-only write in the BE; two new milestone actions (`complete`, `reopen`) serve internal projects only. The FE reads `kind` from the project payload and switches form fields, tabs, panels and the milestone menu.

**Tech Stack:** BE `project-tracker-api`: Fastify 5 + `@mono/server-kit`, Drizzle/Postgres, Zod, Vitest + PGlite. FE `project-tracker`: Next.js 16, React 19, TanStack Query, `@mono/ui`, Vitest + RTL.

**Spec:** `docs/superpowers/specs/2026-12-12-internal-projects-design.md` (in `project-tracker`).

## Global Constraints

- Branch `feat/internal-projects` in **both** repos, off `origin/main`. Verify `git branch --show-current` before every commit. Never push to `main`.
- `project-tracker-api` has stray files from other sessions possible: stage explicit paths only.
- Commit format `<type>: <subject>` (types `feat|fix|test|docs|chore|refactor|…`, no scope). End each message with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Coverage ≥ 80% in both repos. BE: `pnpm lint && pnpm typecheck && pnpm test:coverage`. FE: `pnpm lint && pnpm typecheck && pnpm test:coverage && pnpm build`.
- BE rules: routes → service → repository; services never import Fastify; every route declares Zod request + response schemas; refusals are `AppError(422, "<Indonesian>")`; never hand-edit `src/db/migrations` (use `pnpm db:generate`); run `pnpm openapi` after route/schema changes.
- FE rules: Server Actions are the only data layer; copy in Indonesian; tests in `__tests__/`; `Button`/`PlainButton` only; `cn()` for classes; responsive at 390px and bounded width at 1440/1920.
- Existing client-project behaviour must not change.
- Values: kinds `["client", "internal"]`; labels "Klien" / "Internal"; internal milestone done label "Selesai"; menu items "Tandai selesai" / "Buka lagi"; form label "Jenis project"; responsible-person label on internal "Penanggung jawab".

## Review Focus

1. **Switch to internal with a milestone `awaiting_approval`** → 422, project unchanged (Task 2 test `refuses switch to internal while a milestone awaits approval`).
2. **A queued email for a project switched to internal after enqueue** → not sent (Task 5 test `relevance drops rows of an internal project`).
3. **A member-scope caller (client) and internal projects** → list/detail never return them, even when the client is a member of other projects (Task 1 test `client never lists internal projects`).
4. **`complete` on a client project / `submit` on an internal one** → both 422 with no status change (Task 4 tests).
5. **Editing an internal project in the FE form** → client fields are never sent, so the BE refusal never fires on a normal save (Task 7 test `internal form omits client fields from payload`).

---

## Part 1 — BE (`/Users/muhamad.irfan/PERSONAL/MONEXA/project-tracker-api`)

### Task 1: `kind` column, create, list filter, response

**Files:**
- Modify: `src/db/schema/projects.ts` (add `PROJECT_KINDS`, `kind` column + `projects_kind_check`)
- Modify: `src/db/schema/activity.ts` (`ACTIVITY_TYPES` += `"milestone_completed"`, `"milestone_reopened"`, so the check constraint changes in the same migration)
- Create: `src/db/migrations/00xx_*.sql` via `pnpm db:generate`
- Modify: `src/features/projects/schema.ts` (`projectListItemSchema.kind`, `projectFields.kind`, `listQuerySchema.kind`)
- Modify: `src/features/projects/service.ts` (`values()` maps `kind`; `toListItem` emits `kind`; list passes `kind`)
- Modify: `src/features/projects/repository.ts` (`list` filter `p.kind`)
- Test: `src/features/projects/__tests__/routes.test.ts`, `repository.test.ts`

**Interfaces:**
- Produces: `PROJECT_KINDS = ["client","internal"] as const`, `type ProjectKind`; `ProjectRow.kind`; API field `kind` on list item/detail; `GET /v1/projects?kind=internal`.

- [ ] **Step 1: Failing tests**
  - `creates an internal project`: `POST /v1/projects {name:"Ops", kind:"internal"}` → 200, `data.kind === "internal"`.
  - `defaults kind to client`: create without `kind` → `data.kind === "client"`.
  - `filters the list by kind`: one of each; `GET /v1/projects?kind=internal` → `total === 1`, item kind `internal`.
  - `client never lists internal projects`: member-scope token that is a member of a client project; an internal project exists → list returns only the client project; `GET /v1/projects/:internalId` → 404.
- [ ] **Step 2:** `pnpm vitest run src/features/projects` → FAIL (`kind` unknown).
- [ ] **Step 3:** Implement schema column `kind: text("kind", { enum: PROJECT_KINDS }).notNull().default("client")` + check; extend activity types; `pnpm db:generate`; wire schema/service/repository.
- [ ] **Step 4:** Tests pass; `pnpm typecheck`.
- [ ] **Step 5:** Commit `feat: project kind (client or internal)`.

### Task 2: Client-only guard, kind switch, client fields, members

**Files:**
- Create: `src/features/projects/kind.ts`
- Modify: `src/features/projects/service.ts` (`create`, `update`, `addMember`)
- Modify: `src/features/projects/repository.ts` (add `switchBlockers`)
- Test: `src/features/projects/__tests__/kind.test.ts` (new), `routes.test.ts`, `members-add.test.ts`

**Interfaces:**
- Produces (in `kind.ts`):
  - `KIND_MESSAGES = { internalOnly: "Aksi ini hanya untuk project internal", clientOnly: "Project internal tidak memakai fitur klien", switchBlocked: "Project ini masih memakai fitur klien (anggota klien, pembayaran, UAT, intake, atau milestone yang menunggu persetujuan), jadi tidak bisa diubah menjadi internal" }`
  - `assertClientProject(project: Pick<ProjectRow,"kind">): void` — throws `AppError(422, KIND_MESSAGES.clientOnly)` when internal.
  - `assertInternalProject(project: Pick<ProjectRow,"kind">): void` — throws `AppError(422, KIND_MESSAGES.internalOnly)` when client.
  - `CLIENT_FIELDS = ["pm_email","pm_phone","staging_url","staging_version"] as const` and `hasClientFields(body: UpdateBody): boolean` (any of them present and non-null).
- Produces (repository): `switchBlockers(orgId: string, projectId: string): Promise<boolean>` — true if any of: a `project_members` row, `contract_value`/`payment_scheme` not null, any invoice, any UAT session, `intake_id` not null, any milestone in `awaiting_approval|changes_requested`.

Note: `intake_id` is not writable through the projects API; it's set only by intake approval (`features/intakes/service.ts::approve`), which creates `kind = client` by the column default. So it needs no field rule, only the `switchBlockers` check. Approval/invoice emails can't arise on internal projects, because submit and billing are refused (Task 3) and the switch is blocked while they exist. Task 5's relevance check is the backstop.

- [ ] **Step 1: Failing tests**
  - `refuses client fields on an internal create`: `{name, kind:"internal", pm_email:"a@b.co"}` → 422 `clientOnly`.
  - `allows pm_name on internal`: `{name, kind:"internal", pm_name:"Rina"}` → 200.
  - `refuses switch to internal while a milestone awaits approval` → 422 `switchBlocked`, `kind` still `client`.
  - One 422 case each for: member, contract value set, UAT session, `intake_id`.
  - `switch to internal clears client contact fields`: client project with `pm_email`, `staging_url` → PATCH `{kind:"internal"}` → 200, both null.
  - `switch to client with client fields in one request is allowed`: internal → PATCH `{kind:"client", pm_email}` → 200.
  - `switch to internal while sending client fields is refused` → 422 `clientOnly`.
  - `refuses adding a member to an internal project` → 422 `clientOnly`, no provisioning call.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement. In `update`: `nextKind = body.kind ?? current.kind`; if `nextKind === "internal"` and `hasClientFields(body)` → refuse; if `current.kind === "client" && nextKind === "internal"` → `switchBlockers` → refuse, else add `{pmEmail:null, pmPhone:null, stagingUrl:null, stagingVersion:null}` to the update. Same `hasClientFields` check in `create` for `kind:"internal"`. `addMember` calls `assertClientProject` after `mustFind`.
- [ ] **Step 4:** Tests pass.
- [ ] **Step 5:** Commit `feat: guard client-only project fields and kind switch`.

### Task 3: Guard billing, UAT and approval decisions

**Files:**
- Modify: `src/features/billing/service.ts` (`putProjectBilling`, `applyPreset`, `createTerm`, `updateTerm`, term → invoice creation)
- Modify: `src/features/uat/service.ts` (`create`)
- Modify: `src/features/milestones/service.ts` (`decide`)
- Test: `src/features/billing/__tests__/service.test.ts`, `src/features/uat/__tests__/*` (existing service test file), `src/features/milestones/__tests__/approval-routes.test.ts`

**Interfaces:**
- Consumes: `assertClientProject` (Task 2). `mustFindProject` in billing/uat already returns the `ProjectRow`; in milestones, change `mustFindProject` to return the row.

- [ ] **Step 1: Failing tests**
  - Billing: `PUT /v1/projects/:internal/billing` → 422 `clientOnly`; same for `POST …/billing/preset` and `POST …/payment-terms`. `GET …/billing` on internal still 200 (read stays harmless; FE hides it).
  - UAT: create session on internal project milestone → 422 `clientOnly`.
  - Milestones: `submit`, `approve`, `request-changes` on internal → 422 `clientOnly`, status unchanged.
  - Regression: each of the above on a client project still 200.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Call `assertClientProject(project)` right after the project lookup in each listed method.
- [ ] **Step 4:** Tests pass.
- [ ] **Step 5:** Commit `feat: refuse billing, UAT and approvals on internal projects`.

### Task 4: Milestone `complete` / `reopen`

**Files:**
- Modify: `src/features/milestones/service.ts` (add `complete`, `reopen`)
- Modify: `src/features/milestones/routes.ts`
- Modify: `src/features/insights/service.ts` (`MILESTONE_TYPES` += the two new types)
- Modify: `src/features/updates/generator.ts` only if its milestone type list must include them (it's skipped for internal in Task 5, so leave it)
- Test: `src/features/milestones/__tests__/complete-routes.test.ts` (new), insights test

**Interfaces:**
- Consumes: `assertInternalProject` (Task 2).
- Produces:
  - `service.complete(caller: Caller, projectId: string, id: string): Promise<MilestoneItem>` — allowed from `pending|in_progress` (else 422 `MESSAGES.badStatus`); sets `status:"approved"`, `decidedBy: caller.userId`, `decidedByName: caller.userName`, `decidedAt: new Date()`; records activity `milestone_completed` `{ title }`; touches project. No billing/email/UAT hooks.
  - `service.reopen(caller, projectId, id): Promise<MilestoneItem>` — only from `approved`; sets `status:"in_progress"` and clears `decidedBy`, `decidedByName`, `decidedAt`, `decisionNote`; activity `milestone_reopened` `{ title }`.
  - Routes `POST /v1/projects/:id/milestones/:mid/complete` and `/reopen`, `preHandler: requirePermission(PERMISSIONS.manage)`, params `milestoneParamsSchema`, no body, response `envelopeSchema(milestoneSchema)`.

- [ ] **Step 1: Failing tests**
  - `completes a pending internal milestone`: → 200, `status === "approved"`, an activity `milestone_completed` row exists.
  - `refuses complete on a client project` → 422 `internalOnly`.
  - `refuses complete on an already completed milestone` → 422 `badStatus`.
  - `reopens a completed internal milestone`: → `status === "in_progress"`, `decided_at` null in DB, activity `milestone_reopened`.
  - `refuses reopen of a pending milestone` → 422.
  - `complete needs project:manage`: view-only token → 403.
  - Insights: a `milestone_completed` activity this week is counted in the milestone metric.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement service methods + routes (follow the `decisions` loop style).
- [ ] **Step 4:** Tests pass.
- [ ] **Step 5:** Commit `feat: complete and reopen milestones on internal projects`.

### Task 5: Emails and weekly updates skip internal; OpenAPI; BE PR

**Files:**
- Modify: `src/features/updates/generator.ts` (`open` query adds `eq(projects.kind, "client")`)
- Modify: `src/features/email/relevance.ts` (first: look up `projects.kind` by `row.projectId`; internal → `{ send: false }`)
- Modify: `openapi/openapi.json` via `pnpm openapi`
- Test: `src/features/updates/__tests__/generator.test.ts`, `src/features/email/__tests__/dispatcher.test.ts` (or a new `relevance.test.ts`)

**Interfaces:**
- Consumes: `projects.kind` (Task 1).

- [ ] **Step 1: Failing tests**
  - `generator skips internal projects`: one open client + one open internal project with activity this week → 1 `weekly_updates` row, for the client project.
  - `relevance drops rows of an internal project`: a pending `weekly_summary` outbox row whose project is then switched to internal → relevance returns `{ send: false }`.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement both; `pnpm openapi`.
- [ ] **Step 4:** `pnpm lint && pnpm typecheck && pnpm test:coverage` → all green, coverage ≥ 80%.
- [ ] **Step 5:** Commit `feat: no client emails or weekly updates for internal projects`; push `feat/internal-projects`; open PR (body ends with the Claude Code attribution line). GitHub CI is the gate (Vercel preview check is known-red).

---

## Part 2 — FE (`/Users/muhamad.irfan/PERSONAL/MONEXA/project-tracker`)

Start after Task 5's PR is merged (or point `API_BASE_URL` at a local BE on that branch).

### Task 6: Schemas, actions, hooks

**Files:**
- Modify: `features/projects/schema.ts` (`PROJECT_KINDS`, `PROJECT_KIND_LABEL = { client: "Klien", internal: "Internal" }`, `kind` on `projectListItemSchema`, `kind` in `projectFormSchema`, list params `kind?`)
- Modify: `features/projects/actions/projects.actions.ts` (pass `kind` in list params and create/update body)
- Modify: `features/project-detail/actions/milestones.actions.ts` (add actions)
- Modify: `features/project-detail/hooks/use-project-mutations.ts` (add hooks)
- Test: matching `__tests__/` files

**Interfaces:**
- Produces: `completeMilestoneAction(projectId: string, milestoneId: string): Promise<Milestone>`, `reopenMilestoneAction(projectId, milestoneId): Promise<Milestone>` (POST `/v1/projects/${id}/milestones/${mid}/complete|reopen`, `apiEnvelope(milestoneSchema)`); hooks `useCompleteMilestone(projectId)`, `useReopenMilestone(projectId)` invalidating the same keys as `useSubmitMilestone`, toasting the BE message on error.

- [ ] **Step 1:** Failing tests: action tests assert method/path; schema parses `kind`; hook test invalidates the project query on success.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Pass.
- [ ] **Step 5:** Commit `feat: project kind and milestone complete/reopen actions`.

### Task 7: Create/edit form, list badge and filter

**Files:**
- Modify: `features/projects/components/project-form-modal.tsx`
- Modify: `features/projects/components/project-filters.tsx`, `projects-page.tsx`, `project-mobile-card.tsx`
- Test: `features/projects/components/__tests__/*`

**Interfaces:**
- Consumes: `PROJECT_KINDS`, `PROJECT_KIND_LABEL` (Task 6).

- [ ] **Step 1: Failing tests**
  - `shows Jenis project with Klien selected by default`.
  - `internal hides PM contact and staging fields and relabels PM as Penanggung jawab`.
  - `internal form omits client fields from payload`: choose Internal after typing a PM email → create action called without `pm_email`, `pm_phone`, `staging_url`, `staging_version`.
  - `edit shows the BE refusal message` when update rejects with `switchBlocked` text.
  - `list shows an Internal badge` on internal rows (desktop table and mobile card).
  - `kind filter sends kind=internal` (filter "Semua / Klien / Internal"; kept in the URL query like the existing filters).
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement with `FloatingSelect` (or the DS radio/segmented control if one exists) and `StatusLabel` for the badge. **Step 4:** Pass.
- [ ] **Step 5:** Commit `feat: create and filter internal projects`.

### Task 8: Project detail for internal projects; FE PR

**Files:**
- Modify: `features/project-detail/components/project-tabs.tsx` (no `pembayaran` when internal)
- Modify: `project-detail-page.tsx`, `project-header.tsx` (badge), `overview-tab.tsx` (hide `contact-pm`, `latest-update-card`, staging; "Disetujui" tile → "Selesai" for internal), `milestones-tab.tsx` / `approval-banner.tsx` (hidden for internal), `client-access-panel` (not rendered for internal), `milestone-item.tsx` (status label `approved` → "Selesai" for internal), `milestone-manage-menu.tsx` ("Tandai selesai" for `pending|in_progress`, "Buka lagi" for `approved`; no "Ajukan persetujuan", no UAT item, for internal)
- Test: `features/project-detail/components/__tests__/project-detail.test.tsx`, `milestone-management.test.tsx`, `overview-tab.test.tsx`

**Interfaces:**
- Consumes: `project.kind`, `useCompleteMilestone`, `useReopenMilestone` (Task 6).

- [ ] **Step 1: Failing tests**
  - `internal project has no Pembayaran tab` and `?tab=pembayaran` falls back to Ringkasan.
  - `internal overview hides Hubungi PM, weekly update and staging`.
  - `internal milestone menu offers Tandai selesai, not Ajukan persetujuan` → click calls `completeMilestoneAction`.
  - `completed internal milestone shows Selesai and Buka lagi`.
  - Regression: `client project still shows Pembayaran tab and Ajukan persetujuan`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement (pass `kind` down; one `const isInternal = project.kind === "internal"` at the page). **Step 4:** Pass.
- [ ] **Step 5:** Screenshot-check list, create modal, detail (each tab) and milestone menu at 390px, 1440px and 1920px against a local BE; buttons reachable, no horizontal scroll.
- [ ] **Step 6:** `pnpm lint && pnpm typecheck && pnpm test:coverage && pnpm build` → green.
- [ ] **Step 7:** Commit `feat: internal project detail`; push `feat/internal-projects`; open PR (design + plan docs ride along).
