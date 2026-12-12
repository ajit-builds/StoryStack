# Prompt Version History — Single-Variable Iteration Log (`v1.0 → v2.0 → v3.0`)

StoryStack follows a strict **single-variable engineering discipline** across prompt iterations so every observed lift in factual verification, originality, or brand-voice compliance can be attributed causally to exactly one controlled change.

---

## 1. Changelog Summary

| Version | Iteration Name | Single Variable Changed | Stages Touched | Unchanged Controls | Measured Defect Addressed |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`v1.0`** | **Baseline** | Initial 6-block prompt architecture (`Role`, `Context`, `Task`, `Constraints`, `Examples`, `Format`) | Stages 1–4 | Baseline | Generic adjectives (`"crisp"`, `"authoritative"`), paragraph-level fact checks, no 3-tier claim stratification |
| **`v2.0`** | **Iteration 1 — Verification Upgrade** | **Claim Handling Only:** Added Stage 2 `atomic_claims` decomposition, isolated Stage 3 context (no Stage 2 history), and 3-tier `Unverifiable` abstention / `HARD_BLOCK` rules | Stage 2 (schema/claims) & Stage 3 (verifier) | Stage 1 voice extraction, Stage 4 assembly, model parameters, channel templates | Eliminated silent URL guessing, entity conflation, and self-confirmation bias on ungrounded extrapolations |
| **`v3.0`** | **Iteration 2 — Style & Originality Upgrade** | **Style & Originality Enforcement Only:** Added quantified `sentence_length_range` bounds, `banned_terms` zero-tolerance, schema-locked JSON few-shot examples, and the 5+ word anti-copying negative constraint | Stage 1 & Stage 2 (style/originality) | Stage 3 3-tier claim verification logic, Stage 4 assembly, schema keys | Eliminated cross-client buzzword drift, sentence-length violations, and `>= 15%` 4-gram sample copying |

---

## 2. Controlled Technical Diffs

### Iteration 1: `v1.0 → v2.0` (Variable Changed: **Claim Decomposition & Isolated 3-Tier Verification Only**)

Style rules, channel cadences, and disclosure formatting were frozen between `v1.0` and `v2.0`. Only claim extraction and Stage 3 verification logic changed:

```diff
--- a/prompts/stage2_content_generator.md (v1.0)
+++ b/prompts/stage2_content_generator.md (v2.0)
@@ Task & Format @@
- Return draft_text and a high-level list of key topics covered.
+ Extract every distinct factual assertion (specs, metrics, standards, dates,
+ entity actions) into `atomic_claims[]` with `claimed_source_type` tagged as
+ `"public_tech_standard"` or `"client_brief"`.

--- a/prompts/stage3_claim_and_originality_verifier.md (v1.0)
+++ b/prompts/stage3_claim_and_originality_verifier.md (v2.0)
@@ Context & Constraints @@
- Review the Stage 2 conversation and judge whether the draft sounds accurate.
+ MUST execute in an isolated context with zero Stage 2 conversation history.
+ Stratify every claim into `Tier_1_Public`, `Tier_2_Brief_Fictional`, or `Tier_3_Ungrounded`.
+ NEVER mark a claim `Correct` without a supporting URL in `[PUBLIC_SEARCH_SNIPPETS]`.
+ NEVER fabricate URLs (`public_source_url: null` if absent).
+ HARD_BLOCK all `Tier_3_Ungrounded` claims and route to `RETRY_STAGE_2` / `ESCALATE_HUMAN`.
```

---

### Iteration 2: `v2.0 → v3.0` (Variable Changed: **Quantified Style & Anti-Copying Enforcement Only**)

Stage 3 verification rules and Stage 4 assembly remained untouched between `v2.0` and `v3.0`. Only Stage 1/2 voice quantification, few-shot JSON examples, and anti-copying originality constraints changed:

```diff
--- a/prompts/stage1_voice_extractor.md (v2.0)
+++ b/prompts/stage1_voice_extractor.md (v3.0)
@@ Constraints & Examples @@
- Summarize the client's tone using editorial descriptors.
+ NEVER output vague adjectives without numeric `sentence_length_range` (`min`/`max`),
+ `reading_level` bounds, explicit `emoji_policy` integers, and `banned_terms[]`.
+ Include schema-locked JSON examples grounded in VoltPulse Media (`CLIENT_01`).

--- a/prompts/stage2_content_generator.md (v2.0)
+++ b/prompts/stage2_content_generator.md (v3.0)
@@ Constraints & Examples @@
- Match the tone of the sample posts closely.
+ NEVER copy any 5+ word contiguous phrase verbatim from `[SAMPLE_POST_1..3]`.
+ NEVER use any term in `banned_terms` (case-insensitive).
+ Strictly enforce `sentence_length_range` (`10–22` words/sentence) and `0` emojis.
+ Add schema-valid `Stage2Output` VoltPulse Media JSON examples.
```

---

## 3. Governance Rule for Future Iterations (`v3.1+`)
Any future prompt revision must:
1. Isolate **one variable** (e.g., X/Twitter character-packing OR multilingual Hinglish headline handling — never both simultaneously).
2. Re-run `python3 scripts/validate_gates.py --self-test` and the 30-case evaluation suite before promoting the revision to production.
