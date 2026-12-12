#!/usr/bin/env python3
"""Deterministic schema, semantic, claim-tier, and 4-gram originality validator for StoryStack (Variant C)."""

from __future__ import annotations

import argparse
import json
import re
import sys
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

try:
    import jsonschema  # type: ignore
except ImportError:
    jsonschema = None

REPO_ROOT = Path(__file__).resolve().parent.parent
DEFAULT_SCHEMA_PATH = REPO_ROOT / "prompts" / "schemas" / "contracts.json"

EMOJI_PATTERN = re.compile(
    "["
    "\U0001F300-\U0001F5FF"
    "\U0001F600-\U0001F64F"
    "\U0001F680-\U0001F6FF"
    "\U0001F700-\U0001F77F"
    "\U0001F780-\U0001F7FF"
    "\U0001F800-\U0001F8FF"
    "\U0001F900-\U0001F9FF"
    "\U0001FA00-\U0001FA6F"
    "\U0001FA70-\U0001FAFF"
    "\u2600-\u26FF"
    "\u2700-\u27BF"
    "]+",
    flags=re.UNICODE,
)

CHANNEL_TO_POLICY_KEY = {
    "LinkedIn": "linkedin",
    "X": "x_twitter",
    "Newsletter": "newsletter",
    "Product_Blurb": "product_blurb",
}


@dataclass
class GateResult:
    """Structured pass/fail report returned by each StoryStack gate validator."""

    gate_name: str
    passed: bool
    errors: list[str] = field(default_factory=list)
    metrics: dict[str, Any] = field(default_factory=dict)


def load_contracts(schema_path: Path = DEFAULT_SCHEMA_PATH) -> dict[str, Any]:
    """Load the Draft 2020-12 contracts schema file."""
    with schema_path.open("r", encoding="utf-8") as fh:
        return json.load(fh)


def _matches_json_type(value: Any, expected_type: str) -> bool:
    if expected_type == "string":
        return isinstance(value, str)
    if expected_type == "integer":
        return isinstance(value, int) and not isinstance(value, bool)
    if expected_type == "number":
        return isinstance(value, (int, float)) and not isinstance(value, bool)
    if expected_type == "boolean":
        return isinstance(value, bool)
    if expected_type == "array":
        return isinstance(value, list)
    if expected_type == "object":
        return isinstance(value, dict)
    if expected_type == "null":
        return value is None
    return False


def _validate_node(
    instance: Any,
    schema: dict[str, Any],
    root_schema: dict[str, Any],
    path: str = "$",
) -> list[str]:
    """Pure-Python Draft 2020-12 subset validator used when jsonschema is unavailable."""
    errors: list[str] = []

    if "$ref" in schema:
        ref = schema["$ref"]
        if ref.startswith("#/$defs/"):
            def_name = ref.split("/", 2)[2]
            target = root_schema.get("$defs", {}).get(def_name)
            if target is None:
                return [f"{path}: Unresolved $ref '{ref}'"]
            return _validate_node(instance, target, root_schema, path)

    if "const" in schema and instance != schema["const"]:
        errors.append(f"{path}: Expected constant {schema['const']!r}, got {instance!r}")

    if "enum" in schema and instance not in schema["enum"]:
        errors.append(f"{path}: Value {instance!r} not in enum {schema['enum']!r}")

    if "type" in schema:
        allowed_types = schema["type"] if isinstance(schema["type"], list) else [schema["type"]]
        if not any(_matches_json_type(instance, t) for t in allowed_types):
            errors.append(f"{path}: Expected type {allowed_types}, got {type(instance).__name__}")
            return errors

    if isinstance(instance, str):
        min_len = schema.get("minLength")
        if min_len is not None and len(instance) < min_len:
            errors.append(f"{path}: String length {len(instance)} < minLength {min_len}")

    if isinstance(instance, (int, float)) and not isinstance(instance, bool):
        minimum = schema.get("minimum")
        maximum = schema.get("maximum")
        if minimum is not None and instance < minimum:
            errors.append(f"{path}: Value {instance} < minimum {minimum}")
        if maximum is not None and instance > maximum:
            errors.append(f"{path}: Value {instance} > maximum {maximum}")

    if isinstance(instance, list):
        min_items = schema.get("minItems")
        if min_items is not None and len(instance) < min_items:
            errors.append(f"{path}: Array length {len(instance)} < minItems {min_items}")
        item_schema = schema.get("items")
        if isinstance(item_schema, dict):
            for idx, item in enumerate(instance):
                errors.extend(_validate_node(item, item_schema, root_schema, f"{path}[{idx}]"))

    if isinstance(instance, dict):
        required = schema.get("required", [])
        for req_key in required:
            if req_key not in instance:
                errors.append(f"{path}: Missing required property '{req_key}'")

        props = schema.get("properties", {})
        if schema.get("additionalProperties") is False:
            extra_keys = sorted(set(instance.keys()) - set(props.keys()))
            for key in extra_keys:
                errors.append(f"{path}: Additional property '{key}' is not allowed")

        for key, val in instance.items():
            if key in props:
                errors.extend(_validate_node(val, props[key], root_schema, f"{path}.{key}"))

    return errors


