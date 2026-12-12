# 02 — Workflow Map: 4-Stage Verified Content Pipeline

## 1. End-to-End Architecture Diagram

### Symbol Legend
- **Start / End:** Stadium nodes `([...])`
- **Process Stage:** Rectangle nodes `[...]`
- **Automated Decision / Validation Gate:** Diamond nodes `{...}` (capped at `retry <= 2` loops)
- **Human Review Checkpoint:** Hexagon nodes `{{...}}`

```mermaid
flowchart TD
    classDef startEnd fill:#1e293b,stroke:#0f172a,color:#f8fafc,stroke-width:2px
    classDef process fill:#eff6ff,stroke:#2563eb,color:#1e3a8a,stroke-width:1.5px
    classDef gate fill:#fef3c7,stroke:#d97706,color:#78350f,stroke-width:1.5px
    classDef human fill:#fce7f3,stroke:#be185d,color:#831843,stroke-width:2px

    Start(["Start: Client Brand Brief, 3 Samples & News Summary"]):::startEnd
    S1["Stage 1: Extract Quantified Voice Rules -> voice_profile.json"]:::process
    G1{"Gate 1: JSON Schema & Voice Metrics Valid?"}:::gate
    C1{{"Human Checkpoint 1: Brief Review"}}:::human

    S2["Stage 2: Generate Draft in Style & Cadence + Extract atomic_claims"]:::process
    G2{"Gate 2: Cadence, Word/Grade Bounds, 0 Emojis & Schema Valid?"}:::gate

    S3["Stage 3: Isolated 3-Tier Fact Check, Python 4-Gram (<15%) & Slogan/Licence Check"]:::process
    G3{"Gate 3: 0 Tier-3 Blocks, <15% Overlap & Licence Clear?"}:::gate
    C2{{"Human Checkpoint 2: Editor Escalation"}}:::human

    S4["Stage 4: Final Assembly + Standardized ASCI SGC AI Disclosure Line"]:::process
    G4{"Gate 4: Disclosure Line & Audit Trail Intact?"}:::gate
    C3{{"Human Checkpoint 3: Mandatory Manager HITL Sign-Off"}}:::human

    EndPub(["End: Approved for Publication Calendar"]):::startEnd
    EndHold(["End: Blocked / Returned to Desk"]):::startEnd

    Start --> S1
    S1 --> G1
    G1 -- "Fail (retry <= 2)" --> S1
    G1 -- "Fail (retry > 2)" --> C1
    G1 -- "Pass" --> C1

    C1 -- "Brief Approved" --> S2
    C1 -- "Brief Incomplete" --> EndHold

    S2 --> G2
    G2 -- "Fail (retry <= 2)" --> S2
    G2 -- "Fail (retry > 2)" --> C2
    G2 -- "Pass" --> S3

    S3 --> G3
    G3 -- "Fail: Rewrite (retry <= 2)" --> S2
    G3 -- "Fail (retry > 2) or Hard Block" --> C2
    G3 -- "Pass" --> S4

    C2 -- "Manual Edit / Re-Prompt" --> S2
    C2 -- "Reject Draft" --> EndHold

    S4 --> G4
    G4 -- "Fail (retry <= 2)" --> S4
    G4 -- "Fail (retry > 2)" --> C2
    G4 -- "Pass" --> C3

    C3 -- "Signed Off" --> EndPub
    C3 -- "Request Revision" --> S2
```

---

## 2. Technical Justification by Stage

| Stage | Inputs → Outputs | Technical Justification |
| :--- | :--- | :--- |
| **Stage 1: Voice Extraction** | Brand brief + 3 approved sample posts → `voice_profile.json` | Separates style compilation from content generation. Converting prose guidelines into a strict JSON contract (`sentence_length_avg_words`, `reading_level`, `emoji_policy`, `banned_cliches`, `cadence`) prevents cross-client style leakage across StoryStack's 6 clients and enables deterministic validation in Stage 2. |
| **Stage 2: Style-Constrained Generation & Claim Decomposition** | `voice_profile.json` + input news summary → `draft` + `atomic_claims` | Forces the generator to emit both the formatted post (`Hook → Core Fact → So-What → CTA`) and a structured list of atomic factual claims pre-tagged with provisional origin (`brief` vs. `public_standard` vs. `extrapolated`). Co-emitting atomic claims eliminates post-hoc guessing during verification. |
| **Stage 3: Isolated Verification, Originality & Licence Checks** | `draft` + `atomic_claims` + input corpus → verified claim ledger + originality report | **Context isolation** prevents the generator from rationalizing its own hallucinations: each atomic claim is checked independently against public URLs (for Tier 1) and the client brief (for Tier 2), blocking Tier 3 extrapolations. Originality is evaluated deterministically via a Python 4-gram overlap script (`< 15%` threshold) and slogan/trademark matcher rather than unreliable LLM self-checks. |
| **Stage 4: Final Assembly & AI Disclosure** | Verified `draft` + claim ledger + originality pass → publication package | Appends the standardized StoryStack AI disclosure line programmatically outside the LLM's generative window. This guarantees the ASCI September 2026 SGC label cannot be paraphrased away, truncated, or omitted before human review. |

---

## 3. Technical Justification for Gates & Human Checkpoints

### Bounded Retry Policy (`retry <= 2`)
Every automated validation gate (`Gate 1`–`Gate 4`) enforces a strict `retry <= 2` ceiling. Unbounded self-correction loops waste tokens, amplify prompt drift, and mask systemic brief defects. Capping retries at 2 ensures transient formatting or phrasing errors self-heal while persistent factual or policy failures escalate deterministically to human editors.

### The 3 Human Review Checkpoints

1. **Human Checkpoint 1: Brief Review (Post-Stage 1)**
   - **Trigger:** Runs after `voice_profile.json` passes `Gate 1`, or immediately if `Gate 1` fails after `retry > 2`.
   - **Justification:** Validates that extracted quantitative constraints, banned clichés, and fictional brief entities accurately reflect the client's intent before downstream generation scales across 20+ assets. Catching brief ambiguities here prevents compounding errors across an entire campaign.

2. **Human Checkpoint 2: Editor Escalation (Stage 2/3/4 Exception Handler)**
   - **Trigger:** Triggered whenever `Gate 2`, `Gate 3`, or `Gate 4` exceeds `retry <= 2`, or when Stage 3 detects a `Tier 3` ungrounded claim, a `Wrong`/`Partly correct` public standard, `>= 15%` 4-gram overlap, or a trademark/slogan collision.
   - **Justification:** Answers StoryStack's core business question (*"Which factual claims in the drafts cannot be verified?"*) with an explicit audit trail. Senior editors decide whether to supply a missing public citation, confirm a brief-grounded `Tier 2` detail, rewrite the claim, or block the draft.

3. **Human Checkpoint 3: Mandatory Manager HITL Sign-Off (Post-Stage 4)**
   - **Trigger:** Mandatory gate for 100% of drafts after Stage 4 assembly and AI disclosure attachment.
   - **Justification:** Satisfies StoryStack's editorial accountability policy and **ASCI's September 2026 Guidelines for Responsible Labelling of Synthetically Generated Content (SGC)** in India. Automated verification cannot assume legal or reputational liability for client publications; a managing editor must inspect the `Tier 1`/`Tier 2` verification summary, originality score, and visible AI disclosure line prior to scheduling.
