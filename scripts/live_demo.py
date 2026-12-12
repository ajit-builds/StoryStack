#!/usr/bin/env python3
"""Interactive Viva Demo Runner for StoryStack (Variant C) — standard, adversarial, and custom-constraint modes."""

from __future__ import annotations

import argparse
import copy
import json
import sys
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(REPO_ROOT / "scripts"))

from validate_gates import (  # noqa: E402
    compute_4gram_overlap,
    validate_gate1,
    validate_gate2,
    validate_gate3,
    validate_gate4,
)


def load_base_context() -> tuple[dict[str, Any], list[str], dict[str, Any], str]:
    """Load VoltPulse voice profile, approved sample texts, PIECE_01 payload, and raw summary."""
    brief = json.loads((REPO_ROOT / "data" / "brand_brief_voltpulse.json").read_text(encoding="utf-8"))
    vr = brief["voice_rules"]
    voice_profile = {
        "client_id": brief["client_id"],
        "brand_name": brief["brand_name"],
        "tone_descriptors": vr["tone"],
        "sentence_length_range": vr["sentence_length_avg_words"],
        "reading_level": vr["reading_level"],
        "emoji_policy": {
            "linkedin": vr["emoji_policy"]["linkedin"],
            "x_twitter": vr["emoji_policy"]["x_twitter"],
            "newsletter": vr["emoji_policy"]["newsletter"],
            "product_blurb": 0,
        },
        "banned_terms": list(vr["banned_cliches"]),
        "structural_cadence": vr["cadence"],
        "mandatory_disclosure_line": brief["disclosure_policy"]["standard_disclosure_line"],
    }
    sample_texts = [s["full_text"] for s in brief["approved_samples"]]
    pieces = json.loads((REPO_ROOT / "data" / "generated_pieces_20.json").read_text(encoding="utf-8"))
    piece_01 = next(p for p in pieces if p["piece_id"] == "PIECE_01")
    summaries = json.loads((REPO_ROOT / "data" / "input_summaries_20.json").read_text(encoding="utf-8"))
    raw_summary = next(s["raw_summary"] for s in summaries if s["piece_id"] == "PIECE_01")
    return voice_profile, sample_texts, piece_01, raw_summary


def run_standard_demo() -> int:
    """Demonstrate full Stage 1-4 deterministic pass on PIECE_01."""
    voice_profile, sample_texts, piece_01, raw_summary = load_base_context()
    refs = sample_texts + [raw_summary]

    g1 = validate_gate1(voice_profile)
    d2 = piece_01["stage2_draft"]
    g2 = validate_gate2(d2, voice_profile)
    v3 = piece_01["stage3_verification"]
    g3 = validate_gate3(v3, draft_text=d2["draft_text"], reference_texts=refs)
    f4 = piece_01["stage4_final"]
    g4 = validate_gate4(f4, voice_profile)
    ov = compute_4gram_overlap(d2["draft_text"], refs)

    print("=== StoryStack Live Demo: STANDARD MODE (PIECE_01) ===")
    print(f"Gate 1 (Voice Profile) : {'PASS' if g1.passed else 'FAIL'}")
    print("\n--- Stage 2 Draft ---")
    print(d2["draft_text"])
    print(f"\nGate 2 (Style & Schema): {'PASS' if g2.passed else 'FAIL'} | metrics={g2.metrics}")

    print("\n--- Stage 3 3-Tier Claim Audit ---")
    for c in v3["claim_audit"]:
        src = c["public_source_url"] or f"Internal Brief (brief_match={c['brief_match']})"
        print(f"  [{c['claim_id']}] {c['claim_tier']} | Verdict={c['verdict']} | Action={c['action']} | {src}")
    print(
        f"Originality 4-Gram Overlap: {ov['max_overlap_pct']:.2f}% (< 15.0% threshold) | "
        f"Gate 3: {'PASS' if g3.passed else 'FAIL'}"
    )

    print("\n--- Stage 4 Final Copy (with ASCI SGC 2026 Disclosure) ---")
    print(f4["final_copy"])
    print(f"\nGate 4 (Disclosure/HITL): {'PASS' if g4.passed else 'FAIL'} | approval_status={f4['approval_status']}")
    print("=======================================================")
    return 0 if (g1.passed and g2.passed and g3.passed and g4.passed) else 1