def validate_schema(
    payload: dict[str, Any],
    stage_def: str,
    schema_path: Path = DEFAULT_SCHEMA_PATH,
) -> tuple[bool, list[str]]:
    """Validate payload against a named definition in prompts/schemas/contracts.json."""
    contracts = load_contracts(schema_path)
    defs = contracts.get("$defs", {})
    if stage_def not in defs:
        return False, [f"Unknown schema definition: {stage_def}"]

    if jsonschema is not None:
        sub_schema = {
            "$schema": contracts.get("$schema", "https://json-schema.org/draft/2020-12/schema"),
            "$defs": defs,
            "$ref": f"#/$defs/{stage_def}",
        }
        validator = jsonschema.Draft202012Validator(sub_schema)
        errs = [
            f"{'.'.join(str(p) for p in err.path) or '$'}: {err.message}"
            for err in sorted(validator.iter_errors(payload), key=lambda e: list(e.path))
        ]
        return len(errs) == 0, errs

    errs = _validate_node(payload, defs[stage_def], contracts, "$")
    return len(errs) == 0, errs


def tokenize_words(text: str) -> list[str]:
    """Normalize text into lowercase alphanumeric tokens for deterministic n-gram matching."""
    return re.findall(r"[a-z0-9]+", text.lower())


def build_ngrams(tokens: list[str], n: int = 4) -> set[tuple[str, ...]]:
    """Construct the set of contiguous n-grams from a token list."""
    if len(tokens) < n:
        return set()
    return {tuple(tokens[i : i + n]) for i in range(len(tokens) - n + 1)}


def compute_4gram_overlap(draft_text: str, reference_texts: list[str]) -> dict[str, float]:
    """Compute exact 4-gram containment and Jaccard overlap percentages against reference texts."""
    draft_grams = build_ngrams(tokenize_words(draft_text), n=4)
    ref_grams: set[tuple[str, ...]] = set()
    for ref in reference_texts:
        ref_grams.update(build_ngrams(tokenize_words(ref), n=4))

    if not draft_grams or not ref_grams:
        return {
            "containment_pct": 0.0,
            "jaccard_pct": 0.0,
            "max_overlap_pct": 0.0,
            "shared_4grams": 0,
            "draft_4grams": len(draft_grams),
        }

    shared = draft_grams & ref_grams
    union = draft_grams | ref_grams
    containment_pct = round((len(shared) / len(draft_grams)) * 100.0, 2)
    jaccard_pct = round((len(shared) / len(union)) * 100.0, 2)
    return {
        "containment_pct": containment_pct,
        "jaccard_pct": jaccard_pct,
        "max_overlap_pct": max(containment_pct, jaccard_pct),
        "shared_4grams": len(shared),
        "draft_4grams": len(draft_grams),
    }


def validate_gate1(
    voice_profile: dict[str, Any],
    schema_path: Path = DEFAULT_SCHEMA_PATH,
) -> GateResult:
    """Validate Stage 1 voice_profile.json schema and range consistency."""
    ok, errors = validate_schema(voice_profile, "Stage1Output", schema_path)
    if ok:
        sl = voice_profile["sentence_length_range"]
        if sl["min"] > sl["max"]:
            errors.append(f"sentence_length_range min ({sl['min']}) > max ({sl['max']})")
        rl = voice_profile["reading_level"]
        if rl["min"] > rl["max"]:
            errors.append(f"reading_level min ({rl['min']}) > max ({rl['max']})")
    return GateResult("Gate 1 (Voice Profile)", len(errors) == 0, errors)


