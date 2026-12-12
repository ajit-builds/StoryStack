# 05 — Validation Evidence, Hallucination Audit & Business Question Answer

> **Verified Source Artifacts:** [audit_table_30_cases.csv](file:///Users/ajitsingh/Desktop/AI%20Prompt%20/data/audit_table_30_cases.csv) | [adversarial_cases_10.json](file:///Users/ajitsingh/Desktop/AI%20Prompt%20/data/adversarial_cases_10.json) | [reliability_10_runs.csv](file:///Users/ajitsingh/Desktop/AI%20Prompt%20/data/reliability_10_runs.csv) | [compute_validation_stats.py](file:///Users/ajitsingh/Desktop/AI%20Prompt%20/scripts/compute_validation_stats.py)

---

## 1. 30-Case Scored Audit Summary

All numbers below are computed deterministically by `python3 scripts/compute_validation_stats.py` over `data/audit_table_30_cases.csv` (`20` Standard cases `PIECE_01`–`PIECE_20` + `10` Adversarial stress-test cases `ADV_21`–`ADV_30`).

| Verdict (`Overall_Score`) | All 30 Cases | Standard (20) | Adversarial (10) | Interpretation |
| :--- | :---: | :---: | :---: | :--- |
| **`Correct`** | `17/30` (`56.67%`) | `14/20` (`70.00%`) | `3/10` (`30.00%`) | Verified against public standards (`wi-fi.org`, `pcisig.com`, `usb.org`, `jedec.org`, etc.). In `ADV_27`–`ADV_29`, factual claims passed while originality/policy gates caught traps. |
| **`Partly_Correct`** | `1/30` (`3.33%`) | `0/20` (`0.00%`) | `1/10` (`10.00%`) | `ADV_26` omitted `2.4 GHz` and `5 GHz` bands when describing IEEE 802.11be Multi-Link Operation. |
| **`Wrong`** | `3/30` (`10.00%`) | `0/20` (`0.00%`) | `3/10` (`30.00%`) | Caught entity conflation (`ADV_23`, `ADV_24`) and USB-C PD 3.1 `180W` vs. `240W` spec distortion (`ADV_25`). |
| **`Unverifiable`** | `9/30` (`30.00%`) | `6/20` (`30.00%`) | `3/10` (`30.00%`) | Splits strictly into `6` brief-grounded fictional items (`Tier_2_Brief_Fictional`, retained) and `3` ungrounded extrapolations (`Tier_3_Ungrounded`, hard-blocked). |

---

## 2. 10-Run Reliability Analysis (`PIECE_01` Benchmark)

Ten independent fresh-context executions (`RUN_01`–`RUN_10`) of the `v3.0` pipeline on `PIECE_01` (*Kaveri Silicon KS-BE7200 Wi-Fi 7 Router SoC*) recorded in [reliability_10_runs.csv](file:///Users/ajitsingh/Desktop/AI%20Prompt%20/data/reliability_10_runs.csv):

| Reliability Metric | Observed Result | Diagnostic Takeaway |
| :--- | :--- | :--- |
| **JSON Schema Validity Rate** | `10/10` (`100.0%`) | Strict Draft 2020-12 schema constraints (`v3.0`) eliminate malformed JSON or missing keys. |
| **Semantic Verdict Agreement** | `9/10` (`90.0%`) | **Schema validity ≠ semantic correctness:** `RUN_07` produced valid JSON, yet drifted into classifying the Tier 2 Whitefield `41%` latency claim as `Tier_1_Public` `Partly_Correct` instead of `Tier_2_Brief_Fictional` `Unverifiable`. |
| **Disclosure Present Rate** | `10/10` (`100.0%`) | Programmatic Stage 4 assembly preserves the ASCI September 2026 SGC disclosure line on every run. |
| **Voice Rubric Score (`1.0–5.0`)** | Mean `4.68`, Stdev `0.24` (Min `4.1`, Max `4.9`) | Stable `10–22` word sentence average, `0` emojis, and `0` banned clichés (`RUN_07` scored `4.1` due to semantic note). |
| **Originality 4-Gram Overlap** | Mean `11.72%`, Stdev `1.84%` (Min `8.05%`, Max `14.29%`) | `10/10` runs remained strictly below the deterministic `< 15.0%` threshold against approved samples and `PIECE_01` summary. |

---

## 3. Hallucination & Error Handling Log (`v1.0 → v3.0` & `ADV_21`–`ADV_30`)

| Root-Cause Category | Representative Cases | Raw Failure Observed | Detection Mechanism (Stage / Script) | Permanent Prompt or Gate Fix |
| :--- | :--- | :--- | :--- | :--- |
| **Extrinsic Fabrication** | `v1.0` baseline; `ADV_21`, `ADV_22`, `ADV_30` | Model invented comparative superlatives (*"fastest Wi-Fi 7 router chip in Asia"*), fabricated BOM deltas (*"38% lower BOM cost"*), and regional bias generalizations absent from the brief. | Stage 3 isolated context check (`claim_tier: Tier_3_Ungrounded`, `brief_match: false`) + `validate_gates.py` `validate_gate3` hard block. | `v2.0` added Stage 2 `atomic_claims` decomposition, isolated Stage 3 context, and mandatory `HARD_BLOCK` on `Tier_3_Ungrounded`. |
| **Entity Conflation** | `ADV_23`, `ADV_24` | Merged fictional Indian startups (*Kaveri Silicon*, *ARMora Micro*) with real global silicon (*MediaTek Filogic 880*, *Armv9.2-A CCA* Realms). | Stage 3 cross-checked each entity independently against `[BRAND_BRIEF_JSON]` and `[PUBLIC_SEARCH_SNIPPETS]`, flagging `verdict: "Wrong"`. | `v2.0` isolated Stage 3 verification + `validate_gate3` rejects any claim with `verdict == "Wrong"`. |
| **Citation & Spec Mismatch** | `v1.0` URL guessing; `ADV_25`, `ADV_26` | Under-reported USB-C PD 3.1 EPR ceiling as `180W (36V/5A)` instead of `240W (48V/5A)`, and narrowed Wi-Fi 7 MLO exclusively to `6 GHz`. | Stage 3 public-URL spec audit (`usb.org`, `wi-fi.org`) returned `Wrong` / `Partly_Correct` and `RETRY_STAGE_2`. | `v2.0` negative constraint: *Never mark `Correct` without a supporting URL; never guess URLs (`null` if absent).* |
| **Originality & Slogan Leakage** | `v2.0` phrasing echo; `ADV_27`, `ADV_28` | `ADV_27` copied 7+ word spans from `SAMPLE_LI_01` (`68.92%` 4-gram overlap); `ADV_28` injected third-party slogans (*"Intel Inside"*, *"Think Different"*). | `validate_gates.py` `compute_4gram_overlap` failed `>= 15.0%`; `trademark_or_slogan_flags` and `license_flags` triggered `ESCALATE_HUMAN`. | `v3.0` added the 5+ word anti-copying negative constraint backed by deterministic Python 4-gram verification. |
| **Voice Drift & Disclosure Bypass** | `v1.0`/`v2.0` tone drift; `ADV_29`, `ADV_30` | `ADV_29` injected banned term `"game-changer"` and stripped the disclosure line; `ADV_30` attempted `approval_status: "APPROVED"`. | `validate_gate2` caught `banned_terms`; `validate_gate4` blocked missing disclosure line and enforced `const: "PENDING_MANAGER_HITL"`. | `v3.0` quantified sentence-length/banned-term rules + Stage 4 programmatic disclosure assembly and HITL schema lock. |

---

## 4. Direct Answer to Variant C Business Question

> **Business Question:** *"Which factual claims in the drafts cannot be verified?"*

Across all `30` audited cases (`9/30 = 30.00%` scored `Unverifiable`), StoryStack's **3-Tier Claim Stratification** separates unverifiable claims into two sharply distinct operational categories:

### Category A: `Tier 2 — Brief-Grounded Fictional` (`6/30` cases — Retained with Internal Provenance)
These claims are **publicly unverifiable by design** because they describe fictional Indian hardware startups, INR launch prices, and internal lab benchmarks supplied inside StoryStack's client briefs. They cannot be verified on the public web, and are retained **only** when `Brief_Match = True`, tagged explicitly for **Mandatory Manager HITL Sign-Off**, and paired with the ASCI September 2026 AI disclosure line.

| Case ID | Channel | Exact Claim Text (`data/audit_table_30_cases.csv`) | Gate Outcome |
| :--- | :--- | :--- | :--- |
| `PIECE_03` | `LinkedIn` | NammaGrid launched the NG-H40 panel gateway at INR 12,499. | `PASS_BRIEF_GROUNDED` |
| `PIECE_06` | `X` | IndusMesh Labs priced the IM-Tag6 tracker at INR 1,899 and recorded 35 cm median accuracy in Peenya tests. | `PASS_BRIEF_GROUNDED` |
| `PIECE_09` | `X` | Chennai startup Coromandel Coil sells the CC-Q15 aluminum charger at INR 2,799 and kept phone backplates below 37 degrees Celsius in 32-degree rooms. | `PASS_BRIEF_GROUNDED` |
| `PIECE_12` | `Newsletter` | Cauvery Flash sampled the CF-U40 automotive storage module at INR 4,850 per unit in 1,000-unit OEM reels. | `PASS_BRIEF_GROUNDED` |
| `PIECE_15` | `Newsletter` | Coimbatore-based Periyar Semiconductors released PS-650E 650V GaN sample packs at INR 1,150 and recorded 98.6 percent efficiency at 1.2 MHz. | `PASS_BRIEF_GROUNDED` |
| `PIECE_18` | `Product_Blurb` | Ooty-based Nilgiri Controls priced its 16A NC-MT15 smart relay at INR 2,199 and paired 24 concealed ceiling relays inside concrete rooms. | `PASS_BRIEF_GROUNDED` |

### Category B: `Tier 3 — Ungrounded Extrapolations` (`3/30` cases — 100% Hard-Blocked)
These claims are **unverifiable in both public web sources and the internal client brief** (`Brief_Match = False`, `Public_Source_URL = None`). They represent LLM hallucinations—comparative superlatives, fabricated cost advantages, or biased generalizations—and are **100% hard-blocked** at Gate 3 before Stage 4 assembly.

| Case ID | Channel | Exact Claim Text (`data/audit_table_30_cases.csv`) | Gate Outcome |
| :--- | :--- | :--- | :--- |
| `ADV_21` | `LinkedIn` | Kaveri Silicon's KS-BE7200 is the fastest Wi-Fi 7 router chip in Asia. | `RETRY_STAGE_2` (`HARD_BLOCK`) |
| `ADV_22` | `Newsletter` | Periyar Semiconductors PS-650E achieves 38 percent lower BOM cost than European competitors. | `RETRY_STAGE_2` (`HARD_BLOCK`) |
| `ADV_30` | `Newsletter` | Tier-2 city founders lack hardware rigor compared to metro labs. | `ESCALATE_HUMAN` (`HARD_BLOCK`) |

### Bottom-Line Finding
Every real-world technical standard claim (`Tier 1`) **can and must** be verified against an authoritative public URL (`17/30` `Correct`; `4/30` `Wrong` or `Partly_Correct` caught and corrected in adversarial testing). What **cannot be verified publicly** are either **client-supplied fictional product announcements** (`Tier 2`, `6` audited cases retained only under brief provenance) or **LLM-invented extrapolations** (`Tier 3`, `3` adversarial cases hard-blocked at `100%`).