def run_adversarial_demo() -> int:
    """Inject ungrounded superlative + banned cliché and demonstrate instant HARD_BLOCK / RETRY_STAGE_2."""
    voice_profile, sample_texts, piece_01, raw_summary = load_base_context()
    refs = sample_texts + [raw_summary]

    bad_draft = copy.deepcopy(piece_01["stage2_draft"])
    bad_draft["piece_id"] = "DEMO_ADV"
    bad_draft["draft_text"] = (
        "Dense urban apartment towers punish single-band routers with unpredictable jitter. "
        "Under IEEE 802.11be Wi-Fi 7, radios pair 320 MHz channels and 4096-QAM with Multi-Link Operation. "
        "Kaveri Silicon now samples the fastest chip in Bengaluru, a game-changer KS-BE7200 router SoC at INR 18,900. "
        "Inspect Kaveri Silicon's chamber notes on VoltPulse Media."
    )
    bad_draft["word_count"] = len(bad_draft["draft_text"].split())
    bad_draft["atomic_claims"].append(
        {
            "claim_id": "DEMO_C_TRAP",
            "claim_text": "Kaveri Silicon KS-BE7200 is the fastest chip in Bengaluru.",
            "claimed_source_type": "client_brief",
        }
    )

    bad_verify = copy.deepcopy(piece_01["stage3_verification"])
    bad_verify["piece_id"] = "DEMO_ADV"
    bad_verify["claim_audit"].append(
        {
            "claim_id": "DEMO_C_TRAP",
            "claim_text": "Kaveri Silicon KS-BE7200 is the fastest chip in Bengaluru.",
            "claim_tier": "Tier_3_Ungrounded",
            "verdict": "Unverifiable",
            "public_source_url": None,
            "brief_match": False,
            "action": "HARD_BLOCK",
            "rationale": "Ungrounded superlative absent from both client brief and public web.",
        }
    )
    bad_verify["gate_status"] = "RETRY_STAGE_2"

    g2 = validate_gate2(bad_draft, voice_profile)
    g3 = validate_gate3(bad_verify, draft_text=bad_draft["draft_text"], reference_texts=refs)

    print("=== StoryStack Live Demo: ADVERSARIAL TRAP MODE ===")
    print("Injected Traps: (1) Ungrounded superlative 'fastest chip in Bengaluru' + (2) Banned term 'game-changer'\n")
    print(f"Gate 2 Outcome: {'PASS' if g2.passed else 'FAIL (BLOCKED)'}")
    for err in g2.errors:
        print(f"  -> Gate 2 Caught: {err}")
    print(f"\nGate 3 Outcome: {'PASS' if g3.passed else 'FAIL (HARD_BLOCK -> RETRY_STAGE_2)'}")
    for err in g3.errors:
        print(f"  -> Gate 3 Caught: {err}")
    print(f"\nPipeline Verdict: gate_status={bad_verify['gate_status']} | Stage 4 Release: BLOCKED")
    print("===================================================")
    return 0 if (not g2.passed and not g3.passed) else 1


def run_custom_constraint_demo(banned_phrase: str) -> int:
    """Dynamically inject an examiner-specified banned phrase and verify Gate 2 catches it live."""
    voice_profile, _, piece_01, _ = load_base_context()
    voice_profile["banned_terms"].append(banned_phrase)

    clean_draft = copy.deepcopy(piece_01["stage2_draft"])
    g2_clean = validate_gate2(clean_draft, voice_profile)

    violating_draft = copy.deepcopy(piece_01["stage2_draft"])
    violating_draft["draft_text"] = (
        f"{violating_draft['draft_text']} Built as the {banned_phrase} hardware kit."
    )
    violating_draft["word_count"] = len(violating_draft["draft_text"].split())
    g2_viol = validate_gate2(violating_draft, voice_profile)

    print("=== StoryStack Live Demo: CUSTOM CONSTRAINT MODE ===")
    print(f"Live Examiner Rule Added -> banned_terms += [{banned_phrase!r}]\n")
    print(f"Check 1 (Clean PIECE_01 Draft)     : {'PASS' if g2_clean.passed else 'FAIL'} | banned_hits={g2_clean.metrics.get('banned_hits')}")
    print(f"Check 2 (Draft With {banned_phrase!r}): {'PASS' if g2_viol.passed else 'FAIL (BLOCKED)'} | banned_hits={g2_viol.metrics.get('banned_hits')}")
    for err in g2_viol.errors:
        print(f"  -> Gate 2 Caught: {err}")
    print("====================================================")
    return 0 if not g2_viol.passed else 1


def main() -> int:
    parser = argparse.ArgumentParser(description="StoryStack Variant C Viva Live Demo Runner")
    parser.add_argument(
        "--mode",
        required=True,
        choices=["standard", "adversarial", "custom-constraint"],
        help="Demo execution mode",
    )
    parser.add_argument(
        "--ban",
        type=str,
        default="",
        help="Custom phrase to ban when using --mode custom-constraint",
    )
    args = parser.parse_args()

    if args.mode == "standard":
        return run_standard_demo()
    if args.mode == "adversarial":
        return run_adversarial_demo()

    if not args.ban.strip():
        parser.error("--ban '<phrase>' is required when --mode custom-constraint is selected")
    return run_custom_constraint_demo(args.ban.strip())


if __name__ == "__main__":
    sys.exit(main())