def validate_gate2(
    draft_payload: dict[str, Any],
    voice_profile: dict[str, Any],
    schema_path: Path = DEFAULT_SCHEMA_PATH,
) -> GateResult:
    """Validate Stage 2 schema, banned terms, emoji policy, word count, and sentence length bounds."""
    ok, errors = validate_schema(draft_payload, "Stage2Output", schema_path)
    metrics: dict[str, Any] = {}
    if not ok:
        return GateResult("Gate 2 (Draft & Claims)", False, errors, metrics)

    draft_text = draft_payload["draft_text"]
    actual_word_count = len(draft_text.split())
    metrics["actual_word_count"] = actual_word_count
    if actual_word_count != draft_payload["word_count"]:
        errors.append(
            f"word_count mismatch: payload={draft_payload['word_count']} vs actual={actual_word_count}"
        )

    lowered = draft_text.lower()
    banned_hits = [
        term
        for term in voice_profile.get("banned_terms", [])
        if re.search(rf"(?<!\w){re.escape(term.lower())}(?!\w)", lowered)
    ]
    metrics["banned_hits"] = banned_hits
    if banned_hits:
        errors.append(f"Banned terms detected in draft_text: {banned_hits}")

    emojis_found = EMOJI_PATTERN.findall(draft_text)
    policy_key = CHANNEL_TO_POLICY_KEY[draft_payload["channel"]]
    max_emojis = voice_profile["emoji_policy"][policy_key]
    metrics["emoji_count"] = len(emojis_found)
    if len(emojis_found) > max_emojis:
        errors.append(
            f"Emoji count {len(emojis_found)} exceeds policy ({max_emojis}) for {draft_payload['channel']}"
        )

    sentences = [s.strip() for s in re.split(r"(?<=[.!?])\s+", draft_text.strip()) if s.strip()]
    avg_sentence_words = round(actual_word_count / max(1, len(sentences)), 2)
    metrics["avg_sentence_words"] = avg_sentence_words
    sl_range = voice_profile["sentence_length_range"]
    if not (sl_range["min"] <= avg_sentence_words <= sl_range["max"]):
        errors.append(
            f"Average sentence length {avg_sentence_words} outside [{sl_range['min']}, {sl_range['max']}]"
        )

    return GateResult("Gate 2 (Draft & Claims)", len(errors) == 0, errors, metrics)


def validate_gate3(
    verification_report: dict[str, Any],
    draft_text: str | None = None,
    reference_texts: list[str] | None = None,
    schema_path: Path = DEFAULT_SCHEMA_PATH,
) -> GateResult:
    """Validate Stage 3 schema, 3-tier hard-block rules, and <15% deterministic 4-gram originality."""
    ok, errors = validate_schema(verification_report, "Stage3Output", schema_path)
    metrics: dict[str, Any] = {}
    if not ok:
        return GateResult("Gate 3 (Verification & Originality)", False, errors, metrics)

    for claim in verification_report["claim_audit"]:
        cid = claim["claim_id"]
        tier = claim["claim_tier"]
        verdict = claim["verdict"]
        action = claim["action"]
        url = claim["public_source_url"]

        if tier == "Tier_3_Ungrounded":
            errors.append(f"{cid}: Hard-block triggered by Tier_3_Ungrounded extrapolation")
        if verdict == "Wrong":
            errors.append(f"{cid}: Verification verdict is 'Wrong'")
        if action == "HARD_BLOCK":
            errors.append(f"{cid}: Claim action is HARD_BLOCK")
        if tier == "Tier_1_Public" and verdict == "Correct" and not url:
            errors.append(f"{cid}: Tier_1_Public marked Correct without public_source_url")
        if tier == "Tier_2_Brief_Fictional" and not claim["brief_match"]:
            errors.append(f"{cid}: Tier_2_Brief_Fictional has brief_match=false")

    orig = verification_report["originality_check"]
    metrics["reported_4gram_overlap_pct"] = orig["max_4gram_overlap_pct"]
    if orig["max_4gram_overlap_pct"] >= 15.0:
        errors.append(
            f"Reported 4-gram overlap {orig['max_4gram_overlap_pct']}% >= 15.0% threshold"
        )
    if not orig["originality_pass"]:
        errors.append("originality_check.originality_pass is false")
    if orig["trademark_or_slogan_flags"]:
        errors.append(f"Trademark/slogan flags present: {orig['trademark_or_slogan_flags']}")
    if verification_report["license_flags"]:
        errors.append(f"License flags present: {verification_report['license_flags']}")

    if draft_text is not None and reference_texts is not None:
        overlap_metrics = compute_4gram_overlap(draft_text, reference_texts)
        metrics["computed_4gram"] = overlap_metrics
        if overlap_metrics["max_overlap_pct"] >= 15.0:
            errors.append(
                f"Computed deterministic 4-gram overlap {overlap_metrics['max_overlap_pct']}% >= 15.0% threshold "
                f"(containment={overlap_metrics['containment_pct']}%, jaccard={overlap_metrics['jaccard_pct']}%)"
            )

    if verification_report["gate_status"] != "PASS" and not errors:
        errors.append(f"gate_status is '{verification_report['gate_status']}', expected 'PASS'")

    return GateResult("Gate 3 (Verification & Originality)", len(errors) == 0, errors, metrics)


