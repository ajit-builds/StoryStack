# Project Rules: StoryStack (Variant C) – Brand Content Generator

## Case Parameters (Immutable)
- **Agency & City:** StoryStack, Bengaluru, India
- **Scale:** 6 media clients (flagship test client: VoltPulse Media / `CLIENT_01`)
- **Input Data:** Fictional tech news summaries anchored to real-world public tech standards
- **Business Question:** Which factual claims in the drafts cannot be verified?
- **Tools Compared:** General chat tool (e.g., ChatGPT) vs. Search-based research tool (e.g., Perplexity)
- **Special Requirement:** Verify every factual claim against a public source

## Architecture & Quality Constraints
1. **3-Tier Claim Stratification:** Classify every extracted claim as:
   - `Tier 1 (Real-World Anchor)`: Verifiable against a public URL (`Correct`, `Partly correct`, `Wrong`).
   - `Tier 2 (Brief-Grounded Fictional)`: Stated in client brief, unverifiable publicly (`Unverifiable (Public)` + `Verified (Internal Brief)`).
   - `Tier 3 (Ungrounded Extrapolation)`: Absent in both brief and public web (`Unverifiable` → **Hard Block**).
2. **Volume Requirement:** Produce **20+ production content pieces** AND **30 scored test cases** (20 standard + 10 adversarial edge cases) plus a **10-run reliability log**.
3. **Deterministic Originality:** Never rely solely on LLM self-checks. Use a Python script for 4-gram overlap (<15% threshold against sample posts and input summaries) paired with slogan/copyright checks.
4. **Regulatory Alignment:** Reference ASCI's September 2026 Guidelines for Responsible Labelling of Synthetically Generated Content (SGC) in India, plus mandatory HITL manager approval before publication.
5. **Single-Variable Iterations:** Document `v1 → v2 → v3` changing strictly ONE variable per iteration.
6. **PDF Limit:** Final report must be strictly **2–3 pages** and include an AI-use disclosure.

## Workspace Layout
- `docs/` – Problem canvas, workflow Mermaid diagram, brand brief, responsible AI review, final PDF report
- `prompts/` – Stage 1–4 prompt templates (`v1`, `v2`, `v3`) and JSON interface contracts
- `data/` – Input summaries, 20+ generated pieces, 30-case audit CSV/JSON, 10-run reliability logs, content calendar CSV
- `scripts/` – Python scripts for n-gram originality checks, JSON schema validation, and PDF generation
