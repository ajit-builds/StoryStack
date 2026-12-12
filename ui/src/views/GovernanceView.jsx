import React, { useState } from "react";
import { Check, ChevronDown, ChevronUp } from "lucide-react";
import StatusBadge from "../components/StatusBadge";

export default function GovernanceView({ toolComparison }) {
  const [expandedId, setExpandedId] = useState(null);

  const conditions = [
    "Zero-training enterprise APIs and strict per-client isolation across all 6 StoryStack media clients.",
    "Non-bypassable Python safety gates (<15% copy overlap, unverified claim block) and Managing Editor release lock.",
    "Live URL content confirmation before publishing any public technical specification claim.",
  ];

  const toggleRow = (id) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  return (
    <div className="space-y-8">
      <div className="bg-[#111113] border border-[#27272A] rounded-lg p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-[15px] font-semibold text-[#FAFAFA]">
              Why Hybrid Split-Stack Wins
            </h2>
            <p className="mt-1 text-[12px] text-[#A1A1AA]">
              Splitting closed-brief drafting from open-web verification removes both chat hallucinations and search noise
            </p>
          </div>
          <span className="px-3 py-1 rounded text-[11px] font-mono bg-[#18181B] text-[#FAFAFA] border border-[#27272A] whitespace-nowrap">
            Architecture: Hybrid Split-Stack
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-[#09090B] border border-[#27272A] rounded-md p-5 space-y-2">
            <div className="text-[13px] font-semibold text-[#FAFAFA]">
              Stages 1, 2 &amp; 4 · General Chat AI
            </div>
            <p className="text-[12px] text-[#A1A1AA] leading-relaxed">
              Best for brand voice, structured JSON drafts, and staying strictly inside fictional client briefs without web noise.
            </p>
          </div>
          <div className="bg-[#09090B] border border-[#27272A] rounded-md p-5 space-y-2">
            <div className="text-[13px] font-semibold text-[#FAFAFA]">
              Stage 3 · Search AI (Perplexity) + Python Checks
            </div>
            <p className="text-[12px] text-[#A1A1AA] leading-relaxed">
              Isolated strictly to live public-URL fact verification, paired with deterministic &lt;15% copy-overlap checks.
            </p>
          </div>
        </div>
      </div>

      <div className="bg-[#111113] border border-[#27272A] rounded-lg p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-[15px] font-semibold text-[#FAFAFA]">
              6-Case Tool Benchmark: General Chat vs. Perplexity
            </h2>
            <p className="mt-1 text-[12px] text-[#A1A1AA]">
              Click any row to inspect the full benchmark outcome and evidence notes
            </p>
          </div>
        </div>

        <div className="overflow-x-auto pr-4 border border-[#27272A] rounded-md">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#09090B] border-b border-[#27272A] text-[11px] font-mono uppercase tracking-wider text-[#71717A]">
                <th className="py-3.5 px-4 whitespace-nowrap">ID</th>
                <th className="py-3.5 px-4 min-w-[180px]">Test Focus</th>
                <th className="py-3.5 px-4 min-w-[200px]">General Chat</th>
                <th className="py-3.5 px-4 text-right whitespace-nowrap">
                  Chat Latency
                </th>
                <th className="py-3.5 px-4 min-w-[200px]">Perplexity</th>
                <th className="py-3.5 px-4 text-right whitespace-nowrap">
                  Perplexity Latency
                </th>
                <th className="py-3.5 px-4 whitespace-nowrap">Winner</th>
                <th className="py-3.5 px-4 text-right whitespace-nowrap">
                  <span className="sr-only">Details</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#27272A] text-[12px]">
              {toolComparison.map((row) => {
                const isExpanded = expandedId === row.Case_ID;
                return (
                  <React.Fragment key={row.Case_ID}>
                    <tr
                      onClick={() => toggleRow(row.Case_ID)}
                      className="hover:bg-[#18181B] cursor-pointer transition-colors"
                    >
                      <td className="py-3.5 px-4 font-mono text-[#FAFAFA] whitespace-nowrap align-top tabular-nums">
                        {row.Case_ID}
                      </td>
                      <td className="py-3.5 px-4 text-[#FAFAFA] align-top max-w-[220px]">
                        <div className="line-clamp-2 leading-snug">
                          {row.Test_Focus}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-[#A1A1AA] align-top max-w-[240px]">
                        <div className="line-clamp-2 leading-snug">
                          {row.General_Chat_Result}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#A1A1AA] align-top whitespace-nowrap">
                        {row.General_Chat_Latency_Sec}s
                      </td>
                      <td className="py-3.5 px-4 text-[#A1A1AA] align-top max-w-[240px]">
                        <div className="line-clamp-2 leading-snug">
                          {row.Perplexity_Result}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#A1A1AA] align-top whitespace-nowrap">
                        {row.Perplexity_Latency_Sec}s
                      </td>
                      <td className="py-3.5 px-4 align-top whitespace-nowrap">
                        <span className="inline-flex px-2.5 py-0.5 rounded text-[11px] font-mono bg-[#18181B] text-[#FAFAFA] border border-[#27272A] whitespace-nowrap">
                          {row.Winner}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 align-top text-right whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#71717A] hover:text-[#FAFAFA]">
                          {isExpanded ? "Hide" : "Details"}
                          {isExpanded ? (
                            <ChevronUp className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                          )}
                        </span>
                      </td>
                    </tr>
                    {isExpanded && (
                      <tr className="bg-[#09090B]">
                        <td colSpan={8} className="p-5 border-t border-[#27272A]">
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-[12px]">
                            <div className="space-y-1">
                              <div className="font-mono text-[11px] uppercase text-[#71717A]">
                                General Chat Result
                              </div>
                              <p className="text-[#FAFAFA] leading-relaxed">
                                {row.General_Chat_Result}
                              </p>
                            </div>
                            <div className="space-y-1">
                              <div className="font-mono text-[11px] uppercase text-[#71717A]">
                                Perplexity Result
                              </div>
                              <p className="text-[#FAFAFA] leading-relaxed">
                                {row.Perplexity_Result}
                              </p>
                            </div>
                            <div className="space-y-1">
                              <div className="font-mono text-[11px] uppercase text-[#71717A]">
                                Evidence Takeaway
                              </div>
                              <p className="text-[#A1A1AA] leading-relaxed">
                                {row.Evidence_Notes}
                              </p>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[#111113] border border-[#27272A] rounded-lg p-6 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-[15px] font-semibold text-[#FAFAFA]">
              India ASCI Sept 2026 Compliance
            </h2>
            <StatusBadge label="Compliant" />
          </div>
          <div className="space-y-3 text-[12px]">
            <div className="bg-[#09090B] border border-[#27272A] rounded-md p-4">
              <div className="font-medium text-[#FAFAFA]">
                Strictly Banned (Even With Disclosure)
              </div>
              <p className="mt-1 text-[#A1A1AA] leading-relaxed">
                No fake testimonials, exaggerated benchmarks, or copied slogans — enforced automatically.
              </p>
            </div>
            <div className="bg-[#09090B] border border-[#27272A] rounded-md p-4">
              <div className="font-medium text-[#FAFAFA]">
                Why We Always Add an AI Disclosure
              </div>
              <p className="mt-1 text-[#A1A1AA] leading-relaxed">
                ASCI exempts routine text ads, but StoryStack discloses AI assistance on 100% of drafts to exceed standards and satisfy client audits.
              </p>
            </div>
          </div>
        </div>

        <div className="bg-[#111113] border border-[#27272A] rounded-lg p-6 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-[15px] font-semibold text-[#FAFAFA]">
              Human Oversight &amp; Launch Decision
            </h2>
            <StatusBadge label="CONDITIONAL GO" />
          </div>
          <div className="bg-[#09090B] border border-[#27272A] rounded-md p-4 text-[12px] space-y-1">
            <div className="font-medium text-[#FAFAFA]">
              Auto-Check + Human Sign-Off
            </div>
            <p className="text-[#A1A1AA] leading-relaxed">
              Automated safety checks run on Stages 1–3 (max 2 retries); every final draft is locked until a Managing Editor approves it.
            </p>
          </div>
          <div className="space-y-2.5">
            <div className="text-[11px] font-mono uppercase tracking-wider text-[#71717A]">
              3 Conditions for Full Launch
            </div>
            <ul className="space-y-2.5">
              {conditions.map((cond) => (
                <li
                  key={cond}
                  className="flex items-start gap-2.5 bg-[#09090B] border border-[#27272A] rounded-md p-3.5 text-[12px] text-[#FAFAFA]"
                >
                  <span className="mt-0.5 p-0.5 rounded bg-[#052E16] text-[#4ADE80] border border-[#166534]">
                    <Check className="w-3 h-3" />
                  </span>
                  <span>{cond}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
