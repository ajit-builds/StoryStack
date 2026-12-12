# StoryStack (Variant C) — Brand Content Generator

> **Agency & Location:** StoryStack, Bengaluru, India | **Operational Scale:** 6 Media Clients (Flagship: **VoltPulse Media** / `CLIENT_01`)  
> **Core Business Question:** *"Which factual claims in the drafts cannot be verified?"*  
> **Architecture:** 4-Stage Hybrid Split-Stack Pipeline (General Chat for Stages 1, 2, 4 + Search-Based Research Tool isolated to Stage 3 + Deterministic Python Gates)

---

## Deliverable Traceability Matrix

| Case Study Requirement | Deliverable Artifact | Verification Command / Check |
| :--- | :--- | :--- |
| **Project Rules & Constraints** | [AGENTS.md](file:///Users/ajitsingh/Desktop/AI%20Prompt%20/AGENTS.md) | Immutable baseline referenced across Parts 1–6 |
| **Problem Canvas & Risk Register** | [docs/01_problem_canvas.md](file:///Users/ajitsingh/Desktop/AI%20Prompt%20/docs/01_problem_canvas.md) | Inspect 6-dimension canvas & 5 risks (`R-01`–`R-05`) |
| **4-Stage Workflow Map (Mermaid)** | [docs/02_workflow_map.md](file:///Users/ajitsingh/Desktop/AI%20Prompt%20/docs/02_workflow_map.md) | `flowchart TD`, `retry <= 2` gates, 3 HITL checkpoints |
| **Brand Brief & 3 Approved Samples** | [data/brand_brief_voltpulse.json](file:///Users/ajitsingh/Desktop/AI%20Prompt%20/data/brand_brief_voltpulse.json)<br>[docs/03_brand_brief_and_samples.md](file:///Users/ajitsingh/Desktop/AI%20Prompt%20/docs/03_brand_brief_and_samples.md) | `python3 -m json.tool data/brand_brief_voltpulse.json > /dev/null` |
| **JSON Interface Contracts (Draft 2020-12)** | [prompts/schemas/contracts.json](file:///Users/ajitsingh/Desktop/AI%20Prompt%20/prompts/schemas/contracts.json) | `python3 scripts/validate_gates.py --self-test` |
| **4-Stage Prompt Library (`v3.0`)** | [stage1_voice_extractor.md](file:///Users/ajitsingh/Desktop/AI%20Prompt%20/prompts/stage1_voice_extractor.md)<br>[stage2_content_generator.md](file:///Users/ajitsingh/Desktop/AI%20Prompt%20/prompts/stage2_content_generator.md)<br>[stage3_claim_and_originality_verifier.md](file:///Users/ajitsingh/Desktop/AI%20Prompt%20/prompts/stage3_claim_and_originality_verifier.md)<br>[stage4_disclosure_assembler.md](file:///Users/ajitsingh/Desktop/AI%20Prompt%20/prompts/stage4_disclosure_assembler.md) | 6 building blocks + negative constraints + `CLIENT_01` examples |
| **Single-Variable Version History** | [prompts/version_history.md](file:///Users/ajitsingh/Desktop/AI%20Prompt%20/prompts/version_history.md) | `v1.0 → v2.0 → v3.0` controlled diffs |
| **Deterministic Gate & 4-Gram Validator** | [scripts/validate_gates.py](file:///Users/ajitsingh/Desktop/AI%20Prompt%20/scripts/validate_gates.py) | `python3 scripts/validate_gates.py --self-test` (`12/12` pass) |
| **20 Input Summaries & 20 Verified Pieces** | [data/input_summaries_20.json](file:///Users/ajitsingh/Desktop/AI%20Prompt%20/data/input_summaries_20.json)<br>[data/generated_pieces_20.json](file:///Users/ajitsingh/Desktop/AI%20Prompt%20/data/generated_pieces_20.json)<br>[docs/04_content_portfolio_20.md](file:///Users/ajitsingh/Desktop/AI%20Prompt%20/docs/04_content_portfolio_20.md)<br>[data/content_calendar.csv](file:///Users/ajitsingh/Desktop/AI%20Prompt%20/data/content_calendar.csv) | `python3 scripts/run_batch_validation.py` (`20/20` pass) |
| **10 Adversarial Edge Cases & 30-Case Audit** | [data/adversarial_cases_10.json](file:///Users/ajitsingh/Desktop/AI%20Prompt%20/data/adversarial_cases_10.json)<br>[data/audit_table_30_cases.csv](file:///Users/ajitsingh/Desktop/AI%20Prompt%20/data/audit_table_30_cases.csv) | `python3 scripts/compute_validation_stats.py` |
| **10-Run Reliability Benchmark (`PIECE_01`)** | [data/reliability_10_runs.json](file:///Users/ajitsingh/Desktop/AI%20Prompt%20/data/reliability_10_runs.json)<br>[data/reliability_10_runs.csv](file:///Users/ajitsingh/Desktop/AI%20Prompt%20/data/reliability_10_runs.csv) | `python3 scripts/compute_validation_stats.py` |
| **Validation Report & Business Q Answer** | [docs/05_validation_and_hallucination_audit.md](file:///Users/ajitsingh/Desktop/AI%20Prompt%20/docs/05_validation_and_hallucination_audit.md) | `python3 scripts/compute_validation_stats.py` |
| **Tool Comparison (Chat vs. Perplexity)** | [data/tool_comparison_evidence.csv](file:///Users/ajitsingh/Desktop/AI%20Prompt%20/data/tool_comparison_evidence.csv)<br>[docs/06_tool_comparison.md](file:///Users/ajitsingh/Desktop/AI%20Prompt%20/docs/06_tool_comparison.md) | 6-case comparison + Hybrid Split-Stack verdict |
| **Responsible AI Review (ASCI Sept 2026)** | [docs/07_responsible_ai_review.md](file:///Users/ajitsingh/Desktop/AI%20Prompt%20/docs/07_responsible_ai_review.md) | **CONDITIONAL GO** + Tiered HOTL/HITL governance |
| **Productivity & Iteration Analysis** | [data/productivity_iterations.csv](file:///Users/ajitsingh/Desktop/AI%20Prompt%20/data/productivity_iterations.csv)<br>[docs/08_productivity_and_iterations.md](file:///Users/ajitsingh/Desktop/AI%20Prompt%20/docs/08_productivity_and_iterations.md) | `48.0 → 15.5 min/piece` (`67.7%` reduction incl. HITL) |
| **2–3 Page Executive PDF Report** | [scripts/generate_report_pdf.py](file:///Users/ajitsingh/Desktop/AI%20Prompt%20/scripts/generate_report_pdf.py)<br>[docs/StoryStack_VariantC_Executive_Report.pdf](file:///Users/ajitsingh/Desktop/AI%20Prompt%20/docs/StoryStack_VariantC_Executive_Report.pdf) | `python3 scripts/generate_report_pdf.py` (`3 pages`) |
| **Interactive Live Demo & Viva Defense Kit** | [scripts/live_demo.py](file:///Users/ajitsingh/Desktop/AI%20Prompt%20/scripts/live_demo.py)<br>[docs/09_demo_and_viva_guide.md](file:///Users/ajitsingh/Desktop/AI%20Prompt%20/docs/09_demo_and_viva_guide.md) | `python3 scripts/live_demo.py --mode standard` (or `adversarial`, `custom-constraint`) |
| **Interactive Web Dashboard (`ui/`)** | [ui/src/App.jsx](file:///Users/ajitsingh/Desktop/AI%20Prompt%20/ui/src/App.jsx)<br>[ui/vite.config.js](file:///Users/ajitsingh/Desktop/AI%20Prompt%20/ui/vite.config.js) | `cd ui && npm run dev` (`http://localhost:5173`) |

---

## Quick Verification Suite

```bash
python3 scripts/validate_gates.py --self-test
python3 scripts/run_batch_validation.py
python3 scripts/compute_validation_stats.py
python3 scripts/generate_report_pdf.py
python3 scripts/live_demo.py --mode standard
python3 scripts/live_demo.py --mode adversarial
python3 scripts/live_demo.py --mode custom-constraint --ban "best in Bengaluru"
```
# StoryStack
