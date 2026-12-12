/**
 * Centralized plain-English label dictionary for StoryStack (Variant C).
 * Preserves raw technical identifiers in tooltips for audit traceability.
 */

export const LABEL_MAP = {
  PENDING_MANAGER_HITL: {
    label: "Needs Manager Approval",
    tooltip: "Raw status: PENDING_MANAGER_HITL",
  },
  APPROVED: {
    label: "Approved",
    tooltip: "Raw status: APPROVED",
  },
  REJECTED: {
    label: "Needs Revision",
    tooltip: "Raw status: REJECTED",
  },
  PASS: {
    label: "Passed",
    tooltip: "Raw gate status: PASS",
  },
  FAIL: {
    label: "Blocked",
    tooltip: "Raw gate status: FAIL",
  },
  RETRY_STAGE_2: {
    label: "Blocked",
    tooltip: "Raw gate outcome: RETRY_STAGE_2 (returned for rewrite)",
  },
  ESCALATE_HUMAN: {
    label: "Blocked",
    tooltip: "Raw gate outcome: ESCALATE_HUMAN (sent to Editor Escalation)",
  },
  FAIL_GATE2_GATE4: {
    label: "Blocked",
    tooltip: "Raw gate outcome: FAIL_GATE2_GATE4 (brand rule & disclosure block)",
  },
  Compliant: {
    label: "Compliant",
    tooltip: "Exceeds ASCI Sept 29, 2026 SGC guidelines",
  },
  Product_Blurb: {
    label: "Product Blurb",
    tooltip: "Channel ID: Product_Blurb",
  },
  PASS_BRIEF_GROUNDED: {
    label: "Verified (Client Brief)",
    tooltip: "Publicly unverifiable fictional fact verified against client brief",
  },
  Tier_1_Public: {
    label: "Public Tech Fact",
    tooltip: "Verifiable against public technical standards",
  },
  Tier_2_Brief_Fictional: {
    label: "Client Brief Fact",
    tooltip: "Fictional client detail verified in brief",
  },
  Tier_3_Ungrounded: {
    label: "Unverified / Blocked",
    tooltip: "Absent in both public web and client brief — hard-blocked",
  },
  Partly_Correct: {
    label: "Partially Accurate",
    tooltip: "Raw verdict: Partly_Correct",
  },
  "HOTL + HITL": {
    label: "Auto-Check + Human Sign-Off",
    tooltip:
      "Human-on-the-Loop automated checks + mandatory Human-in-the-Loop sign-off",
  },
};

export function getLabelInfo(rawKey) {
  const key = String(rawKey || "").trim();
  if (LABEL_MAP[key]) {
    return LABEL_MAP[key];
  }
  return { label: key, tooltip: "" };
}

export function formatLabel(rawKey) {
  return getLabelInfo(rawKey).label;
}
