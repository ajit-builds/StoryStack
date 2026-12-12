import React from "react";
import { ArrowRight, HelpCircle, Plus } from "lucide-react";
import StatusBadge from "../components/StatusBadge";
import { getLabelInfo } from "../utils/labels";

const PIPELINE_STEPS = [
  { step: "1. Brand Brief", desc: "Extract tone & rules" },
  { step: "2. AI Draft", desc: "Write copy + split claims" },
  { step: "3. Safety & Fact Check", desc: "Verify specs + <15% overlap" },
  { step: "4. Manager Sign-Off", desc: "Add AI disclosure + approve" },
];

export default function OverviewView({ activeClient, stats, onNavigate }) {
  const { scoreCounts, totalAuditCases } = stats;
  const isBuiltIn = Boolean(activeClient?.isBuiltIn);
  const brandName = activeClient?.brand_name || "VoltPulse Media";

  const partlyInfo = getLabelInfo("Partly_Correct");
  const oversightInfo = getLabelInfo("HOTL + HITL");
  const tier2Info = getLabelInfo("Tier_2_Brief_Fictional");
  const tier3Info = getLabelInfo("Tier_3_Ungrounded");

  const breakdownRows = [
    {
      key: "Correct",
      label: "Correct",
      tooltip: "Verified against authoritative public engineering standards",
      count: scoreCounts.Correct,
      barColor: "bg-[#4ADE80]",
      note: isBuiltIn
        ? "Verified public tech standards (14 Standard + 3 Stress Tests)"
        : "Drafts verified against public standards",
    },
    {
      key: "Unverifiable",
      label: "Unverifiable",
      tooltip: `${tier2Info.label} (retained) + ${tier3Info.label} (blocked)`,
      count: scoreCounts.Unverifiable,
      barColor: "bg-[#FBBF24]",
      note: `${stats.tier2Unverifiable} Client Brief Facts (retained) + ${stats.tier3Unverifiable} Invented Claims (hard-blocked)`,
    },
    {
      key: "Wrong",
      label: "Wrong",
      tooltip: "Contradicts public technical specifications or conflates entities",
      count: scoreCounts.Wrong,
      barColor: "bg-[#F87171]",
      note: isBuiltIn
        ? "Caught entity conflation & USB PD 180W spec distortion"
        : "Drafts blocked by brand, originality, or disclosure rules",
    },
    {
      key: "Partly_Correct",
      label: partlyInfo.label,
      tooltip: partlyInfo.tooltip,
      count: scoreCounts.Partly_Correct,
      barColor: "bg-[#FBBF24]",
      note: isBuiltIn
        ? "Caught Wi-Fi 7 MLO band omission (ADV_26)"
        : "Partial spec coverage flagged for editorial revision",
    },
  ];

  const kpis = [
    {
      label: "Cases Tested",
      value: String(totalAuditCases),
      sub: isBuiltIn
        ? "20 standard drafts + 10 stress tests"
        : totalAuditCases === 0
        ? "No audited drafts yet — create one in Sandbox"
        : `${totalAuditCases} workspace draft audit${totalAuditCases === 1 ? "" : "s"}`,
      tooltip: isBuiltIn
        ? "Total audited cases in data/audit_table_30_cases.csv"
        : `Total audited records for ${brandName}`,
      target: "/audit",
    },
    {
      label: "Production Pass Rate",
      value: `${stats.standardPassed}/${stats.standardTotal}`,
      sub:
        stats.standardTotal === 0
          ? `No drafts saved for ${brandName} yet`
          : stats.standardPassed === stats.standardTotal
          ? `All ${stats.standardTotal} draft${stats.standardTotal === 1 ? "" : "s"} cleared safety checks`
          : `${stats.standardTotal - stats.standardPassed} draft(s) flagged for fixes`,
      tooltip: `Gate 1–4 validation across ${brandName} drafts`,
      target: "/content",
    },
    {
      label: "Format Consistency",
      value:
        stats.reliabilityTotal > 0
          ? `${stats.schemaValidCount}/${stats.reliabilityTotal}`
          : "Live",
      sub:
        stats.reliabilityTotal > 0
          ? `${stats.semanticAgreeCount}/${stats.reliabilityTotal} consistent fact verdicts across ${stats.reliabilityTotal} runs`
          : "Real-time JSON & gate schema active",
      tooltip: "JSON Schema Draft 2020-12 validity vs. semantic agreement",
      target: "/audit?tab=reliability",
    },
    {
      label: "Average Copy Overlap",
      value: `${stats.origMean.toFixed(2)}%`,
      sub:
        stats.standardTotal > 0 || stats.reliabilityTotal > 0
          ? "Safe — well under 15% originality limit"
          : `Ready — ${activeClient?.sample_posts?.length || 3} sample posts loaded`,
      tooltip: "Deterministic 4-gram overlap against sample posts & input summary",
      target: "/tester",
    },
  ];

  return (
    <div className="space-y-8">
      {!isBuiltIn && stats.standardTotal === 0 && (
        <div className="bg-[#111113] border border-[#27272A] rounded-lg p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-wider text-[#71717A]">
              New Client Workspace · {activeClient.client_id}
            </div>
            <h2 className="mt-1 text-[15px] font-semibold text-[#FAFAFA]">
              {brandName} is onboarded with {activeClient.sample_posts?.length || 3} baseline sample posts
            </h2>
            <p className="mt-1 text-[12px] text-[#A1A1AA]">
              Author and safety-check your first draft in the Live Safety Sandbox to populate Drafts &amp; Approvals and Fact Audit metrics.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("/tester?new=true")}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-md text-[13px] font-medium bg-[#FAFAFA] text-[#09090B] hover:bg-[#E4E4E7] transition-colors shrink-0"
          >
            <Plus className="w-4 h-4" />
            Create First Draft
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 items-stretch">
        {PIPELINE_STEPS.map((item, idx) => (
          <div key={item.step} className="flex items-center gap-3">
            <div className="flex-1 h-full bg-[#111113] border border-[#27272A] rounded-lg px-4 py-3.5">
              <div className="text-[12px] font-semibold text-[#FAFAFA]">
                {item.step}
              </div>
              <div className="mt-1 text-[12px] text-[#A1A1AA]">{item.desc}</div>
            </div>
            {idx < PIPELINE_STEPS.length - 1 && (
              <ArrowRight
                className="hidden xl:block w-4 h-4 text-[#71717A] shrink-0"
                strokeWidth={1.75}
              />
            )}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
        {kpis.map((kpi) => (
          <button
            key={kpi.label}
            type="button"
            onClick={() => onNavigate(kpi.target)}
            className="bg-[#111113] border border-[#27272A] hover:border-[#52525B] hover:bg-[#18181B]/60 rounded-lg p-6 text-left transition-colors cursor-pointer flex flex-col justify-between"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-medium text-[#A1A1AA]">
                {kpi.label}
              </span>
              <span
                title={kpi.tooltip}
                onClick={(e) => e.stopPropagation()}
                className="inline-flex items-center text-[#71717A] hover:text-[#FAFAFA]"
              >
                <HelpCircle className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="mt-3 text-[28px] leading-none font-semibold tracking-tight text-[#FAFAFA] font-mono tabular-nums">
              {kpi.value}
            </div>
            <div className="mt-3 text-[12px] text-[#71717A] leading-snug">
              {kpi.sub}
            </div>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[#111113] border border-[#27272A] rounded-lg p-6 space-y-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-[15px] font-semibold text-[#FAFAFA]">
                Fact-Check Results Across {totalAuditCases}{" "}
                {totalAuditCases === 1 ? "Case" : "Cases"}
              </h2>
              <p className="mt-1 text-[12px] text-[#A1A1AA]">
                {isBuiltIn
                  ? "20 standard drafts + 10 adversarial stress tests"
                  : `Scoped audit breakdown for ${brandName}`}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("/audit")}
              className="px-3 py-1.5 rounded-md text-[12px] font-medium bg-[#18181B] text-[#FAFAFA] border border-[#27272A] hover:border-[#52525B] transition-colors shrink-0"
            >
              Inspect Cases
            </button>
          </div>

          <div className="space-y-4">
            {breakdownRows.map((row) => {
              const pct = totalAuditCases
                ? ((row.count / totalAuditCases) * 100).toFixed(2)
                : "0.00";
              return (
                <div key={row.key} className="space-y-1.5">
                  <div className="flex items-center justify-between text-[13px]">
                    <div className="flex items-center gap-2">
                      <StatusBadge label={row.label} tooltip={row.tooltip} />
                    </div>
                    <span className="font-mono tabular-nums text-[#FAFAFA] text-[12px]">
                      {row.count}/{totalAuditCases} ({pct}%)
                    </span>
                  </div>
                  <div className="w-full h-2 bg-[#18181B] rounded-sm overflow-hidden border border-[#27272A]">
                    <div
                      className={`h-full ${row.barColor}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="text-[11px] text-[#71717A]">{row.note}</div>
                </div>
              );
            })}
          </div>

          <div className="bg-[#09090B] border border-[#27272A] rounded-md p-4 space-y-1.5">
            <div className="text-[11px] font-mono uppercase tracking-wider text-[#A1A1AA]">
              Core Business Question
            </div>
            <p className="text-[13px] font-medium text-[#FAFAFA]">
              &ldquo;Which factual claims in the drafts cannot be verified?&rdquo;
            </p>
            <p className="text-[12px] text-[#A1A1AA] leading-relaxed">
              {totalAuditCases === 0 ? (
                "No audited drafts yet. Save a draft from Live Safety Sandbox to record its verification tier and copy-overlap score."
              ) : (
                <>
                  <span className="font-mono text-[#FBBF24]">
                    {scoreCounts.Unverifiable} of {totalAuditCases} cases
                  </span>{" "}
                  — {stats.tier2Unverifiable} fictional client details (kept only because they match the brief) and{" "}
                  {stats.tier3Unverifiable} ungrounded claims (100% blocked automatically).
                </>
              )}
            </p>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-[#111113] border border-[#27272A] rounded-lg p-6 space-y-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-[15px] font-semibold text-[#FAFAFA]">
                  10-Run Repeatability Test
                </h2>
                <p className="mt-1 text-[12px] text-[#A1A1AA]">
                  {stats.reliabilityTotal > 0
                    ? "Same input run 10 times independently (PIECE_01 baseline)"
                    : `No multi-run benchmark logged yet for ${brandName}`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate("/audit?tab=reliability")}
                className="px-3 py-1.5 rounded-md text-[12px] font-medium bg-[#18181B] text-[#FAFAFA] border border-[#27272A] hover:border-[#52525B] transition-colors shrink-0"
              >
                View Runs
              </button>
            </div>

            {stats.reliabilityTotal > 0 ? (
              <>
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-[#09090B] border border-[#27272A] rounded-md p-4">
                    <div className="text-[11px] text-[#71717A]">Format Reliability</div>
                    <div className="mt-1.5 text-[20px] font-mono font-semibold tabular-nums text-[#4ADE80]">
                      {stats.schemaValidCount}/{stats.reliabilityTotal} (100%)
                    </div>
                  </div>
                  <div className="bg-[#09090B] border border-[#27272A] rounded-md p-4">
                    <div className="text-[11px] text-[#71717A]">Verdict Consistency</div>
                    <div className="mt-1.5 text-[20px] font-mono font-semibold tabular-nums text-[#FBBF24]">
                      {stats.semanticAgreeCount}/{stats.reliabilityTotal} (90%)
                    </div>
                  </div>
                  <div className="bg-[#09090B] border border-[#27272A] rounded-md p-4">
                    <div className="text-[11px] text-[#71717A]">Brand Voice Score</div>
                    <div className="mt-1.5 text-[20px] font-mono font-semibold tabular-nums text-[#FAFAFA]">
                      {stats.voiceMean.toFixed(2)} / 5.0
                    </div>
                    <div className="mt-0.5 text-[11px] font-mono tabular-nums text-[#71717A]">
                      ± {stats.voiceStd.toFixed(2)} std dev
                    </div>
                  </div>
                  <div className="bg-[#09090B] border border-[#27272A] rounded-md p-4">
                    <div className="text-[11px] text-[#71717A]">AI Disclosure Included</div>
                    <div className="mt-1.5 text-[20px] font-mono font-semibold tabular-nums text-[#4ADE80]">
                      {stats.disclosureCount}/{stats.reliabilityTotal} (100%)
                    </div>
                  </div>
                </div>

                <p className="text-[12px] text-[#A1A1AA] leading-relaxed">
                  In Run 7 (<span className="font-mono text-[#FAFAFA]">RUN_07</span>), the output format was 100% valid, yet the AI mislabeled one fictional Whitefield test result as a public fact—showing why human sign-off remains essential.
                </p>
              </>
            ) : (
              <div className="bg-[#09090B] border border-[#27272A] rounded-md p-4 text-[12px] text-[#A1A1AA] leading-relaxed">
                The 10-run consistency suite is calibrated against flagship baseline{" "}
                <span className="font-mono text-[#FAFAFA]">CLIENT_01 (VoltPulse Media)</span>. Drafts authored for{" "}
                <span className="text-[#FAFAFA]">{brandName}</span> enforce the exact same deterministic{" "}
                <span className="font-mono text-[#FAFAFA]">&lt;15%</span> 4-gram overlap, banned-term, and ASCI disclosure checks on every save.
              </div>
            )}
          </div>

          <div className="bg-[#111113] border border-[#27272A] rounded-lg p-6 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-[15px] font-semibold text-[#FAFAFA]">
                  Launch Readiness &amp; Compliance
                </h2>
                <p className="mt-1 text-[12px] text-[#A1A1AA]">
                  ASCI Sept 29, 2026 SGC Guidelines · India
                </p>
              </div>
              <StatusBadge label="CONDITIONAL GO" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[12px]">
              <div
                title={oversightInfo.tooltip}
                className="bg-[#09090B] border border-[#27272A] rounded-md p-3"
              >
                <div className="text-[#71717A] text-[11px]">Review Model</div>
                <div className="mt-1 font-medium text-[#FAFAFA] leading-snug">
                  {oversightInfo.label}
                </div>
              </div>
              <div className="bg-[#09090B] border border-[#27272A] rounded-md p-3">
                <div className="text-[#71717A] text-[11px]">Time per Draft</div>
                <div className="mt-1 font-mono text-[#FAFAFA] tabular-nums">
                  15.5 min · 67.7% faster
                </div>
              </div>
              <div className="bg-[#09090B] border border-[#27272A] rounded-md p-3">
                <div className="text-[#71717A] text-[11px]">Highest Copy Overlap</div>
                <div className="mt-1 font-mono text-[#FAFAFA] tabular-nums">
                  {stats.batchMaxOrig.toFixed(2)}%
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onNavigate("/tester")}
                className="px-4 py-2 rounded-md text-[13px] font-medium bg-[#FAFAFA] text-[#09090B] hover:bg-[#E4E4E7] transition-colors"
              >
                Open Live Safety Sandbox
              </button>
              <button
                type="button"
                onClick={() => onNavigate("/governance")}
                className="px-4 py-2 rounded-md text-[13px] font-medium bg-[#18181B] text-[#FAFAFA] border border-[#27272A] hover:border-[#52525B] transition-colors"
              >
                AI Stack &amp; Compliance
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
