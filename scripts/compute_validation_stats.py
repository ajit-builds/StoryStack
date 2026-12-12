#!/usr/bin/env python3
"""Deterministic validation statistics calculator for StoryStack Part 4 audit and reliability logs."""

from __future__ import annotations

import csv
import json
import statistics
import sys
from collections import Counter
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(REPO_ROOT / "scripts"))

from validate_gates import compute_4gram_overlap  # noqa: E402

VALID_SCORES = {"Correct", "Partly_Correct", "Wrong", "Unverifiable"}


def parse_bool(val: str) -> bool:
    norm = val.strip().lower()
    if norm in {"true", "1", "yes"}:
        return True
    if norm in {"false", "0", "no"}:
        return False
    raise ValueError(f"Invalid boolean value: {val!r}")


def main() -> int:
    audit_path = REPO_ROOT / "data" / "audit_table_30_cases.csv"
    rel_csv_path = REPO_ROOT / "data" / "reliability_10_runs.csv"
    rel_json_path = REPO_ROOT / "data" / "reliability_10_runs.json"

    with audit_path.open("r", encoding="utf-8", newline="") as fh:
        audit_rows = list(csv.DictReader(fh))

    with rel_csv_path.open("r", encoding="utf-8", newline="") as fh:
        rel_rows = list(csv.DictReader(fh))

    assert len(audit_rows) == 30, f"Expected 30 audit rows, got {len(audit_rows)}"
    std_rows = [r for r in audit_rows if r["Case_Type"] == "Standard"]
    adv_rows = [r for r in audit_rows if r["Case_Type"] == "Adversarial"]
    assert len(std_rows) == 20, f"Expected 20 Standard rows, got {len(std_rows)}"
    assert len(adv_rows) == 10, f"Expected 10 Adversarial rows, got {len(adv_rows)}"

    for r in audit_rows:
        score = r["Overall_Score"]
        assert score in VALID_SCORES, f"Invalid Overall_Score {score!r} in {r['Case_ID']}"

    assert len(rel_rows) == 10, f"Expected 10 reliability rows, got {len(rel_rows)}"

    # Cross-check JSON 4-gram overlap against CSV
    brief = json.loads((REPO_ROOT / "data" / "brand_brief_voltpulse.json").read_text(encoding="utf-8"))
    samples = [s["full_text"] for s in brief["approved_samples"]]
    p01 = next(
        x
        for x in json.loads((REPO_ROOT / "data" / "input_summaries_20.json").read_text(encoding="utf-8"))
        if x["piece_id"] == "PIECE_01"
    )
    refs = samples + [p01["raw_summary"]]
    rel_json = {x["run_id"]: x for x in json.loads(rel_json_path.read_text(encoding="utf-8"))}

    for r in rel_rows:
        rid = r["Run_ID"]
        computed = compute_4gram_overlap(rel_json[rid]["draft_text"], refs)["max_overlap_pct"]
        csv_val = float(r["Originality_4gram_Overlap_Pct"])
        assert abs(computed - csv_val) <= 0.01, f"{rid}: CSV 4-gram {csv_val} != computed {computed}"

    def summarize_scores(subset: list[dict[str, str]]) -> dict[str, tuple[int, float]]:
        counts = Counter(r["Overall_Score"] for r in subset)
        total = len(subset)
        return {
            label: (counts[label], round((counts[label] / total) * 100.0, 2))
            for label in ["Correct", "Partly_Correct", "Wrong", "Unverifiable"]
        }

    all_summary = summarize_scores(audit_rows)
    std_summary = summarize_scores(std_rows)
    adv_summary = summarize_scores(adv_rows)

    tier2_unver = [r for r in audit_rows if r["Overall_Score"] == "Unverifiable" and r["Claim_Tier"] == "Tier_2_Brief_Fictional"]
    tier3_unver = [r for r in audit_rows if r["Overall_Score"] == "Unverifiable" and r["Claim_Tier"] == "Tier_3_Ungrounded"]

    schema_valid_count = sum(1 for r in rel_rows if parse_bool(r["JSON_Schema_Valid"]))
    sem_agree_count = sum(1 for r in rel_rows if parse_bool(r["Semantic_Verdict_Agreement"]))
    disc_present_count = sum(1 for r in rel_rows if parse_bool(r["Disclosure_Present"]))
    rubric_scores = [float(r["Voice_Rubric_Score"]) for r in rel_rows]
    orig_scores = [float(r["Originality_4gram_Overlap_Pct"]) for r in rel_rows]

    print("=== StoryStack Part 4 Deterministic Validation Stats ===")
    print(f"Audit Rows Verified: {len(audit_rows)} total ({len(std_rows)} Standard + {len(adv_rows)} Adversarial)")
    print("\n--- 30-Case Overall Score Distribution ---")
    for label, (cnt, pct) in all_summary.items():
        print(f"  All 30      | {label:14s}: {cnt:2d}/30 ({pct:6.2f}%)")
    print("--- Standard (20) vs Adversarial (10) ---")
    for label in ["Correct", "Partly_Correct", "Wrong", "Unverifiable"]:
        sc, sp = std_summary[label]
        ac, ap = adv_summary[label]
        print(f"  {label:14s} -> Standard: {sc:2d}/20 ({sp:6.2f}%) | Adversarial: {ac:2d}/10 ({ap:6.2f}%)")

    print("\n--- Unverifiable Claims Breakdown ---")
    print(f"  Category A (Tier_2_Brief_Fictional): {len(tier2_unver)} cases -> {[r['Case_ID'] for r in tier2_unver]}")
    print(f"  Category B (Tier_3_Ungrounded)     : {len(tier3_unver)} cases -> {[r['Case_ID'] for r in tier3_unver]}")

    print("\n--- 10-Run Reliability Summary (PIECE_01) ---")
    print(f"  JSON Schema Validity Rate     : {schema_valid_count}/10 ({schema_valid_count * 10:.1f}%)")
    print(f"  Semantic Verdict Agreement    : {sem_agree_count}/10 ({sem_agree_count * 10:.1f}%)")
    print(f"  Disclosure Present Rate       : {disc_present_count}/10 ({disc_present_count * 10:.1f}%)")
    print(
        f"  Voice Rubric Score (1.0-5.0)  : mean={statistics.mean(rubric_scores):.2f}, "
        f"stdev={statistics.stdev(rubric_scores):.2f}, "
        f"min={min(rubric_scores):.1f}, max={max(rubric_scores):.1f}"
    )
    print(
        f"  Originality 4-Gram Overlap %  : mean={statistics.mean(orig_scores):.2f}%, "
        f"stdev={statistics.stdev(orig_scores):.2f}%, "
        f"min={min(orig_scores):.2f}%, max={max(orig_scores):.2f}%"
    )
    print("=======================================================")
    return 0


if __name__ == "__main__":
    sys.exit(main())
