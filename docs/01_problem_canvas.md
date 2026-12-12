# 01 — Problem Canvas: StoryStack Brand Content Generator (Variant C)

## 1. Immutable Case Parameters

| Parameter | Specification |
| :--- | :--- |
| **Agency & Location** | StoryStack — Bengaluru, Karnataka, India |
| **Operational Scale** | 6 active B2B/tech media clients (Flagship Test Client: **VoltPulse Media** / `CLIENT_01`) |
| **Core Business Question** | *"Which factual claims in the drafts cannot be verified?"* |
| **Input Data Paradigm** | Fictional tech news summaries anchored to real-world public tech standards (e.g., PCI-SIG, IEEE, USB-IF, JEDEC) |
| **Tools Benchmarked** | General chat LLM (e.g., ChatGPT) vs. Search-grounded research tool (e.g., Perplexity) |
| **Special Verification Rule** | Verify every factual claim against a public source; stratify brief-grounded fictional facts vs. ungrounded extrapolations |
| **Regulatory Baseline** | ASCI September 2026 Guidelines for Responsible Labelling of Synthetically Generated Content (SGC) in India + mandatory HITL sign-off |

---

## 2. Problem Canvas

| Dimension | Definition & Scope |
| :--- | :--- |
| **User** | StoryStack managing editors, client account leads, and technical copywriters in Bengaluru managing multi-channel editorial pipelines (LinkedIn, X/Twitter, Newsletters) across 6 distinct media clients. |
| **Input** | 1. Client brand brief (`client_id`, audience, quantified voice rules, banned clichés, disclosure policy).<br>2. Three approved channel-specific sample posts (`linkedin`, `x_twitter`, `newsletter`).<br>3. Fictional tech news summaries containing client-specific announcements anchored to real-world public engineering standards. |
| **Output** | 1. Publication-ready multi-channel drafts strictly conforming to the client's `voice_profile.json` and 4-part cadence (`Hook → Core Fact → So-What → CTA`).<br>2. Structured `atomic_claims` ledger classifying every claim into `Tier 1`, `Tier 2`, or `Tier 3` with verification status and public source URLs.<br>3. Deterministic originality report (4-gram overlap `< 15%` + slogan/copyright clearance) and mandatory standardized ASCI-aligned AI disclosure line. |
| **Pain Point** | 1. **Verification Bottleneck:** Editors spend disproportionate time checking which technical claims are real-world standards, which are fictional client brief details, and which were hallucinated by the LLM.<br>2. **Chat-Tool Unreliability:** Standard chat tools fabricate plausible-sounding specification numbers, citations, and URLs while blending tone across clients.<br>3. **Compliance & Originality Blind Spots:** LLM self-checks fail to catch subtle n-gram copying from reference posts or missing SGC disclosure labels. |
| **Success Measure (Quantified)** | 1. **Zero Ungrounded Claims:** `0` Tier 3 claims permitted in approved output (`100%` hard block rate).<br>2. **Public Source Grounding:** `100%` of Tier 1 claims linked to a verified public URL and rated `Correct`, `Partly correct`, or `Wrong` prior to edit.<br>3. **Deterministic Originality:** `< 15%` 4-gram overlap against approved sample posts and input summaries (`0` memorized slogans).<br>4. **Voice & Format Adherence:** `100%` compliance with quantified constraints (10–22 word sentence average, Flesch-Kincaid Grade 10–12, `0` emojis on LinkedIn/newsletters, `0` banned clichés).<br>5. **Bounded Automation & Compliance:** `<= 2` automated retries per validation gate before escalation; `100%` inclusion of the standardized AI disclosure line and Manager HITL sign-off. |
| **Risk** | Five primary failure modes (detailed in Section 3 below): **Entity Conflation**, **Citation Hallucination**, **Copyright Leakage**, **Cross-Client Style Leakage**, and **Disclosure Bypass**. |

---

## 3. Core Risk Register & Engineering Controls

| Risk ID | Risk Category | Failure Mechanism in StoryStack Context | Engineering & Editorial Mitigation |
| :--- | :--- | :--- | :--- |
| **R-01** | **Entity Conflation** | The model merges attributes across distinct companies, chips, or standards (e.g., attributing USB-IF PD 3.1 EPR voltage limits to a proprietary charger brand, or mixing up IEEE 802.11be and Wi-Fi 6E channel widths). | Stage 2 decomposes every draft into **atomic claims** (`subject`, `predicate`, `object`, `tier`); Stage 3 verifies each claim in isolation against the brief and public URLs so conflated entities are flagged `Wrong` or `Partly correct`. |
| **R-02** | **Citation Hallucination** | General chat LLMs invent authoritative-looking RFCs, JEDEC clause numbers, benchmark percentages, or dead URLs to satisfy technical-authority tone prompts. | Apply **3-Tier Claim Stratification** and compare general chat output against search-grounded verification. Any claim absent from both the client brief and live public sources (`Tier 3`) triggers an immediate **Hard Block**. |
| **R-03** | **Copyright Leakage** | Drafts reproduce distinctive phrasing, slogans, or verbatim multi-word spans from the 3 sample posts, input news summaries, or third-party vendor taglines. | Reject LLM-only originality self-checks. Enforce a deterministic Python **4-gram overlap script** (`< 15%` threshold against sample posts and input summaries) paired with a slogan/trademark blacklist check. |
| **R-04** | **Cross-Client Style Leakage** | Shared prompt templates or conversation memory cause VoltPulse Media (`CLIENT_01`) copy to adopt another StoryStack client's tone, emoji habits, or banned buzzwords. | Enforce strict `client_id` namespace isolation. Stage 1 compiles an explicit `voice_profile.json` per client, and Stage 2 validates sentence-length, reading level, emoji count, and banned clichés deterministically before Stage 3. |
| **R-05** | **Disclosure Bypass** | Editors or automated publishing connectors strip AI-assistance metadata, violating transparency commitments and **ASCI's September 2026 SGC Guidelines** in India. | Stage 4 appends the standardized StoryStack AI disclosure line programmatically outside the generative prompt body, followed by a mandatory **Manager HITL Sign-Off** gate before any asset enters the content calendar. |

---

## 4. 3-Tier Claim Stratification Framework

Every factual claim extracted in Stage 2 must be routed into exactly one tier to answer the core business question (*"Which factual claims in the drafts cannot be verified?"*):

| Claim Tier | Definition | Verification Verdict | Pipeline Action |
| :--- | :--- | :--- | :--- |
| **Tier 1: Real-World Anchor** | Technical standard, public specification, regulatory rule, or verifiable industry fact. | Verified against a live public URL → `Correct`, `Partly correct`, or `Wrong`. | `Correct` passes; `Partly correct` or `Wrong` loops back (`retry <= 2`) or escalates to Editor. |
| **Tier 2: Brief-Grounded Fictional** | Fictional product, startup, quote, or scenario explicitly stated in the client's input brief/summary. | `Unverifiable (Public)` + `Verified (Internal Brief)`. | Permitted with explicit `Tier 2` provenance tag so editors do not mistake internal fiction for public fact. |
| **Tier 3: Ungrounded Extrapolation** | Any claim, metric, date, or attribution absent from **both** the client brief and public web sources. | `Unverifiable`. | **Hard Block.** Must be stripped or rewritten (`retry <= 2`); unresolved cases escalate to Editor and never reach publication. |