def validate_gate4(
    final_package: dict[str, Any],
    voice_profile: dict[str, Any],
    schema_path: Path = DEFAULT_SCHEMA_PATH,
) -> GateResult:
    """Validate Stage 4 schema, verbatim AI disclosure line, and mandatory HITL lock."""
    ok, errors = validate_schema(final_package, "Stage4Output", schema_path)
    if not ok:
        return GateResult("Gate 4 (Disclosure & HITL)", False, errors)

    expected_disclosure = voice_profile["mandatory_disclosure_line"]
    if final_package["disclosure_line"] != expected_disclosure:
        errors.append("disclosure_line does not match voice_profile.mandatory_disclosure_line verbatim")
    if expected_disclosure not in final_package["final_copy"]:
        errors.append("mandatory_disclosure_line missing from final_copy")
    if final_package["approval_status"] != "PENDING_MANAGER_HITL":
        errors.append(f"approval_status must be PENDING_MANAGER_HITL, got {final_package['approval_status']}")

    return GateResult("Gate 4 (Disclosure & HITL)", len(errors) == 0, errors)


def run_self_test() -> int:
    """Run passing and failing payload checks across Gates 1-4 and print a diagnostic report."""
    sample_voice = {
        "client_id": "CLIENT_01",
        "brand_name": "VoltPulse Media",
        "tone_descriptors": ["analytical", "concise", "standards-grounded", "pragmatic"],
        "sentence_length_range": {"min": 10, "max": 22},
        "reading_level": {"metric": "Flesch-Kincaid Grade", "min": 10, "max": 12},
        "emoji_policy": {"linkedin": 0, "x_twitter": 0, "newsletter": 0, "product_blurb": 0},
        "banned_terms": ["game-changer", "revolutionize", "delve", "cutting-edge", "seamless"],
        "structural_cadence": ["Hook", "Core Fact", "So-What", "CTA"],
        "mandatory_disclosure_line": (
            "Disclosure: This content was drafted with AI assistance under StoryStack editorial "
            "supervision for VoltPulse Media and human-verified prior to publication (ASCI SGC 2026)."
        ),
    }

    draft_text = (
        "Memory bandwidth often stalls edge vision models long before compute cores saturate. "
        "The JEDEC JESD209-5B LPDDR5X standard supports data rates up to 8533 MT/s per pin for compact systems. "
        "Bengaluru-based NandiSilicon paired this dual-channel memory subsystem with its Nandi-E2 module, "
        "reporting 18W sustained board draw during INT8 vision inference. "
        "Hardware founders building industrial inspection cameras gain higher throughput without moving to "
        "power-hungry discrete GPUs. Review NandiSilicon's thermal datasheet and tell us your memory budget below."
    )
    sample_draft = {
        "piece_id": "VP_LI_001",
        "client_id": "CLIENT_01",
        "channel": "LinkedIn",
        "draft_text": draft_text,
        "word_count": len(draft_text.split()),
        "atomic_claims": [
            {
                "claim_id": "CLM_001",
                "claim_text": "The JEDEC JESD209-5B LPDDR5X standard supports data rates up to 8533 MT/s per pin.",
                "claimed_source_type": "public_tech_standard",
            },
            {
                "claim_id": "CLM_002",
                "claim_text": "Bengaluru-based NandiSilicon built the Nandi-E2 module with dual-channel LPDDR5X.",
                "claimed_source_type": "client_brief",
            },
        ],
    }

    reference_texts = [
        "Gen5 NVMe drives promise massive throughput, yet uncooled M.2 modules throttle within ninety seconds.",
        "NandiSilicon announced the Nandi-E2 SoC in Bengaluru.",
    ]

    sample_report = {
        "piece_id": "VP_LI_001",
        "claim_audit": [
            {
                "claim_id": "CLM_001",
                "claim_text": "The JEDEC JESD209-5B LPDDR5X standard supports data rates up to 8533 MT/s per pin.",
                "claim_tier": "Tier_1_Public",
                "verdict": "Correct",
                "public_source_url": "https://www.jedec.org/standards-documents/docs/jesd209-5b",
                "brief_match": True,
                "action": "RETAIN",
                "rationale": "Verified against JEDEC JESD209-5B public standard.",
            },
            {
                "claim_id": "CLM_002",
                "claim_text": "Bengaluru-based NandiSilicon built the Nandi-E2 module with dual-channel LPDDR5X.",
                "claim_tier": "Tier_2_Brief_Fictional",
                "verdict": "Unverifiable",
                "public_source_url": None,
                "brief_match": True,
                "action": "RETAIN",
                "rationale": "Explicitly present in internal client brief.",
            },
        ],
        "originality_check": {
            "max_4gram_overlap_pct": 0.0,
            "trademark_or_slogan_flags": [],
            "originality_pass": True,
        },
        "license_flags": [],
        "gate_status": "PASS",
    }

    sample_package = {
        "piece_id": "VP_LI_001",
        "client_id": "CLIENT_01",
        "channel": "LinkedIn",
        "final_copy": f"{draft_text}\n\n{sample_voice['mandatory_disclosure_line']}",
        "disclosure_line": sample_voice["mandatory_disclosure_line"],
        "unverifiable_claims_summary": [
            {
                "claim_id": "CLM_002",
                "claim_text": "Bengaluru-based NandiSilicon built the Nandi-E2 module with dual-channel LPDDR5X.",
                "claim_tier": "Tier_2_Brief_Fictional",
                "status": "Unverifiable (Public) / Verified (Internal Brief)",
            }
        ],
        "originality_score_pct": 0.0,
        "approval_status": "PENDING_MANAGER_HITL",
    }

    # Failing variants
    bad_voice = {**sample_voice, "extra_field": "disallowed"}
    bad_draft_banned = {
        **sample_draft,
        "draft_text": draft_text.replace("higher throughput", "game-changer performance"),
    }
    bad_draft_banned["word_count"] = len(bad_draft_banned["draft_text"].split())

    bad_draft_emoji = {
        **sample_draft,
        "draft_text": draft_text + " 🚀",
    }
    bad_draft_emoji["word_count"] = len(bad_draft_emoji["draft_text"].split())

    bad_report_tier3 = {
        **sample_report,
        "claim_audit": [
            *sample_report["claim_audit"],
            {
                "claim_id": "CLM_003",
                "claim_text": "NandiSilicon will cut Indian fab costs by 42% in 2027.",
                "claim_tier": "Tier_3_Ungrounded",
                "verdict": "Unverifiable",
                "public_source_url": None,
                "brief_match": False,
                "action": "HARD_BLOCK",
                "rationale": "Absent from brief and public sources.",
            },
        ],
    }

    bad_report_wrong = {
        **sample_report,
        "claim_audit": [
            {
                **sample_report["claim_audit"][0],
                "verdict": "Wrong",
                "action": "REVISE",
                "rationale": "Contradicts JEDEC spec.",
            }
        ],
    }

    copied_ref = [
        "Memory bandwidth often stalls edge vision models long before compute cores saturate. "
        "The JEDEC JESD209-5B LPDDR5X standard supports data rates up to 8533 MT/s per pin."
    ]

    bad_package_disclosure = {
        **sample_package,
        "final_copy": draft_text,
    }
    bad_package_approval = {
        **sample_package,
        "approval_status": "APPROVED",
    }

    test_cases: list[tuple[str, bool, GateResult]] = [
        ("T01 Gate 1 Valid Voice Profile", True, validate_gate1(sample_voice)),
        ("T02 Gate 1 Fail Extra Property", False, validate_gate1(bad_voice)),
        ("T03 Gate 2 Valid Draft & Claims", True, validate_gate2(sample_draft, sample_voice)),
        ("T04 Gate 2 Fail Banned Cliché", False, validate_gate2(bad_draft_banned, sample_voice)),
        ("T05 Gate 2 Fail Emoji Policy", False, validate_gate2(bad_draft_emoji, sample_voice)),
        (
            "T06 Gate 3 Valid Verification & <15% 4-Gram",
            True,
            validate_gate3(sample_report, draft_text=draft_text, reference_texts=reference_texts),
        ),
        ("T07 Gate 3 Fail Tier_3_Ungrounded Hard Block", False, validate_gate3(bad_report_tier3)),
        ("T08 Gate 3 Fail Verdict Wrong", False, validate_gate3(bad_report_wrong)),
        (
            "T09 Gate 3 Fail >=15% 4-Gram Overlap",
            False,
            validate_gate3(sample_report, draft_text=draft_text, reference_texts=copied_ref),
        ),
        ("T10 Gate 4 Valid Final Package", True, validate_gate4(sample_package, sample_voice)),
        ("T11 Gate 4 Fail Stripped Disclosure", False, validate_gate4(bad_package_disclosure, sample_voice)),
        ("T12 Gate 4 Fail Premature APPROVED", False, validate_gate4(bad_package_approval, sample_voice)),
    ]

    all_ok = True
    print("=== StoryStack Gate Validator Self-Test Report ===")
    for label, expected_pass, result in test_cases:
        matched = result.passed == expected_pass
        if not matched:
            all_ok = False
        status_str = "OK" if matched else "UNEXPECTED"
        outcome = "PASS" if result.passed else "FAIL"
        expected_str = "PASS" if expected_pass else "FAIL"
        print(f"[{status_str}] {label} -> observed={outcome} (expected={expected_str})")
        if result.metrics:
            print(f"       metrics: {json.dumps(result.metrics)}")
        if result.errors:
            print(f"       errors : {result.errors}")

    print("================================================")
    print(f"Summary: {len(test_cases)} tests executed | Overall: {'ALL PASSED' if all_ok else 'FAILED'}")
    return 0 if all_ok else 1


