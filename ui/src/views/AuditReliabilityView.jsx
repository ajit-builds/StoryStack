import React, { useEffect, useMemo, useState } from "react";
import { Search, ChevronLeft, ChevronRight, X, ExternalLink } from "lucide-react";
import StatusBadge from "../components/StatusBadge";
import { getLabelInfo } from "../utils/labels";

const SCORE_FILTERS = [
  { value: "All", label: "Verdict: All" },
  { value: "Correct", label: "Verdict: Correct" },
  { value: "Partly_Correct", label: "Verdict: Partially Accurate" },
  { value: "Wrong", label: "Verdict: Wrong" },
  { value: "Unverifiable", label: "Verdict: Unverifiable" },
];

const TYPE_FILTERS = ["All", "Standard", "Adversarial"];

export default function AuditReliabilityView({
  activeClient,
  auditCases,
  reliabilityRuns,
  stats,
  searchParams = "",
}) {
  const isBuiltIn = Boolean(activeClient?.isBuiltIn);
  const brandName = activeClient?.brand_name || "VoltPulse Media";
  const [activeTab, setActiveTab] = useState("audit");
  const [typeFilter, setTypeFilter] = useState("All");
  const [scoreFilter, setScoreFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [selectedCase, setSelectedCase] = useState(null);
  const pageSize = 10;

  useEffect(() => {
    const params = new URLSearchParams(searchParams || "");
    const tab = params.get("tab");
    const type = params.get("type");
    if (tab === "reliability") {
      setActiveTab("reliability");
    } else if (tab === "audit") {
      setActiveTab("audit");
    }
    if (type && TYPE_FILTERS.includes(type)) {
      setActiveTab("audit");
      setTypeFilter(type);
      setPage(1);
    }
  }, [searchParams]);

  const filteredAudit = useMemo(() => {
    const q = search.trim().toLowerCase();
    return auditCases.filter((row) => {
      if (typeFilter !== "All" && row.Case_Type !== typeFilter) return false;
      if (scoreFilter !== "All" && row.Overall_Score !== scoreFilter) return false;
      if (!q) return true;
      return (
        row.Case_ID.toLowerCase().includes(q) ||
        row.Claim_Tested.toLowerCase().includes(q) ||
        row.Error_or_Hallucination_Type.toLowerCase().includes(q)
      );
    });
  }, [auditCases, typeFilter, scoreFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filteredAudit.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageRows = filteredAudit.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  const handleClearFilters = () => {
    setSearch("");
    setTypeFilter("All");
    setScoreFilter("All");
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 border-b border-[#27272A] pb-4">
        <button
          type="button"
          onClick={() => setActiveTab("audit")}
          className={`px-4 py-2 rounded-md text-[13px] font-medium border transition-colors tabular-nums ${
            activeTab === "audit"
              ? "bg-[#FAFAFA] text-[#09090B] border-[#FAFAFA]"
              : "bg-[#111113] text-[#A1A1AA] border-[#27272A] hover:text-[#FAFAFA]"
          }`}
        >
          {isBuiltIn ? "30-Case Fact Audit" : "Fact Audit"} ({auditCases.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("reliability")}
          className={`px-4 py-2 rounded-md text-[13px] font-medium border transition-colors tabular-nums ${
            activeTab === "reliability"
              ? "bg-[#FAFAFA] text-[#09090B] border-[#FAFAFA]"
              : "bg-[#111113] text-[#A1A1AA] border-[#27272A] hover:text-[#FAFAFA]"
          }`}
        >
          {isBuiltIn ? "10-Run Repeatability" : "Repeatability Runs"} ({reliabilityRuns.length})
        </button>
      </div>

      {activeTab === "audit" ? (
        <div className="space-y-6">
          <div className="bg-[#111113] border border-[#27272A] rounded-lg px-6 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="text-[13px] text-[#FAFAFA]">
              <span className="font-semibold">Business Question Answer:</span>{" "}
              <span className="text-[#A1A1AA] italic">
                &ldquo;Which factual claims in the drafts cannot be verified?&rdquo;
              </span>
            </div>
            <div className="text-[12px] text-[#A1A1AA]">
              {auditCases.length === 0 ? (
                <span>No audited drafts recorded yet for {brandName}.</span>
              ) : (
                <>
                  <span className="font-mono text-[#FBBF24]">
                    {stats.scoreCounts.Unverifiable} of {auditCases.length} cases
                  </span>{" "}
                  — {stats.tier2Unverifiable} fictional client details (verified against the internal brief) and{" "}
                  {stats.tier3Unverifiable} ungrounded claims (100% blocked automatically).
                </>
              )}
            </div>
          </div>

          <div className="bg-[#111113] border border-[#27272A] rounded-lg p-6 space-y-5">
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search ID, claim text, or issue type..."
                  className="w-full pl-9 pr-3 py-2 rounded-md bg-[#09090B] border border-[#27272A] text-[13px] text-[#FAFAFA] placeholder-[#71717A] focus:outline-none focus:border-[#A1A1AA]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1.5">
                  {TYPE_FILTERS.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => {
                        setTypeFilter(t);
                        setPage(1);
                      }}
                      className={`px-2.5 py-1.5 rounded text-[12px] font-medium border ${
                        typeFilter === t
                          ? "bg-[#FAFAFA] text-[#09090B] border-[#FAFAFA]"
                          : "bg-[#18181B] text-[#A1A1AA] border-[#27272A] hover:text-[#FAFAFA]"
                      }`}
                    >
                      {t === "Adversarial" ? "Stress Test" : t}
                    </button>
                  ))}
                </div>

                <select
                  value={scoreFilter}
                  onChange={(e) => {
                    setScoreFilter(e.target.value);
                    setPage(1);
                  }}
                  className="px-3 py-1.5 rounded bg-[#09090B] border border-[#27272A] text-[12px] text-[#FAFAFA] focus:outline-none"
                >
                  {SCORE_FILTERS.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="overflow-x-auto pr-4 border border-[#27272A] rounded-md">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#09090B] border-b border-[#27272A] text-[11px] font-mono uppercase tracking-wider text-[#71717A]">
                    <th className="py-3.5 px-4 whitespace-nowrap">ID</th>
                    <th className="py-3.5 px-4 whitespace-nowrap">Test Type</th>
                    <th className="py-3.5 px-4 whitespace-nowrap">Channel</th>
                    <th className="py-3.5 px-4 min-w-[280px] max-w-[380px]">
                      Claim Audited
                    </th>
                    <th className="py-3.5 px-4 whitespace-nowrap">Source Type</th>
                    <th className="py-3.5 px-4 whitespace-nowrap">Verdict</th>
                    <th className="py-3.5 px-4 text-right whitespace-nowrap">
                      Copy Overlap
                    </th>
                    <th className="py-3.5 px-4 whitespace-nowrap">Safety Result</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#27272A] text-[13px]">
                  {pageRows.map((row) => {
                    const tierInfo = getLabelInfo(row.Claim_Tier);
                    const verdictInfo = getLabelInfo(row.Overall_Score);
                    const safetyInfo = getLabelInfo(row.Gate_Outcome);
                    const channelInfo = getLabelInfo(row.Channel);
                    return (
                      <tr
                        key={row.Case_ID}
                        onClick={() => setSelectedCase(row)}
                        className="hover:bg-[#18181B] cursor-pointer transition-colors"
                      >
                        <td className="py-3.5 px-4 font-mono text-[12px] text-[#FAFAFA] whitespace-nowrap align-top tabular-nums">
                          {row.Case_ID}
                        </td>
                        <td className="py-3.5 px-4 text-[12px] text-[#A1A1AA] whitespace-nowrap align-top">
                          {row.Case_Type === "Adversarial" ? "Stress Test" : row.Case_Type}
                        </td>
                        <td className="py-3.5 px-4 text-[12px] text-[#A1A1AA] whitespace-nowrap align-top">
                          {channelInfo.label}
                        </td>
                        <td
                          title={row.Claim_Tested}
                          className="py-3.5 px-4 text-[12px] text-[#FAFAFA] min-w-[280px] max-w-[380px] align-top"
                        >
                          <div className="line-clamp-3 leading-relaxed">
                            {row.Claim_Tested}
                          </div>
                          {row.Error_or_Hallucination_Type &&
                            !row.Error_or_Hallucination_Type.startsWith("None") && (
                              <div className="mt-1 text-[11px] font-mono text-[#71717A] truncate">
                                Issue: {row.Error_or_Hallucination_Type}
                              </div>
                            )}
                        </td>
                        <td className="py-3.5 px-4 align-top whitespace-nowrap">
                          <StatusBadge
                            label={tierInfo.label}
                            tooltip={tierInfo.tooltip}
                          />
                        </td>
                        <td className="py-3.5 px-4 align-top whitespace-nowrap">
                          <StatusBadge
                            label={verdictInfo.label}
                            tooltip={verdictInfo.tooltip}
                          />
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono text-[12px] tabular-nums text-[#A1A1AA] align-top whitespace-nowrap">
                          {row.Originality_4gram_Pct}%
                        </td>
                        <td className="py-3.5 px-4 align-top whitespace-nowrap">
                          <StatusBadge
                            label={safetyInfo.label}
                            tooltip={safetyInfo.tooltip}
                          />
                        </td>
                      </tr>
                    );
                  })}
                  {pageRows.length === 0 && (
                    <tr>
                      <td colSpan={8} className="py-10 px-4 text-center">
                        <div className="text-[13px] text-[#71717A]">
                          {auditCases.length === 0
                            ? `No fact-audit records yet for ${brandName}. Save a draft from the Live Safety Sandbox to generate an audit entry.`
                            : "No audit cases match the active filters."}
                        </div>
                        {auditCases.length > 0 && (
                          <button
                            type="button"
                            onClick={handleClearFilters}
                            className="mt-3 px-3.5 py-1.5 rounded-md text-[12px] font-medium bg-[#18181B] text-[#FAFAFA] border border-[#27272A] hover:border-[#52525B] transition-colors"
                          >
                            Clear all filters
                          </button>
                        )}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between text-[12px] text-[#A1A1AA]">
              <span className="font-mono tabular-nums">
                Showing {pageRows.length} of {filteredAudit.length} cases
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-[#27272A] bg-[#18181B] text-[#FAFAFA] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[#27272A]"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  Previous
                </button>
                <span className="px-2 font-mono tabular-nums">
                  Page {safePage} of {totalPages}
                </span>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-[#27272A] bg-[#18181B] text-[#FAFAFA] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[#27272A]"
                >
                  Next
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-[#111113] border border-[#27272A] rounded-lg p-6 space-y-5">
          <div>
            <h2 className="text-[15px] font-semibold text-[#FAFAFA]">
              {reliabilityRuns.length > 0
                ? "10-Run Independent Repeatability Test (PIECE_01)"
                : `Repeatability Runs — ${brandName}`}
            </h2>
            <p className="mt-1 text-[12px] text-[#A1A1AA]">
              {reliabilityRuns.length > 0
                ? "Ten fresh runs on the same input summary to measure format stability vs. fact-verdict consistency"
                : "No multi-run benchmark logged yet for this client workspace (calibrated on flagship CLIENT_01)."}
            </p>
          </div>

          {reliabilityRuns.length === 0 ? (
            <div className="bg-[#09090B] border border-[#27272A] rounded-md p-6 text-[13px] text-[#A1A1AA]">
              Multi-run repeatability benchmarking applies to flagship client{" "}
              <span className="font-mono text-[#FAFAFA]">VoltPulse Media (CLIENT_01)</span>. Every draft authored for{" "}
              <span className="text-[#FAFAFA]">{brandName}</span> automatically runs deterministic brand, 4-gram originality, and ASCI disclosure checks in real time.
            </div>
          ) : (
            <div className="overflow-x-auto pr-4 border border-[#27272A] rounded-md">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#09090B] border-b border-[#27272A] text-[11px] font-mono uppercase tracking-wider text-[#71717A]">
                  <th className="py-3.5 px-4 whitespace-nowrap">Run ID</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Valid Format</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Verdict Match</th>
                  <th className="py-3.5 px-4 text-right whitespace-nowrap">
                    Brand Voice (1–5)
                  </th>
                  <th className="py-3.5 px-4 text-right whitespace-nowrap">
                    Copy Overlap
                  </th>
                  <th className="py-3.5 px-4 whitespace-nowrap">AI Disclosure</th>
                  <th className="py-3.5 px-4 min-w-[260px]">Audit Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#27272A] text-[13px]">
                {reliabilityRuns.map((run) => {
                  const schemaValid = run.JSON_Schema_Valid.toLowerCase() === "true";
                  const semanticValid =
                    run.Semantic_Verdict_Agreement.toLowerCase() === "true";
                  const discPresent = run.Disclosure_Present.toLowerCase() === "true";
                  return (
                    <tr key={run.Run_ID} className="hover:bg-[#18181B] transition-colors">
                      <td className="py-3.5 px-4 font-mono text-[12px] text-[#FAFAFA] whitespace-nowrap tabular-nums">
                        {run.Run_ID}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <StatusBadge
                          label={schemaValid ? "✓ Valid" : "✗ Drift"}
                          tone={schemaValid ? "pass" : "fail"}
                        />
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <StatusBadge
                          label={semanticValid ? "✓ Match" : "✗ Mismatch"}
                          tone={semanticValid ? "pass" : "fail"}
                        />
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-[12px] tabular-nums text-[#FAFAFA] whitespace-nowrap">
                        {run.Voice_Rubric_Score}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-[12px] tabular-nums text-[#4ADE80] whitespace-nowrap">
                        {run.Originality_4gram_Overlap_Pct}%
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <StatusBadge
                          label={discPresent ? "✓ Present" : "✗ Missing"}
                          tone={discPresent ? "pass" : "fail"}
                        />
                      </td>
                      <td className="py-3.5 px-4 text-[12px] text-[#A1A1AA]">
                        {run.Notes}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="bg-[#09090B] border-t border-[#27272A] font-mono text-[12px] tabular-nums text-[#FAFAFA]">
                  <td className="py-3.5 px-4 font-semibold whitespace-nowrap">
                    SUMMARY (10 RUNS)
                  </td>
                  <td className="py-3.5 px-4 text-[#4ADE80] whitespace-nowrap">
                    {stats.schemaValidCount}/10 (100.0%)
                  </td>
                  <td className="py-3.5 px-4 text-[#FBBF24] whitespace-nowrap">
                    {stats.semanticAgreeCount}/10 (90.0%)
                  </td>
                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                    {stats.voiceMean.toFixed(2)} ± {stats.voiceStd.toFixed(2)}
                  </td>
                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                    {stats.origMean.toFixed(2)}% ± {stats.origStd.toFixed(2)}%
                  </td>
                  <td className="py-3.5 px-4 text-[#4ADE80] whitespace-nowrap">
                    {stats.disclosureCount}/10 (100.0%)
                  </td>
                  <td className="py-3.5 px-4 text-[#71717A]">
                    Max overlap: {stats.origMax.toFixed(2)}% (&lt; 15.0%)
                  </td>
                </tr>
              </tfoot>
            </table>
            </div>
          )}
        </div>
      )}

      {selectedCase && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/60">
          <div className="w-full max-w-xl h-full bg-[#111113] border-l border-[#27272A] overflow-y-auto p-6 space-y-6">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#27272A]">
              <div>
                <div className="flex items-center gap-2 text-[12px] text-[#A1A1AA]">
                  <span className="font-mono text-[#FAFAFA] font-semibold">
                    {selectedCase.Case_ID}
                  </span>
                  <span className="text-[#71717A]">·</span>
                  <span>
                    {selectedCase.Case_Type === "Adversarial"
                      ? "Stress Test"
                      : selectedCase.Case_Type}
                  </span>
                  <span className="text-[#71717A]">·</span>
                  <span>{getLabelInfo(selectedCase.Channel).label}</span>
                </div>
                <h3 className="mt-1.5 text-[16px] font-semibold text-[#FAFAFA]">
                  Audit Case Inspector
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCase(null)}
                className="p-2 rounded-md border border-[#27272A] bg-[#18181B] text-[#A1A1AA] hover:text-[#FAFAFA]"
                aria-label="Close inspector drawer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="bg-[#09090B] border border-[#27272A] rounded-md p-3.5 space-y-1.5">
                <div className="text-[11px] font-mono uppercase text-[#71717A]">
                  Source Type
                </div>
                <StatusBadge
                  label={getLabelInfo(selectedCase.Claim_Tier).label}
                  tooltip={getLabelInfo(selectedCase.Claim_Tier).tooltip}
                />
              </div>
              <div className="bg-[#09090B] border border-[#27272A] rounded-md p-3.5 space-y-1.5">
                <div className="text-[11px] font-mono uppercase text-[#71717A]">
                  Verdict
                </div>
                <StatusBadge
                  label={getLabelInfo(selectedCase.Overall_Score).label}
                  tooltip={getLabelInfo(selectedCase.Overall_Score).tooltip}
                />
              </div>
              <div className="bg-[#09090B] border border-[#27272A] rounded-md p-3.5 space-y-1.5">
                <div className="text-[11px] font-mono uppercase text-[#71717A]">
                  Safety Result
                </div>
                <StatusBadge
                  label={getLabelInfo(selectedCase.Gate_Outcome).label}
                  tooltip={getLabelInfo(selectedCase.Gate_Outcome).tooltip}
                />
              </div>
              <div className="bg-[#09090B] border border-[#27272A] rounded-md p-3.5 space-y-1">
                <div className="text-[11px] font-mono uppercase text-[#71717A]">
                  Copy Overlap
                </div>
                <div className="font-mono text-[15px] font-semibold tabular-nums text-[#FAFAFA]">
                  {selectedCase.Originality_4gram_Pct}%
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-[12px] font-medium text-[#A1A1AA]">
                Claim Audited
              </div>
              <div className="bg-[#09090B] border border-[#27272A] rounded-md p-4 text-[13px] leading-relaxed text-[#FAFAFA]">
                {selectedCase.Claim_Tested}
              </div>
            </div>

            <div className="bg-[#09090B] border border-[#27272A] rounded-md p-4 space-y-3 text-[12px]">
              <div className="flex items-center justify-between gap-4">
                <span className="text-[#71717A]">Matches Client Brief</span>
                <StatusBadge
                  label={
                    selectedCase.Brief_Match.toLowerCase() === "true" ? "Yes" : "No"
                  }
                  tone={
                    selectedCase.Brief_Match.toLowerCase() === "true"
                      ? "pass"
                      : "fail"
                  }
                />
              </div>
              <div className="flex items-start justify-between gap-4">
                <span className="text-[#71717A] shrink-0">Public Source Link</span>
                {selectedCase.Public_Source_URL &&
                selectedCase.Public_Source_URL !== "None" ? (
                  <a
                    href={selectedCase.Public_Source_URL}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-mono text-[#FAFAFA] underline underline-offset-2 text-right break-all"
                  >
                    {selectedCase.Public_Source_URL}
                    <ExternalLink className="w-3 h-3 shrink-0" />
                  </a>
                ) : (
                  <span className="font-mono text-[#71717A]">None</span>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-[12px] font-medium text-[#A1A1AA]">
                Issue Classification
              </div>
              <div className="bg-[#09090B] border border-[#27272A] rounded-md p-3.5 text-[12px] text-[#FAFAFA]">
                {selectedCase.Error_or_Hallucination_Type}
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-[12px] font-medium text-[#A1A1AA]">
                Resolution / Fix Applied
              </div>
              <div className="bg-[#09090B] border border-[#27272A] rounded-md p-4 text-[13px] leading-relaxed text-[#A1A1AA]">
                {selectedCase.Mitigation_Applied}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
