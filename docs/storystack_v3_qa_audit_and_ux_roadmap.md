# StoryStack v3.0 — Comprehensive QA Audit, Bug Report & UX/UI Optimization Roadmap

**Target Application:** StoryStack v3.0 (`Variant C · Bengaluru`)  
**Flagship Client Profile:** VoltPulse Media (`CLIENT_01` · 6 Clients Active)  
**Environment Tested:** `http://localhost:5173` (All 5 Routes: `/`, `/content`, `/tester`, `/audit`, `/governance`)  

---

## 1. Executive Summary & Overall Assessment

StoryStack v3.0 is structurally sound at the core logic layer: zero runtime exceptions, zero dead routes, deterministic in-browser Gate 2/3/4 validation, and working state transitions across filters, pagination, and Human-in-the-Loop (HITL) approval drawers.

However, **three systemic failure patterns** degrade usability and trust:
1. **Unconstrained Table Column Geometry:** Dense data tables (`/content`, `/audit`, `/governance`) lack explicit column sizing, text truncation (`line-clamp`), or responsive horizontal scroll indicators—causing critical status badges (`GATE`, `MANAGER HITL`, `WINNER`) to clip off-screen.
2. **State & Scroll Lifecycle Leaks:** Route transitions fail to reset `window.scrollTo(0, 0)`, leaving users stranded mid-page on newly loaded views, while client-side HITL mutations (`APPROVED` / `REJECTED`) and audit filter states lack persistence or clear reset affordances.
3. **Validation & Feedback Ambiguities:** Subtle discrepancies in the Live Gate Tester—such as truncating matched 4-gram spans without disclosure and displaying `"Mandatory disclosure line detected verbatim"` even when enforcement is unchecked—create cognitive friction for auditors.

---

## 2. What Is Broken & Needs Fixes (Prioritized Bug Report)

### P0 — Critical Layout & Data Clipping Bugs

#### Bug #1: Horizontal Overflow & Off-Screen Action Clipping in Content Library (`/content`)
* **Observed Behavior:** When rows are populated, the `HEADLINE` column expands unconstrained, pushing `WORDS`, `4-GRAM %`, `GATE`, and `MANAGER HITL` outside the visible viewport. Conversely, in the empty filter state, all 8 columns fit cleanly inside the container.
* **Root Cause:** Missing `table-layout: fixed` or `max-w-*` + `truncate` on the `HEADLINE` cell (`<td>`), combined with unstyled overflow containers lacking visual scroll cues.
* **Fix:**
  * Constrain `HEADLINE` with `max-w-[260px] lg:max-w-[340px] truncate` and attach a native `title` attribute or hover tooltip for the full headline.
  * Pin `GATE` and `MANAGER HITL` columns or apply `overflow-x-auto` with subtle right-edge gradient scroll shadows so users immediately see scrollable columns.

#### Bug #2: Severe Vertical Column Crushing & Clipping in 30-Case Audit Table (`/audit`)
* **Observed Behavior:** In the `30-Case Audit Table (30)` view, `CLAIM TESTED` collapses into a narrow column (~15 lines tall per row), `4-GRAM %` is partially clipped, and `GATE OUTCOME` overflows completely off-screen to the right.
* **Root Cause:** Excessive column count competing for horizontal space without `min-w-[...]` rules on wide text columns (`CLAIM TESTED`) or collapsible/expandable row details.
* **Fix:**
  * Assign `min-w-[280px]` to `CLAIM TESTED` and clamp text to 2–3 lines (`line-clamp-3`) with an expandable accordion row or slide-over detail drawer on row click (matching the UX pattern already built in `/content`).

#### Bug #3: Clipped `WINNER` Badges in 6-Case Tool Benchmark (`/governance`)
* **Observed Behavior:** At standard desktop viewport widths, the rightmost `WINNER` column badges truncate mid-word (`Hybrid Split-St`, `General Chat (B`, `Perplexity (Sta`).
* **Root Cause:** Missing `whitespace-nowrap` and insufficient container width / horizontal scroll padding on the benchmark table wrapper.
* **Fix:** Add `whitespace-nowrap` to badge pills, wrap the table in an `overflow-x-auto` container with right padding, or replace verbose badge strings with concise tags + tooltip subtitles.

---

### P1 — Functional & Logic Discrepancies