def main() -> int:
    parser = argparse.ArgumentParser(description="StoryStack Variant C Gate & Originality Validator")
    parser.add_argument("--self-test", action="store_true", help="Run built-in Gate 1-4 pass/fail self-tests")
    parser.add_argument("--stage", choices=["1", "2", "3", "4"], help="Validate a JSON payload for stage 1-4")
    parser.add_argument("--payload", type=Path, help="Path to stage JSON payload")
    parser.add_argument("--voice", type=Path, help="Path to Stage 1 voice_profile.json (required for stages 2 and 4)")
    parser.add_argument("--refs", nargs="*", type=Path, help="Optional reference text/JSON files for Gate 3 4-gram check")
    args = parser.parse_args()

    if args.self_test:
        return run_self_test()

    if not args.stage or not args.payload:
        parser.error("Provide --self-test or both --stage and --payload")

    payload = json.loads(args.payload.read_text(encoding="utf-8"))
    if args.stage == "1":
        res = validate_gate1(payload)
    elif args.stage == "2":
        if not args.voice:
            parser.error("--voice is required for stage 2")
        voice = json.loads(args.voice.read_text(encoding="utf-8"))
        res = validate_gate2(payload, voice)
    elif args.stage == "3":
        ref_texts = [p.read_text(encoding="utf-8") for p in (args.refs or [])]
        res = validate_gate3(payload, reference_texts=ref_texts if ref_texts else None)
    else:
        if not args.voice:
            parser.error("--voice is required for stage 4")
        voice = json.loads(args.voice.read_text(encoding="utf-8"))
        res = validate_gate4(payload, voice)

    print(json.dumps({"gate": res.gate_name, "passed": res.passed, "errors": res.errors, "metrics": res.metrics}, indent=2))
    return 0 if res.passed else 1


if __name__ == "__main__":
    sys.exit(main())
