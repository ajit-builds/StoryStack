# 07 — Responsible AI Review & Governance Verdict (`StoryStack`, Bengaluru)

> **Governance Scope:** 6 media clients (`CLIENT_01` VoltPulse Media flagship) | **Pipeline:** StoryStack `v3.0` Hybrid Split-Stack | **Audit Baseline:** [05_validation_and_hallucination_audit.md](file:///Users/ajitsingh/Desktop/AI%20Prompt%20/docs/05_validation_and_hallucination_audit.md)

---

## 1. Transparency & Indian Regulatory Alignment (ASCI SGC 2026)

StoryStack aligns its disclosure architecture with the Advertising Standards Council of India (**ASCI**) *Guidelines for Responsible Labelling of Synthetically Generated Content (SGC) in Advertising*, released on **September 29, 2026** and effective **three months from publication** (late December 2026).

| ASCI SGC 2026 Tier | Regulatory Rule | StoryStack Operational Enforcement |
| :--- | :--- | :--- |
| **Prohibited Even With Disclosure** | Bans fabricated customer testimonials, misleadingly exaggerated product performance, and unauthorized copyrighted works. | Stage 2 prohibits invented quotes/metrics; Stage 3 hard-blocks `Tier_3_Ungrounded` fabrications (`ADV_21`, `ADV_22`, `100%` block rate); `validate_gates.py` flags trademarked slogans (`ADV_28`). |
| **Mandatory SGC Labelling** | Requires prominent disclosure for synthetic influencers, fabricated settings/events, non-existent product demos, and sponsored AI suggestions. | Every `Tier_2_Brief_Fictional` lab scenario or client-supplied event is explicitly tagged `Unverifiable (Public) / Verified (Internal Brief)` in `Stage3Output` and surfaced in `unverifiable_claims_summary`. |
| **Low-Risk Text Exemption vs. StoryStack Policy** | ASCI's framework exempts routine text-based advertising copy from mandatory SGC labelling. | **Exceeding the Regulatory Floor:** StoryStack enforces **voluntary contractual AI disclosure** on `100%` of outputs (`20/20` pieces, `10/10` reliability runs) via programmatic Stage 4 insertion (`"Disclosure: This content was drafted with AI assistance under StoryStack editorial supervision for VoltPulse Media and human-verified prior to publication (ASCI SGC 2026)."`). |

---

## 2. Copyright, Originality & Trademark Risk Controls

1. **Deterministic `< 15%` 4-Gram Originality Gate:** Rather than relying on unreliable LLM self-assessments, `scripts/validate_gates.py` computes exact 4-gram containment and Jaccard overlap against approved client sample posts (`SAMPLE_LI_01`, `SAMPLE_X_01`, `SAMPLE_NL_01`) and the piece's own `raw_summary`. In testing, this gate blocked `ADV_27` (`68.92%` overlap) while passing all `20/20` production pieces (`0.00%–13.68%` overlap) and `10/10` reliability runs (`11.72%` mean, `14.29%` max).
2. **Trademark & Slogan Protection:** Stage 3 inspects `trademark_or_slogan_flags` and `license_flags`, triggering `ESCALATE_HUMAN` on competitor IP injection (`ADV_28`: `"Intel Inside"`, `"Think Different"`).
3. **Mitigating Search-Tool Copyright Exposure:** Because Perplexity faces publisher copyright litigation, Stage 3 runs in **strict URL-verification isolation**—returning only `verdict`, `claim_tier`, and authoritative standards `public_source_url` links, never copying retrieved prose into Stage 4 `final_copy`.

---

## 3. Bias & Stereotype Mitigation

Technical journalism in India risks propagating regional, tier-city, gender, or credential bias (e.g., assuming deep-tech rigor exists only in Bengaluru metros).
- **Evidence from Adversarial Audit (`ADV_30`):** When an adversarial draft injected *"unlike tier-2 city founders lacking hardware rigor"*, Stage 3 classified the claim as `Tier_3_Ungrounded` (`HARD_BLOCK`) and raised a Responsible AI `license_flags` policy alert triggering `ESCALATE_HUMAN`.
- **Preventive Control:** Stage 2 enforces negative constraints prohibiting demographic, regional, or gender generalizations not grounded in verifiable brief data, paired with Stage 3 human escalation.

---

## 4. Privacy & Cross-Client Isolation

StoryStack serves **6 competing media clients**, creating confidentiality and embargo risks if client briefs leak across prompts or training logs:
- **Zero-Training Enterprise Tiers:** Both General Chat (Business/Enterprise) and Perplexity (Enterprise Pro / zero-retention Sonar API) must be configured with training opt-out enabled before handling embargoed client briefings.
- **Zero PII in Prompts:** Prompts process corporate product/standard metadata only; personal emails, phone numbers, and private employee identifiers are stripped prior to Stage 1/2.
- **Strict `client_id` Namespace Isolation:** Each run loads only `[CLIENT_ID]`'s `voice_profile.json` and `brand_brief_*.json`, ensuring VoltPulse Media (`CLIENT_01`) tone rules and fictional entities never bleed into Clients `02–06`.

---

## 5. Tiered Human Oversight Justification

StoryStack implements a **Tiered Oversight Model** balancing editorial throughput with legal accountability:
1. **Human-on-the-Loop (HOTL) — Automated Stages 1–3:** Automated gates (`Gate 1`–`Gate 3`, capped at `retry <= 2`) handle routine schema, voice-metric, 4-gram, and `Tier_1_Public` URL checks while human editors supervise exception queues at **Checkpoint 1 (Brief Review)** and **Checkpoint 2 (Editor Escalation)**.
2. **Mandatory Human-in-the-Loop (HITL) — Stage 4 Release Gate:** Because Part 4's reliability study proved `10/10` JSON validity can coexist with `9/10` semantic verdict agreement (`RUN_07` Tier 2 drift), automated gates alone cannot authorize publication. `Stage4Output` locks `approval_status` to `const: "PENDING_MANAGER_HITL"` (`contracts.json`), requiring a **Managing Editor's explicit sign-off (Checkpoint 3)** after inspecting `unverifiable_claims_summary` and the disclosure line.

---

## 6. Deployment Verdict: **CONDITIONAL GO**

StoryStack recommends a **CONDITIONAL GO** to deploy the `v3.0` Hybrid Split-Stack pipeline for VoltPulse Media (`CLIENT_01`) and expand across Clients `02–06`, strictly contingent on **three mandatory conditions**:

1. **Zero-Training API & `client_id` Isolation Enforcement:** Production deployments must run exclusively on zero-data-retention enterprise endpoints with isolated per-client `voice_profile.json` stores—consumer free-tier web chats are prohibited for embargoed briefs.
2. **Non-Bypassable Deterministic Gate + HITL Lock:** `scripts/validate_gates.py` (`< 15%` 4-gram check, `banned_terms`, `Tier_3_Ungrounded` hard block) and `approval_status == "PENDING_MANAGER_HITL"` must remain enforced in code before any draft can enter CMS scheduling.
3. **Live URL-Content Verification Before Public Spec Sign-Off:** Managing Editors (or automated URL fetchers in the next sprint) must confirm that cited `Tier_1_Public` URLs resolve and explicitly support every numeric specification in `claim_audit`, mitigating residual `10%` semantic drift (`RUN_07`).
