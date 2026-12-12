#!/usr/bin/env python3
"""Batch validator for StoryStack Part 3: verifies all 20 pieces, 4-gram overlap, and content_calendar.csv."""

from __future__ import annotations

import csv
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


def build_voice_profile(brief: dict[str, Any]) -> dict[str, Any]:
    """Derive a Stage1Output-compliant voice profile from brand_brief_voltpulse.json."""
    vr = brief["voice_rules"]
    return {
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
        "banned_terms": vr["banned_cliches"],
        "structural_cadence": vr["cadence"],
        "mandatory_disclosure_line": brief["disclosure_policy"]["standard_disclosure_line"],
    }


def main() -> int:
    brief = json.loads((REPO_ROOT / "data" / "brand_brief_voltpulse.json").read_text(encoding="utf-8"))
    summaries = json.loads((REPO_ROOT / "data" / "input_summaries_20.json").read_text(encoding="utf-8"))
    pieces = json.loads((REPO_ROOT / "data" / "generated_pieces_20.json").read_text(encoding="utf-8"))

    calendar_rows: dict[str, dict[str, str]] = {}
    with (REPO_ROOT / "data" / "content_calendar.csv").open("r", encoding="utf-8", newline="") as fh:
        for row in csv.DictReader(fh):
            calendar_rows[row["Piece_ID"]] = row

    voice_profile = build_voice_profile(brief)
    g1 = validate_gate1(voice_profile)
    if not g1.passed:
        print(f"FATAL: Gate 1 failed: {g1.errors}")
        return 1

    sample_texts = [s["full_text"] for s in brief["approved_samples"]]
    summary_by_id = {item["piece_id"]: item for item in summaries}

    if len(pieces) != 20 or len(summaries) != 20 or len(calendar_rows) != 20:
        print(
            f"FATAL: Expected 20 records across inputs/pieces/calendar, got "
            f"summaries={len(summaries)}, pieces={len(pieces)}, calendar={len(calendar_rows)}"
        )
        return 1

    print(
        "Piece_ID  | Channel       | Words | AvgSent | Claims(T1/T2/T3) | 4Gram% | Gate2 | Gate3 | Gate4 | CSV | Status"
    )
    print("-" * 110)

    passed_count = 0
    total_t1 = 0
    total_t2 = 0
    total_t3 = 0
    max_overlap_seen = 0.0

    for piece in pieces:
        pid = piece["piece_id"]
        src = summary_by_id.get(pid)
        d = piece["stage2_draft"]
        v = piece["stage3_verification"]
        f = piece["stage4_final"]
        errs: list[str] = []

        if src is None:
            errs.append(f"Missing input summary for {pid}")
            refs = sample_texts
        else:
            refs = sample_texts + [src["raw_summary"]]

        r2 = validate_gate2(d, voice_profile)
        if d["channel"] == "X" and len(d["draft_text"]) > 280:
            r2.passed = False
            r2.errors.append(f"X post length {len(d['draft_text'])} > 280 chars")

        ov = compute_4gram_overlap(d["draft_text"], refs)
        computed_pct = ov["max_overlap_pct"]
        max_overlap_seen = max(max_overlap_seen, computed_pct)

        r3 = validate_gate3(v, draft_text=d["draft_text"], reference_texts=refs)
        if abs(v["originality_check"]["max_4gram_overlap_pct"] - computed_pct) > 0.01:
            r3.passed = False
            r3.errors.append(
                f"Stage 3 max_4gram_overlap_pct ({v['originality_check']['max_4gram_overlap_pct']}) "
                f"!= computed ({computed_pct})"
            )

        r4 = validate_gate4(f, voice_profile)
        if abs(f["originality_score_pct"] - computed_pct) > 0.01:
            r4.passed = False
            r4.errors.append(
                f"Stage 4 originality_score_pct ({f['originality_score_pct']}) != computed ({computed_pct})"
            )

        audit = v["claim_audit"]
        t1 = sum(1 for c in audit if c["claim_tier"] == "Tier_1_Public" and c["verdict"] == "Correct")
        t2 = sum(1 for c in audit if c["claim_tier"] == "Tier_2_Brief_Fictional")
        t3 = sum(1 for c in audit if c["claim_tier"] == "Tier_3_Ungrounded")
        total_t1 += t1
        total_t2 += t2
        total_t3 += t3

        csv_row = calendar_rows.get(pid)
        csv_ok = True
        if csv_row is None:
            csv_ok = False
            errs.append("Missing row in content_calendar.csv")
        else:
            if int(csv_row["Word_Count"]) != d["word_count"]:
                csv_ok = False
                errs.append("CSV Word_Count mismatch")
            if int(csv_row["Claim_Count"]) != len(audit):
                csv_ok = False
                errs.append("CSV Claim_Count mismatch")
            if int(csv_row["Tier1_Public_Verified"]) != t1:
                csv_ok = False
                errs.append("CSV Tier1 mismatch")
            if int(csv_row["Tier2_Brief_Unverifiable_Public"]) != t2:
                csv_ok = False
                errs.append("CSV Tier2 mismatch")
            if int(csv_row["Tier3_Blocked"]) != t3:
                csv_ok = False
                errs.append("CSV Tier3 mismatch")
            if abs(float(csv_row["Originality_4gram_Overlap_Pct"]) - computed_pct) > 0.01:
                csv_ok = False
                errs.append("CSV Originality_4gram_Overlap_Pct mismatch")
            if csv_row["Disclosure_Added"] != "Yes" or csv_row["Gate_Status"] != "PASS":
                csv_ok = False
                errs.append("CSV Disclosure_Added or Gate_Status mismatch")
            if csv_row["Manager_Approval"] != "PENDING_MANAGER_HITL":
                csv_ok = False
                errs.append("CSV Manager_Approval mismatch")

        piece_ok = r2.passed and r3.passed and r4.passed and csv_ok and not errs
        if piece_ok:
            passed_count += 1

        avg_sent = r2.metrics.get("avg_sentence_words", 0.0)
        claims_str = f"{len(audit):2d} ({t1}/{t2}/{t3})"
        print(
            f"{pid:9s} | {d['channel']:13s} | {d['word_count']:5d} | {avg_sent:7.2f} | "
            f"{claims_str:16s} | {computed_pct:5.2f}% | "
            f"{'PASS' if r2.passed else 'FAIL':5s} | {'PASS' if r3.passed else 'FAIL':5s} | "
            f"{'PASS' if r4.passed else 'FAIL':5s} | {'OK' if csv_ok else 'BAD':3s} | "
            f"{'PASS' if piece_ok else 'FAIL'}"
        )
        if not piece_ok:
            for e in r2.errors + r3.errors + r4.errors + errs:
                print(f"    -> ERROR: {e}")

    print("-" * 110)
    print(
        f"Batch Summary: {passed_count}/20 pieces PASSED | "
        f"Claims: T1_Verified={total_t1}, T2_Brief_Fictional={total_t2}, T3_Blocked={total_t3} | "
        f"Max 4-Gram Overlap={max_overlap_seen:.2f}% (<15.0%)"
    )
    return 0 if passed_count == 20 else 1


if __name__ == "__main__":
    sys.exit(main())