#### Bug #4: Unannounced Truncation of Matched 4-Gram Spans (`/tester`)
* **Observed Behavior:** For `PIECE_01`, the Live Gate Evaluation header reports `MATCHED 4-GRAM SPANS (14)`, yet only **10 span pills** are rendered in the UI with no `+4 more` badge or toggle.
* **Root Cause:** Hardcoded `.slice(0, 10)` on the rendered span array without rendering the remainder count.
* **Fix:** Either render all matched spans (14 short phrases easily wrap cleanly in 2–3 rows) or append a clickable `+4 more` pill that expands the full list.

#### Bug #5: Misleading Gate 4 Status Copy When Enforcement Is Disabled (`/tester`)
* **Observed Behavior:** Unchecking `Enforce Gate 4 ASCI Disclosure` while the disclosure sentence remains in the editor still displays `Gate 4 · Verbatim ASCI SGC 2026 Disclosure: PASS — Mandatory disclosure line detected verbatim.`
* **Root Cause:** Gate 4 evaluates text presence regardless of the checkbox state, and the UI label continues to call it *"Mandatory"* even when the user explicitly disabled enforcement.
* **Fix:**
  * When `Enforce Gate 4` is unchecked: display a `BYPASSED` or `OPTIONAL (DETECTED)` badge with copy `"Enforcement disabled — disclosure text present in draft"` (or `"Enforcement disabled — skipped"` when absent) so auditors never confuse optional detection with enforced compliance.

#### Bug #6: Route Navigation Preserves Previous Scroll Position (`/` → `/governance`)
* **Observed Behavior:** Clicking `Governance Details` from a scrolled `Overview` page navigates to `/governance` at the previous scroll offset (`~34%` down the page) instead of starting at the top.
* **Root Cause:** Missing scroll-restoration handler on route change in the SPA router (`useEffect` watching `location.pathname`).
* **Fix:** Add a global `<ScrollToTop />` router hook (`window.scrollTo({ top: 0, behavior: 'instant' })`) on pathname changes.

---

### P2 — Missing Empty States & Interaction Consistency

#### Bug #7: Blank Table Body on Zero Search Results in Audit Table (`/audit`)
* **Observed Behavior:** Filtering or searching with zero matches (e.g., `"nonexistent_xyz"`) renders an empty `<tbody>` with no feedback message, unlike `/content` which cleanly displays `"No content pieces match the active filters."`
* **Fix:** Reuse the empty-state component from `/content` with a `"Clear all filters"` action button.

#### Bug #8: Asymmetric Row Interactivity Between `/content` and `/audit`
* **Observed Behavior:** Clicking a row in `/content` opens a slide-over detail/HITL drawer, whereas clicking a row in `/audit` does nothing—despite `CLAIM TESTED` text being heavily truncated/wrapped and requiring inspection.
* **Fix:** Add a slide-over `Audit Case Inspector` drawer on `/audit` row click showing the full claim text, source tier classification (`Tier_1_Public`, `Tier_2_Brief_Fictional`, `Tier_3_Ungrounded`), Gate 3 verdict rationale, and exact 4-gram overlap tokens.

#### Bug #9: `Reset Preset` Behavior Ambiguity (`/tester`)
* **Observed Behavior:** Clicking `Reset Preset` resets Target Channel (`LinkedIn`), re-enables `Enforce Gate 4`, and wipes custom banned phrases, while preserving the currently selected preset dropdown value. However, there is no visual toast/confirmation, and custom banned phrases are wiped silently without undo.
* **Fix:** Show a subtle inline confirmation (`"Preset & custom rules reset"`) and separate `"Reset Draft"` from `"Clear Custom Banned Terms"` so examiners don't accidentally lose custom test constraints when resetting draft edits.

---

## 3. UX Enhancements (Workflow, Clarity & Trust)

### 3.1 Live Gate Tester (`/tester`) — Turn Diagnosis into Action
1. **Inline Draft Highlighting:** Currently, when `"Bengaluru"` is added as a banned phrase, it highlights in red—extend this exact inline highlighting to **matched 4-gram spans** (e.g., subtle amber underline) and **sentences exceeding the 10–22 word target** (subtle dotted underline). Auditors shouldn't have to hunt manually for why `Avg Words / Sent` is `21` or where the 14 overlapping 4-grams sit.
2. **Real-Time Channel Budget Meter:** When switching `TARGET CHANNEL` to `X (280-char cap)`, display a live character counter directly inside the `DRAFT COPY EDITOR` footer (`527 / 280 chars — 247 over limit`) rather than forcing the user to look down at the Gate 2 failure card.
3. **One-Click Copy & Export Report:** Add a `Copy Verified Draft` button (disabled unless all active gates pass, or with an explicit override warning) and `Export Gate JSON` button to bridge testing directly into publishing workflows.

