# 09 — Viva Defense & 5-Minute Live Demo Runbook (`StoryStack`, Variant C)

> **Executive Report:** [StoryStack_VariantC_Executive_Report.pdf](file:///Users/ajitsingh/Desktop/AI%20Prompt%20/docs/StoryStack_VariantC_Executive_Report.pdf) | **Live Demo Script:** [live_demo.py](file:///Users/ajitsingh/Desktop/AI%20Prompt%20/scripts/live_demo.py)

---

## 1. 5-Minute Live Demo Runbook

Run these exact terminal commands in order from the workspace root (`/Users/ajitsingh/Desktop/AI Prompt `):

### Minute 0:00–1:00 — Verify Deterministic Gates (`12` Pass/Fail Self-Tests)
```bash
python3 scripts/validate_gates.py --self-test
```
- **What to highlight:** Pure-Python Draft 2020-12 schema checks (`additionalProperties: false`), `banned_terms`, emoji zero-tolerance, `>= 15%` 4-gram overlap rejection (`31.65%`), `Tier_3_Ungrounded` hard block, and `PENDING_MANAGER_HITL` lock.

### Minute 1:00–2:00 — Verify 20-Piece Production Batch & Content Calendar
```bash
python3 scripts/run_batch_validation.py
```
- **What to highlight:** `20/20 pieces PASSED` across `LinkedIn`, `X`, `Newsletter`, and `Product_Blurb`; `20` Tier-1 public claims verified, `28` Tier-2 brief claims retained, `0` Tier-3 claims, and max 4-gram overlap `13.68%` (`< 15.0%`), synced directly against `data/content_calendar.csv`.

### Minute 2:00–3:00 — Show 30-Case Audit & 10-Run Reliability Stats
```bash
python3 scripts/compute_validation_stats.py
```
- **What to highlight:** Exact answer to *"Which factual claims in the drafts cannot be verified?"* (`6` Tier-2 brief-fictional + `3` Tier-3 hard-blocked), plus `10/10` JSON validity vs. `9/10` semantic agreement (`RUN_07` drift proving why HITL matters).

### Minute 3:00–4:30 — Live Adversarial Trap & Custom Examiner Constraint
```bash
python3 scripts/live_demo.py --mode standard
python3 scripts/live_demo.py --mode adversarial
python3 scripts/live_demo.py --mode custom-constraint --ban "best in Bengaluru"
```
- **What to highlight:** Show `PIECE_01` passing end-to-end (`12.39%` 4-gram overlap), then immediately block `"fastest chip in Bengaluru"` + `"game-changer"`, and finally enforce any phrase the examiner requests live.

### Minute 4:30–5:00 — Present the 3-Page Executive PDF Report
```bash
open docs/StoryStack_VariantC_Executive_Report.pdf
```
- **What to highlight:** Strictly 3 A4 pages with architecture, verified metrics, Hybrid Split-Stack verdict, ASCI Sept 29, 2026 SGC alignment, Conditional Go conditions, and bordered AI-Use Disclosure Box.

---

## 2. Top 8 Viva Questions & Crisp Technical Answers

1. **How do you resolve the Fictional-vs.-Public grounding paradox (*"Verify every factual claim against a public source"* when client news is fictional)?**
   - Via **3-Tier Claim Stratification**. `Tier 1 (Real-World Anchor)` claims (e.g., IEEE 802.11be `320 MHz`, USB-C PD 3.1 `240W`) are verified against live public URLs (`17/30` `Correct`, `4/30` `Wrong`/`Partly_Correct` caught in adversarial tests). `Tier 2 (Brief-Grounded Fictional)` claims (fictional startups, INR prices, lab runs) are tagged `Unverifiable (Public)` + `brief_match=true` (`6/20` audited standard cases) so editors know their provenance. `Tier 3 (Ungrounded Extrapolations)` absent from both brief and web are **100% hard-blocked** (`ADV_21`, `ADV_22`, `ADV_30`).

2. **Why choose a Hybrid Split-Stack instead of running everything through Perplexity?**
   - Our 6-case benchmark (`data/tool_comparison_evidence.csv`) showed Perplexity excels at live public-URL retrieval (`PIECE_11`, `ADV_25`) but averages `7.62s` vs. `4.15s`, adds search-context API fees, risks publisher copyright litigation, and conflates fictional Bengaluru startups with real companies (`PIECE_03`, `ADV_23`). Running General Chat for closed-context Stages 1, 2, and 4 while isolating Perplexity/Sonar strictly to Stage 3 Tier-1 verification eliminates both defects.

3. **Why use a Python 4-gram overlap script instead of asking the LLM if its draft is original?**
   - LLMs reliably under-report self-copying because token generation optimizes for high-probability phrasing from the context window. Deterministic Python 4-gram containment/Jaccard checks (`validate_gates.py`) caught `ADV_27` (`68.92%` overlap) and flagged `PIECE_12` (`17.20%`) and `PIECE_17` (`16.05%`) during development until rewrites lowered all 20 pieces to `<= 13.68%` (`< 15.0%`).

4. **Why did you separate `JSON Schema Validity` (`10/10`) from `Semantic Verdict Agreement` (`9/10`) in the 10-run test?**
   - Structural validity guarantees parseable JSON keys and enums (`Stage1Output`–`Stage4Output`), **not** factual truth. In `RUN_07` on `PIECE_01`, the payload passed Draft 2020-12 schema validation 100%, yet Stage 3 drifted into classifying the Tier 2 Whitefield `41%` latency claim as `Tier_1_Public` `Partly_Correct`. Separating the two metrics exposes silent semantic drift and justifies mandatory HITL review.

5. **How does your solution align with ASCI's September 29, 2026 SGC Guidelines if text ads are exempt?**
   - ASCI's guidelines (released Sept 29, 2026; effective +3 months) ban fabricated testimonials/exaggerated results even with disclosure and exempt routine text-based advertising copy from mandatory SGC labelling. StoryStack **exceeds the regulatory floor** by enforcing voluntary contractual AI disclosure on `100%` of outputs via programmatic Stage 4 assembly (`20/20` pieces, `10/10` runs) so clients maintain full audit transparency.

6. **How do you justify combining HOTL and HITL rather than full automation or full manual review?**
   - Fully manual pipelines cost `48.0 min/piece` (`96.0 hrs/month` across 6 clients); full automation risks publishing `10%` semantic drift (`RUN_07`) or unverified Tier 2 fiction. A **Tiered Oversight Model** uses **HOTL** for automated Stages 1–3 (`retry <= 2` caps + Checkpoint 1 Brief Review + Checkpoint 2 Editor Escalation) and mandatory **HITL** at Stage 4 (`approval_status` locked to `PENDING_MANAGER_HITL` in `contracts.json`).

7. **How did you enforce single-variable discipline across `v1.0 → v2.0 → v3.0`?**
   - Each iteration modified **strictly one controlled variable** (`data/productivity_iterations.csv`): `v1.0 → v2.0` changed *only* Stage 2/3 claim handling (`atomic_claims` + isolated Stage 3 + 3-tier abstention), jumping semantic agreement from `50%` to `90%` and Tier-3 blocking from `0%` to `100%`. `v2.0 → v3.0` changed *only* Stage 1/2 style & originality rules (numeric bounds, `banned_terms`, JSON shots, 5-word rule), lifting voice rubric from `3.30` to `4.68/5.0` and cutting 4-gram overlap from `19.80%` to `11.72%`.

8. **Why include human review time (`13.0 min/piece`) inside your AI productivity benchmark?**
   - Reporting only LLM inference time (`~2.5 min`) creates misleading "95% faster" claims that vanish in real agencies when editors spend 30 minutes fact-checking. Including `3.0 min` amortized HOTL exception review plus `10.0 min` mandatory Managing Editor HITL sign-off (`15.5 min/piece` total vs. `48.0 min` manual) proves a realistic, audit-defensible **`67.7%` cycle-time reduction** (`65.0 hours/month` saved across 120 pieces).
