# M5 Berlin Private Beta Operating Plan

**Status:** Founder-approved operating direction; merged (PR #74)

**Date:** 2026-08-09

Related:

- M5 beta boundary and measurement: `docs/49-m5-beta-transition-and-measurement.md`
- Outcome contract proposal: `docs/50-m5-outcome-contract-proposal.md`
- Founder dashboard: `docs/14-founder-dashboard.md`
- Current M5.1 execution/readiness state: `docs/53-m5.1-beta-readiness-closure.md`

### Current operating-direction note — 2026-12-07

The Founder has discontinued the grant workstream (withdrawal submitted 7 December; IBB confirmed recording it in correspondence supplied 8 December 2026). Product completion and controlled private investor demonstrations take priority. External Cohort A market entry and public launch are deferred until separately authorized. Preserve the existing M5 operating plan for later resumption; its historical funding-specific conditions are superseded by `docs/100-gruendungsbonus-plus-post-submission-control.md` and the current Founder dashboard. Existing #237 readiness evidence and safety/legal/privacy gates are unchanged.

### Historical execution-state note — 2026-10-01

#237 completed the isolated-Preview operational rehearsal and the Founder recorded **GO for Cohort A operational readiness**. Acceptance criteria 1–13 are satisfied and #237 is closed completed. Remaining rehearsal findings are Watch-only. This operational GO does **not** authorize external Cohort A market entry while the independent GründungsBONUS Plus safe project-start boundary remains closed under `docs/100-gruendungsbonus-plus-post-submission-control.md`. Production Sentry remains intentionally OFF/unwired by Founder decision. Preview synthetic fixtures and metrics are test-only and must never be counted as real M5/Cohort A evidence.

The 2026-08-12 note below is retained as historical execution context and is superseded for current readiness state.

### Historical execution-state note — 2026-08-12

This document preserves the operating direction approved in M5.0. Subsequent separately authorized M5.1 work has now implemented the outcome contract through Units D/E, provisioned persistent isolated Preview through F/F2, and implemented plus hosted-Preview-verified minimal Sentry through G1/G2. Production Sentry remains intentionally unwired. Unit H (legal/support readiness) is the exact current next unit and is **not started**; Unit I has baseline investigation evidence but is not formally closed. Cohort A readiness remains **BLOCKED**. See `docs/53-m5.1-beta-readiness-closure.md` for the authoritative execution state.

## 1. Objective

Run a controlled Berlin private beta that determines whether Stint can produce legitimate applications, completed-interview conversions, and confirmed hires without expanding into a broad marketplace or ATS.

M5 is operational and product-led. Engineering work is evidence-driven.

## 2. Staged cohorts

| Cohort | Participating employers | Legitimate vacancies | Candidates | Required outcome before expansion |
|---|---:|---:|---:|---|
| A — Proof | 3–5 | 10–20 | 20–30 | first completed-interview conversion |
| B — Validation | 8–10 | 30–50 | 60–100 | repeated completed-interview conversions + first confirmed hire |
| C — Full target | 20 | 100 | 200 | 10 completed-interview conversions + 3 confirmed hires |

Do not expand cohorts solely because registration numbers are reached. Trust/safety, vacancy legitimacy, candidate usability, and outcome quality remain gates.

Top-level metric definitions are authoritative in `docs/49`.

## 3. Geographic boundary

Berlin remains the only active market under D-004 and current anti-goals.

For M5:

- employer vacancies represent work in Berlin;
- candidate recruitment focuses on people seeking Berlin work;
- no Brandenburg/nationwide expansion is introduced merely to increase supply;
- travel-time sophistication remains deferred unless observed evidence shows the current Berlin-level boundary causes a material blocker.

## 4. Cohort A employer segment — approved

### Cleaning-first wedge

Cohort A should prioritize simple legitimate cleaning demand:

1. small/medium cleaning businesses;
2. property managers / managed-property operators with recurring cleaning needs;
3. selected shops/retail premises with legitimate cleaning requirements;
4. a small number of private household employers where verification and privacy handling remain straightforward.

A narrow exception permits **1–2 adjacent low-language-barrier employers** only when:

- founder access is strong; and
- the hiring model remains simple and compatible with the current Stint workflow.

Do not deliberately run a broad multi-sector Cohort A.

Rationale:

- cleaning is already an explicit initial use case;
- requirements are comparatively structured;
- limited-German candidates can plausibly match without a CV/document workflow;
- recurring demand can produce multiple legitimate vacancies per employer.

## 5. Candidate segment

Primary Cohort A candidate profile:

- legally allowed to work in Germany;
- based in Berlin / seeking Berlin work;
- limited German is a meaningful barrier;
- interested in the active employer/vacancy segment;
- willing to complete the lightweight Stint profile rather than requiring a CV-first workflow.

Candidate recruitment should prioritize channels where trust and direct feedback are possible rather than anonymous volume.

Potential channels:

- founder/referral network;
- Berlin migrant/newcomer community groups;
- language schools;
- employment-support NGOs/community organizations;
- permitted WhatsApp/Facebook/community groups;
- partner referrals;
- direct offline/community outreach.

Candidate profiles must never be scraped or imported from public groups.

## 6. Employer acquisition channels

Recommended order:

1. founder/direct network and warm introductions;
2. direct outreach to relevant Berlin cleaning employers;
3. property-management / cleaning-business introductions;
4. local business associations/community organizations;
5. inbound/referral from participating employers;
6. at most 1–2 founder-accessible adjacent low-language-barrier employers under the approved exception.

Do not use unrestricted job scraping as the M5 supply strategy.

## 7. Founder-assisted onboarding

Manual founder assistance is explicitly acceptable during M5.

The founder may:

- walk an employer through onboarding/verification;
- help structure a legitimate vacancy without fabricating facts;
- observe a candidate completing onboarding;
- explain the Stint workflow;
- collect usability feedback;
- help a user recover from an ordinary issue using supported flows.

The founder must not:

- bypass verification/publication rules through direct DB changes;
- impersonate users to manufacture activity;
- fabricate vacancies or outcomes;
- count test/demo data toward M5 metrics.

Manual assistance is evidence gathering, not evidence falsification.

## 8. Weekly operating cadence — approved

Run one structured M5 review per week.

### Review inputs

- cumulative participating employers / target;
- current active/safe employers;
- cumulative verified vacancies / target;
- current effective-public vacancy supply;
- completed-onboarding cohort candidates / target;
- raw registrations as diagnostic only;
- submitted applications;
- reviewed/shortlisted applications;
- completed-interview conversions;
- total completed interview rounds as diagnostic history;
- confirmed hires;
- employer recruitment pipeline;
- candidate recruitment pipeline;
- trust/safety incidents;
- technical incidents;
- repeated support requests;
- repeated usability blockers.

### Review output

Every observed problem goes into exactly one operating bucket:

1. **Operate manually** — founder can handle safely at current scale;
2. **Fix now** — material blocker, beta-measurement requirement, or security/privacy/accessibility issue;
3. **Watch** — plausible issue with insufficient evidence;
4. **Defer** — does not materially affect the beta thesis.

Normal beta engineering loop:

> Observe problem → confirm it matters → smallest fix → test → deploy → observe again.

Use heavier discovery/decision planning only for changes affecting schema/database, authorization/RLS, privacy, security, matching authority, employment/legal boundaries, or major architecture.

## 9. Feedback collection

Keep feedback lightweight and tied to actual events.

### Candidate prompts

After onboarding:

- What was confusing?
- Was anything important impossible to express?
- Did the jobs look relevant and understandable?

After application:

- Did you understand what was sent?
- Was any expected information missing?
- Would you have abandoned without founder help?

After interview/outcome:

- Did Stint accurately represent the opportunity?
- Was the employer/job consistent with expectations?

### Employer prompts

After vacancy publication:

- What was difficult to express?
- Were required fields appropriate?

After applicant review:

- Could you decide what to do next from the Stint profile?
- What information was truly missing?

After interview/hire:

- Was the candidate reasonably matched?
- What would have prevented the interview/hire?

Avoid long generic satisfaction surveys during Cohort A.

## 10. Blocker intake

Promote a blocker to engineering when at least one condition holds:

- a user cannot complete a core journey;
- data displayed/recorded is wrong or misleading;
- authorization/privacy/security is incorrect;
- accessibility prevents practical use;
- multiple real users encounter the same friction;
- founder workaround becomes unsafe or repeatedly expensive;
- beta measurement cannot be trusted without the change.

Otherwise record the evidence and classify it in the weekly review.

## 11. Moderation and safety procedure

The merged M4 operator controls are the default response surface.

### Priority incidents

Treat these as immediate review items:

- suspected scam/fraud;
- misleading pay or materially false vacancy information;
- discriminatory/abusive vacancy content;
- unsafe/private-location concern;
- employer identity/verification concern;
- candidate reports that a vacancy is not the work advertised;
- suspected compromised employer account.

### Response sequence

1. capture report/facts using the beta support channel;
2. assess immediate candidate risk;
3. if necessary, moderate the vacancy and/or suspend the employer using existing controls;
4. preserve the existing audit trail;
5. contact affected users where appropriate;
6. document whether the incident exposes a product/systemic gap;
7. decide whether engineering work is required.

Do not build a user-facing report intake system merely because founder-assisted intake is manual.

## 12. Account/privacy support

For export/deletion support:

- prefer the user's existing account export/deletion controls;
- never ask users for passwords or session tokens;
- never paste service-role credentials into support channels;
- if deletion fails, use documented privileged reconciliation procedures rather than ad-hoc table mutation;
- treat stale-JWT/authorization anomalies as security incidents.

## 13. Technical incident response

### Severity A — stop/contain

Examples:

- cross-user data exposure;
- authorization/RLS bypass;
- incorrect deletion/export privacy boundary;
- compromised secret;
- destructive data corruption;
- widespread production authentication failure.

Response:

1. stop affected beta flow / pause cohort activity where needed;
2. contain exposure;
3. preserve logs/evidence;
4. fix with security/privacy review;
5. prove locally/Preview before resuming affected traffic.

### Severity B — significant journey failure

Examples:

- applications cannot be submitted;
- employer cannot review candidates;
- effective-public vacancies disappear incorrectly;
- repeated server errors.

Response: smallest tested correction with expedited beta-fix PR.

### Severity C — usability/cosmetic

Record and review weekly unless accessibility or trust is materially affected.

## 14. Beta-readiness infrastructure

### Isolated Preview environment

Required before systematic external testing of iterative builds.

Plan:

- separate Preview Supabase project/environment;
- Preview-scoped browser-safe URL/key;
- no Production DB reuse;
- disposable/non-real fixtures;
- documented reset/teardown procedure;
- hosted destructive proof remains separately authorized.

Provisioned **2026-08-11** (M5.1 Unit F2) as a standalone Preview Supabase
project, satisfying the plan above — see
`docs/52-preview-environment-runbook.md` for the full record. (This
document's own originating PR did not configure Preview; that happened
later, via M5.1 Unit F.)

### Minimal Sentry — approved readiness requirement

The M5.0 requirement was to configure Sentry before intentional Cohort A external traffic subject to the approved boundary:

- EU region where available on the selected plan;
- error monitoring only;
- no session replay;
- no request-body capture;
- no application/vacancy payload capture;
- scrub unnecessary email/user identifiers;
- separate Preview and Production environments;
- retention target 30 days or less where supported;
- no PostHog in Cohort A.

**Current status:** repository implementation is complete through M5.1 G1 (PR #86), and hosted **Preview** activation/verification is complete through G2, including client capture, server `onRequestError` capture, source-map verification, privacy inspection, and temporary-test cleanup. **Production Sentry remains intentionally unwired** pending the separate legal/privacy/activation decision. Full evidence is recorded in `docs/53-m5.1-beta-readiness-closure.md`.

### Production demo fixtures

Existing retained hosted Demo fixtures have a documented cleanup date of **2026-09-02**.

Operational requirement:

- remove them by that date; or
- explicitly re-authorize a new retention period with reason.

They never count toward M5 metrics.

### External-facing legal readiness — approved gate

The founder owns beta-readiness completion.

Intentional Cohort A external traffic is gated on qualified German legal review/finalization of:

- Impressum/business identity;
- Privacy notice reflecting actual processing;
- Terms suitable for the beta;
- support/contact channel;
- Sentry disclosure if required.

**Current status:** open. M5.1 Unit H is the exact current next unit and has **not started**. This recovery/update does not authorize Unit H work.

This is a readiness gate, **not** a claim of full GDPR compliance.

## 15. M5 measurement operating rules

### Participating employer

Count one unique employer when:

- onboarding is complete;
- employer is verified; and
- at least one employer-submitted vacancy became effective-public during M5.

Once counted, retain historical participation even if later paused, withdrawn, suspended, or verification changes.

Track current active/safe employer supply separately.

### Verified vacancy

Count one unique employer-submitted vacancy when it became effective-public at least once during M5 while employer verification was valid.

Do not count seed/demo vacancies or drafts that never became public.

Count once historically and track current effective-public supply separately.

### Candidate

Count one unique candidate when essential onboarding is complete.

Pre-existing completed candidates count only when explicitly enrolled into an M5 cohort.

Raw registrations are diagnostic only.

### Completed interview

Store each legitimate distinct completed interview round as an `interview_completed` event if/when the outcome contract is implemented.

For the top-level target, count **distinct applications with at least one active, non-voided interview-completed event**.

Multiple interview rounds on one application do not inflate the top-line target.

### Confirmed hire

Count an application once when it has an active, non-voided employer-recorded `hired` event.

`applications.status = accepted` never counts automatically.

**Current implementation note:** the outcome contract described prospectively in M5.0 was subsequently implemented through separately authorized M5.1 Units D/E. The historical wording above remains the original operating rule; current implementation status is in `docs/53-m5.1-beta-readiness-closure.md`.

## 16. Outcome correction and candidate/deletion behavior

Approved operating intent for future implementation:

- append-only outcome history;
- void/replacement corrections;
- no hard edit/delete of outcome history;
- candidate may read own active outcome type + occurred timestamp only;
- after candidate deletion, block new outcome events;
- preserve existing non-identifying historical outcome facts;
- allow `occurred_at` backdating up to 30 days;
- prohibit future dating except negligible fixed clock-skew tolerance;
- DB-generate immutable `recorded_at`.

No schema/runtime work is implemented by this PR.

**Current implementation note:** this statement describes PR #74 itself and remains historically correct. Later M5.1 Units D/E implemented the approved contract under separate founder authorization.

## 17. Cohort advancement gates

### A → B

Minimum:

- at least one completed-interview conversion under the approved metric;
- no unresolved Severity A incident;
- no repeated blocker preventing candidate application or employer review;
- vacancy legitimacy/moderation process workable manually;
- outcome measurement implementation trusted if the interview is counted in-product;
- legal/Sentry/Preview readiness remains appropriate for the next traffic level.

### B → C

Minimum:

- repeated completed-interview conversions;
- first confirmed hire;
- acquisition channels show repeatability beyond a single founder relationship;
- support burden remains manageable or has evidence-backed fixes;
- monitoring/Preview/legal readiness is stable for larger cohort traffic.

## 18. Explicit non-goals during Cohort A

Do not introduce without evidence:

- chat;
- native apps;
- reviews/ratings;
- AI matching/embeddings/vector search;
- payments/payroll;
- subscriptions;
- full ATS;
- video interviewing;
- multi-city support;
- unrestricted scraping;
- CV upload;
- saved jobs;
- sophisticated analytics dashboards;
- PostHog/session replay.

## 19. Approval state

The founder has approved:

- cleaning-first Cohort A with 1–2 narrow adjacent-employer exceptions;
- all top-level M5 counting semantics;
- interview conversion counting capped at one per application;
- candidate-safe outcome visibility;
- append-only correction;
- deleted-candidate outcome freeze;
- 30-day timestamp backdating;
- minimal Sentry boundary;
- founder-owned qualified German legal-review gate;
- weekly `Operate manually / Fix now / Watch / Defer` cadence.

No additional M5.0 operating-plan decision remains open. PR #74 is merged. Current M5.1 execution/readiness state is in `docs/53-m5.1-beta-readiness-closure.md`: Units A through G2 are complete, Unit H is the exact current next unit and **not started**, Unit I is not formally closed, and Cohort A readiness is **BLOCKED**.
