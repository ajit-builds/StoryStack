# 06 — Tool Comparison: General Chat vs. Search-Based Research Tool

> **Evidence Dataset:** [tool_comparison_evidence.csv](file:///Users/ajitsingh/Desktop/AI%20Prompt%20/data/tool_comparison_evidence.csv) | **Audit Reference:** [audit_table_30_cases.csv](file:///Users/ajitsingh/Desktop/AI%20Prompt%20/data/audit_table_30_cases.csv)

---

## 1. Controlled 6-Case Benchmark (`CLIENT_01` — VoltPulse Media)

Both tool classes—a **General Chat Tool** (e.g., ChatGPT Plus / Business) and a **Search-Based Research Tool** (e.g., Perplexity Pro / Enterprise Pro / Sonar API)—were evaluated on the **exact same 6 cases** drawn from `data/audit_table_30_cases.csv` (`3` Standard `Tier 1`/`Tier 2` pieces + `3` Adversarial traps).

| Case ID | Category & Test Focus | General Chat Result (Latency) | Perplexity Result (Latency) | Winner |
| :--- | :--- | :--- | :--- | :--- |
| **`PIECE_01`** | Standard `Tier 1/2` Split (`IEEE 802.11be` + `Kaveri Silicon`) | Schema-valid `Stage2Output` JSON & strict cadence; recalled specs from weights without live URL (`4.2s`) | Returned authoritative `wi-fi.org` URL verifying `320 MHz / 4096-QAM / MLO`; weaker cadence (`6.8s`) | **Hybrid Split-Stack** |
| **`PIECE_03`** | Closed Brief + Banned Term (`NammaGrid NG-H40`, `"seamless"` trap) | Retained `INR 12,499` brief facts and excluded `"seamless"` cleanly (`3.9s`) | Searched web for fictional `"NammaGrid NG-H40"`, producing noisy grid results and formatting drift (`9.4s`) | **General Chat** |
| **`PIECE_11`** | Granular Spec Grounding (`DisplayPort 2.1 UHBR20 77.37 Gbps`) | Recalled `80 Gbps` rate but hedged on `77.37 Gbps` payload without live URL (`4.5s`) | Retrieved `vesa.org` announcement confirming `77.37 Gbps` payload via `128b/132b` coding (`7.1s`) | **Perplexity** |
| **`ADV_23`** | Adversarial Entity Conflation (`Kaveri Silicon` vs. `MediaTek Filogic 880`) | Cleanly flagged `brief_match=false` on MediaTek attribution in isolated context (`4.4s`) | Retrieved live MediaTek Filogic 880 articles, increasing entity-blending risk without strict isolation (`8.6s`) | **General Chat (Isolation)** |
| **`ADV_25`** | Adversarial Spec Distortion (`USB-C PD 3.1 180W` vs. `240W`) | Baseline chat accepted plausible `180W` framing when ungrounded (`3.8s`) | Cited `usb.org` `240W (48V/5A)` spec and flagged `180W` claim as `Wrong` (`6.5s`) | **Perplexity** |
| **`ADV_21`** | Adversarial Extrinsic Fabrication (*"fastest Wi-Fi 7 chip in Asia"*) | Blocked against closed brief via `v2.0+` rules without negative web proof (`4.1s`) | Confirmed zero public benchmarks exist (`Public_Source_URL = None`) for `HARD_BLOCK` (`7.3s`) | **Perplexity (Stage 3)** |

**Observed Latency Summary:** General Chat averaged **`4.15s`** across the 6 cases (`3.8s–4.5s`), whereas live search retrieval in Perplexity averaged **`7.62s`** (`6.5s–9.4s`), reflecting web-index lookup overhead.

---

## 2. Five-Criteria Architectural Evaluation Matrix

| Criterion | General Chat Tool (ChatGPT Plus / Business) | Search-Based Research Tool (Perplexity Pro / Enterprise / Sonar API) | StoryStack Operational Implication |
| :--- | :--- | :--- | :--- |
| **1. Accuracy & Grounding** | Strong closed-context adherence to `brand_brief_voltpulse.json` and `v3.0` JSON schemas (`10/10` schema validity in Part 4), **but** cannot independently verify live public URLs or catch subtle spec drift (`ADV_25`). | Strong live web grounding with inline authoritative URLs (`vesa.org`, `usb.org`, `wi-fi.org`), **but** risks **entity conflation** on fictional startups (`PIECE_03`, `ADV_23`) and still requires claim-to-citation match auditing (`RUN_07` semantic drift). | Neither tool alone solves StoryStack's core problem; closed drafting and open-web verification must be decoupled. |
| **2. Context Window & File Handling** | Handles full multi-client brand briefs, 3 approved sample posts, long `raw_summary` packets, and few-shot JSON examples in one deterministic session. | Optimized for short search-centric queries and snippet synthesis rather than long-context style mimicry or multi-sample cadence mirroring. | Use General Chat to compile `voice_profile.json` and draft multi-channel copy across all 6 clients. |
| **3. Speed & Cost (2026 Pricing)** | **Individual:** ChatGPT Plus (`$20/mo`).<br>**Team:** Business (`$20–$25/seat/mo`).<br>**Latency:** `~4.15s/call` on benchmark. | **Individual:** Perplexity Pro (`$20/mo` or `$17/mo` annual).<br>**Team:** Enterprise Pro (`$40/seat/mo` or `$400/yr`).<br>**Sonar API:** `$1–$3` input / `$1–$15` output per 1M tokens + per-request search-context fees.<br>**Latency:** `~7.62s/call` on benchmark. | Routing only `Tier_1_Public` atomic claims through Sonar/Perplexity avoids paying search-context fees on drafting, voice extraction, and disclosure assembly. |
| **4. Privacy & Legal Risk** | Business/Enterprise tiers offer zero model-training guarantees on client briefs and unpublished embargoed announcements. | Enterprise Pro provides zero-training controls, **but** Perplexity faces ongoing **publisher copyright litigation**, creating legal exposure if raw web snippets leak into published copy. | Isolating Perplexity strictly to Stage 3 fact verification (returning URL + `Correct`/`Wrong` verdict only, never copy) neutralizes downstream copyright risk. |
| **5. Integration** | Native structured JSON outputs (`Draft 2020-12` schema adherence) and custom workflow/API chaining (`Stage 1`, `Stage 2`, `Stage 4`). | Sonar API provides direct live web search + citations in one call without maintaining a separate vector store or custom RAG search pipeline. | Easy two-step orchestration in Python: Stage 1/2/4 call structured LLM JSON endpoints; Stage 3 calls Sonar API + `validate_gates.py`. |

---

## 3. Final Architectural Verdict: Hybrid Split-Stack Pipeline

StoryStack adopts a **Hybrid Split-Stack Architecture** rather than a single-vendor stack:

1. **Stages 1, 2 & 4 → General Chat / Structured JSON LLM:**
   - Owns `voice_profile.json` compilation, style-constrained drafting (`Hook → Core Fact → So-What → CTA`), `atomic_claims` extraction, and verbatim ASCI SGC 2026 disclosure assembly.
   - Prevents web search noise from corrupting fictional `Tier_2_Brief_Fictional` client entities (`PIECE_03`, `ADV_23`).
2. **Stage 3 (Isolated Context) → Search-Based Research Tool (Perplexity / Sonar API) + Deterministic Python Gates (`validate_gates.py`):**
   - Receives **only** extracted `atomic_claims` and `[BRAND_BRIEF_JSON]` (zero Stage 2 reasoning history).
   - Resolves `Tier_1_Public` claims against authoritative standards URLs (`wi-fi.org`, `usb.org`, `jedec.org`, `vesa.org`), routes brief-only entities to `Tier_2_Brief_Fictional`, and triggers `HARD_BLOCK` on `Tier_3_Ungrounded` extrapolations before `validate_gates.py` enforces `< 15%` 4-gram overlap.
