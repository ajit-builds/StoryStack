import React from "react";

const TONE_CLASSES = {
  pass: "bg-[#052E16] text-[#4ADE80] border-[#166534]",
  pending: "bg-[#422006] text-[#FBBF24] border-[#854D0E]",
  fail: "bg-[#450A0A] text-[#F87171] border-[#991B1B]",
  neutral: "bg-[#18181B] text-[#A1A1AA] border-[#27272A]",
};

export function resolveStatusTone(value) {
  const v = String(value || "").trim();
  if (
    [
      "PASS",
      "Pass",
      "Correct",
      "APPROVED",
      "RETAIN",
      "True",
      "true",
      "Yes",
      "Tier_1_Public",
      "✓ Valid",
      "✓ Match",
      "✓ Present",
      "Verified (Client Brief)",
      "Public Tech Fact",
      "Approved",
      "Passed",
      "Compliant",
    ].includes(v)
  ) {
    return "pass";
  }
  if (
    [
      "PENDING_MANAGER_HITL",
      "PASS_BRIEF_GROUNDED",
      "Partly_Correct",
      "REVISE",
      "CONDITIONAL GO",
      "Tier_2_Brief_Fictional",
      "Needs Manager Approval",
      "Client Brief Fact",
      "Partially Accurate",
    ].includes(v)
  ) {
    return "pending";
  }
  if (
    [
      "FAIL",
      "Fail",
      "Wrong",
      "HARD_BLOCK",
      "REJECTED",
      "RETRY_STAGE_2",
      "ESCALATE_HUMAN",
      "FAIL_GATE2_GATE4",
      "Tier_3_Ungrounded",
      "False",
      "false",
      "✗ Drift",
      "✗ Mismatch",
      "✗ Missing",
      "Unverified / Blocked",
      "Needs Revision",
      "Blocked",
    ].includes(v)
  ) {
    return "fail";
  }
  if (v === "Unverifiable") {
    return "pending";
  }
  if (v === "BYPASSED" || v === "Bypassed" || v === "OPTIONAL") {
    return "neutral";
  }
  return "neutral";
}

export default function StatusBadge({ label, tone, tooltip }) {
  const resolved = tone || resolveStatusTone(label);
  const cls = TONE_CLASSES[resolved] || TONE_CLASSES.neutral;
  return (
    <span
      title={tooltip || undefined}
      className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-mono font-medium border whitespace-nowrap ${cls}`}
    >
      {label}
    </span>
  );
}