### 3.2 Content Library (`/content`) — Scalable HITL Triage
1. **Bulk HITL Actions & Filter Counts:** Add status filter pills (`All (20)`, `Pending`, `Approved`, `Rejected`) alongside channel pills, plus checkboxes for bulk-approving pieces that pass all automated gates.
2. **Persistent Client State (`localStorage`):** Persist HITL approval decisions (`APPROVED` / `REJECTED`) in `localStorage` (with a `Reset Demo State` button in the sidebar footer) so refreshes don't wipe reviewer decisions during live demos.

### 3.3 Overview & Governance (`/`, `/governance`) — Executive Scannability
1. **Interactive Drill-Down from KPI Cards:** Make the 4 top KPI cards (`30 Audited Cases`, `20/20 Standard Pass Rate`, `10/10 JSON Schema Reliability`, `11.72% Mean 4-Gram Overlap`) clickable deep-links into the pre-filtered `/audit` views (e.g., clicking `10/10 JSON Schema Reliability` opens `/audit` switched directly to the `10-Run Reliability (10)` tab).
2. **Client Switcher Clarity:** The sidebar footer displays `VoltPulse Media · CLIENT_01 · 6 Clients Active`, which looks like an interactive dropdown selector. Make it a functional client switcher (or clearly style it as a read-only active workspace badge) to avoid false affordance.

---

## 4. UI Polish & Visual Hierarchy Refinements

| Area | Current Issue | Recommended UI Upgrade |
| :--- | :--- | :--- |
| **Table Density & Scannability** | Wide multi-column tables compete with the fixed left sidebar (`~240px`), causing text wrapping and right-edge clipping. | Add sticky first columns (`ID` / `PIECE_ID`), `tabular-nums` on all numeric metrics (`12.39%`, `14 / 113`, `4.68 ± 0.24`), and right-edge scroll shadow indicators. |
| **Status Badges (`PASS` / `FAIL` / `True` / `False`)** | `True` / `False` pills in `10-Run Reliability` look identical to static tags and require scanning column headers to interpret. | Replace raw booleans with semantic badges (`✓ Valid` / `✗ Drift` or `✓ Match` / `✗ Mismatch`) and pair color with icons for color-blind accessibility. |
| **Typography & Hierarchy in `/tester`** | The metric bar (`4-Gram Overlap 12.39%`, `Avg Words / Sent 21`) blends visually with the Gate cards below it. | Elevate the top summary metrics into distinct micro-KPI tiles with clear threshold indicators (`12.39% / 15.0% max` progress bar) so proximity to the failure threshold is obvious at a glance. |
| **Sidebar Active State & Footer** | Good dark-mode contrast (`#0A0A0A` / `#141414`), but `FLAGSHIP TEST CLIENT` card sits tight against the bottom edge. | Add `16px` bottom margin to the client card and include a compact `Reset Demo Data` utility button for examiner/demo sessions. |

---

## 5. Prioritized Implementation Checklist

- [ ] **Step 1 (Quick Wins — 30 mins):** Add `<ScrollToTop />` on route change; fix `.slice(0, 10)` 4-gram span truncation; add empty-state UI to `/audit` search.
- [ ] **Step 2 (Table Responsiveness — 1–2 hrs):** Apply `max-w` + `truncate` + `overflow-x-auto` with scroll indicators across `/content`, `/audit`, and `/governance`; add `whitespace-nowrap` to `WINNER` badges.
- [ ] **Step 3 (Gate Tester UX — 1–2 hrs):** Fix Gate 4 disabled-enforcement badge/copy; add live character count bar for `X (280-char cap)`; highlight overlapping 4-grams in editor.
- [ ] **Step 4 (Audit Inspector & Persistence — 2 hrs):** Add slide-over case inspector drawer to `/audit` rows and persist HITL approvals in `localStorage`.
