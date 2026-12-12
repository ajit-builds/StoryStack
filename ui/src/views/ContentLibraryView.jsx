import React, { useMemo, useState } from "react";
import {
  Search,
  X,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  HelpCircle,
  Download,
  Plus,
} from "lucide-react";
import StatusBadge from "../components/StatusBadge";
import { getLabelInfo } from "../utils/labels";
import { exportSingleDraftPdf } from "../utils/generateDraftPdf";

const CHANNEL_OPTIONS = [
  { value: "All", label: "All Channels" },
  { value: "LinkedIn", label: "LinkedIn" },
  { value: "X", label: "X" },
  { value: "Newsletter", label: "Newsletter" },
  { value: "Product_Blurb", label: "Product Blurb" },
];

export default function ContentLibraryView({
  activeClient,
  pieces,
  calendarRows,
  hitlMap,
  onUpdateHitl,
  onNavigate,
}) {
  const [search, setSearch] = useState("");
  const [channelFilter, setChannelFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [pageSize, setPageSize] = useState(5);
  const [page, setPage] = useState(1);
  const [selectedPieceId, setSelectedPieceId] = useState(null);

  const calendarById = useMemo(() => {
    const map = {};
    for (const row of calendarRows) {
      map[row.Piece_ID] = row;
    }
    return map;
  }, [calendarRows]);

  const getRawApprovalStatus = (piece) =>
    hitlMap[piece.piece_id] || piece.stage4_final.approval_status;

  const statusCounts = useMemo(() => {
    const counts = {
      All: pieces.length,
      PENDING_MANAGER_HITL: 0,
      APPROVED: 0,
      REJECTED: 0,
    };
    for (const p of pieces) {
      const st = getRawApprovalStatus(p);
      if (st in counts) counts[st] += 1;
    }
    return counts;
  }, [pieces, hitlMap]);

  const statusOptions = [
    { value: "All", label: `All (${statusCounts.All})` },
    {
      value: "PENDING_MANAGER_HITL",
      label: `Needs Approval (${statusCounts.PENDING_MANAGER_HITL})`,
    },
    { value: "APPROVED", label: `Approved (${statusCounts.APPROVED})` },
    { value: "REJECTED", label: `Needs Revision (${statusCounts.REJECTED})` },
  ];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return pieces.filter((p) => {
      if (channelFilter !== "All" && p.channel !== channelFilter) return false;
      if (statusFilter !== "All" && getRawApprovalStatus(p) !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        p.piece_id.toLowerCase().includes(q) ||
        p.headline.toLowerCase().includes(q)
      );
    });
  }, [pieces, search, channelFilter, statusFilter, hitlMap]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  const selectedPiece = useMemo(
    () => pieces.find((p) => p.piece_id === selectedPieceId) || null,
    [pieces, selectedPieceId]
  );

  const handleClearFilters = () => {
    setSearch("");
    setChannelFilter("All");
    setStatusFilter("All");
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <div className="bg-[#111113] border border-[#27272A] rounded-lg p-6 space-y-5">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search by ID or headline..."
              className="w-full pl-9 pr-3 py-2 rounded-md bg-[#09090B] border border-[#27272A] text-[13px] text-[#FAFAFA] placeholder-[#71717A] focus:outline-none focus:border-[#A1A1AA]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {statusOptions.map((opt) => {
              const active = statusFilter === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    setStatusFilter(opt.value);
                    setPage(1);
                  }}
                  className={`px-3 py-1.5 rounded-md text-[12px] font-medium border transition-colors tabular-nums ${
                    active
                      ? "bg-[#FAFAFA] text-[#09090B] border-[#FAFAFA]"
                      : "bg-[#18181B] text-[#A1A1AA] border-[#27272A] hover:text-[#FAFAFA]"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate("/tester?new=true")}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-[12px] font-medium bg-[#FAFAFA] text-[#09090B] hover:bg-[#E4E4E7] transition-colors whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                + New Draft
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-[#27272A]">
          <span className="text-[11px] font-mono uppercase tracking-wider text-[#71717A] mr-1">
            Channel:
          </span>
          {CHANNEL_OPTIONS.map((ch) => {
            const active = channelFilter === ch.value;
            return (
              <button
                key={ch.value}
                type="button"
                onClick={() => {
                  setChannelFilter(ch.value);
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-md text-[12px] font-medium border transition-colors ${
                  active
                    ? "bg-[#FAFAFA] text-[#09090B] border-[#FAFAFA]"
                    : "bg-[#18181B] text-[#A1A1AA] border-[#27272A] hover:text-[#FAFAFA]"
                }`}
              >
                {ch.label}
              </button>
            );
          })}
        </div>

        <div className="overflow-x-auto pr-4 border border-[#27272A] rounded-md">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#09090B] border-b border-[#27272A] text-[11px] font-mono uppercase tracking-wider text-[#71717A]">
                <th className="py-3.5 px-4 whitespace-nowrap">ID</th>
                <th className="py-3.5 px-4 whitespace-nowrap">Channel</th>
                <th className="py-3.5 px-4 whitespace-nowrap">Scheduled</th>
                <th className="py-3.5 px-4">Headline</th>
                <th className="py-3.5 px-4 text-right whitespace-nowrap">Words</th>
                <th className="py-3.5 px-4 text-right whitespace-nowrap">
                  <span className="inline-flex items-center justify-end gap-1">
                    <span>Copy Overlap</span>
                    <span
                      title="Must stay under 15% overlap against sample posts & source brief"
                      className="text-[#71717A] hover:text-[#FAFAFA] cursor-help"
                    >
                      <HelpCircle className="w-3.5 h-3.5" />
                    </span>
                  </span>
                </th>
                <th className="py-3.5 px-4 whitespace-nowrap">Safety Check</th>
                <th className="py-3.5 px-4 whitespace-nowrap">Approval Status</th>
                <th className="py-3.5 px-4 text-right whitespace-nowrap">
                  <span className="sr-only">Action</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#27272A] text-[13px]">
              {pageItems.map((piece) => {
                const cal = calendarById[piece.piece_id];
                const overlap =
                  piece.stage3_verification.originality_check.max_4gram_overlap_pct;
                const channelInfo = getLabelInfo(piece.channel);
                const gateInfo = getLabelInfo(
                  piece.stage3_verification.gate_status
                );
                const approvalInfo = getLabelInfo(getRawApprovalStatus(piece));
                return (
                  <tr
                    key={piece.piece_id}
                    onClick={() => setSelectedPieceId(piece.piece_id)}
                    className="group hover:bg-[#18181B] cursor-pointer transition-colors"
                  >
                    <td className="py-3.5 px-4 font-mono text-[12px] text-[#FAFAFA] whitespace-nowrap tabular-nums">
                      {piece.piece_id}
                    </td>
                    <td className="py-3.5 px-4 text-[12px] text-[#A1A1AA] whitespace-nowrap">
                      {channelInfo.label}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-[12px] text-[#A1A1AA] tabular-nums whitespace-nowrap">
                      {piece.publish_date}
                    </td>
                    <td
                      title={piece.headline}
                      className="py-3.5 px-4 text-[#FAFAFA] max-w-[260px] lg:max-w-[340px] truncate"
                    >
                      {piece.headline}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-[12px] text-[#A1A1AA] tabular-nums whitespace-nowrap">
                      {cal?.Word_Count ?? piece.stage2_draft.word_count}
                    </td>
                    <td
                      className={`py-3.5 px-4 text-right font-mono text-[12px] tabular-nums whitespace-nowrap ${
                        overlap >= 15
                          ? "text-[#F87171]"
                          : overlap >= 12
                          ? "text-[#FBBF24]"
                          : "text-[#4ADE80]"
                      }`}
                    >
                      {overlap.toFixed(2)}%
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <StatusBadge
                        label={gateInfo.label}
                        tooltip={gateInfo.tooltip}
                      />
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <StatusBadge
                        label={approvalInfo.label}
                        tooltip={approvalInfo.tooltip}
                      />
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <span className="text-[11px] font-mono text-[#71717A] opacity-0 group-hover:opacity-100 group-hover:text-[#FAFAFA] transition-opacity">
                        Review →
                      </span>
                    </td>
                  </tr>
                );
              })}
              {pageItems.length === 0 && (
                <tr>
                  <td colSpan={9} className="py-10 px-4 text-center space-y-3">
                    {pieces.length === 0 ? (
                      <>
                        <div className="text-[13px] text-[#A1A1AA]">
                          No drafts saved yet for{" "}
                          <span className="text-[#FAFAFA] font-medium">
                            {activeClient?.brand_name || "this client"}
                          </span>
                          .
                        </div>
                        <div className="text-[12px] text-[#71717A]">
                          Author a draft in the Live Safety Sandbox and save it to the approvals queue.
                        </div>
                        {onNavigate && (
                          <button
                            type="button"
                            onClick={() => onNavigate("/tester?new=true")}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-[12px] font-medium bg-[#FAFAFA] text-[#09090B] hover:bg-[#E4E4E7] transition-colors"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            + New Draft
                          </button>
                        )}
                      </>
                    ) : (
                      <>
                        <div className="text-[13px] text-[#71717A]">
                          No drafts match the active filters.
                        </div>
                        <button
                          type="button"
                          onClick={handleClearFilters}
                          className="mt-1 px-3.5 py-1.5 rounded-md text-[12px] font-medium bg-[#18181B] text-[#FAFAFA] border border-[#27272A] hover:border-[#52525B] transition-colors"
                        >
                          Clear all filters
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-[12px] text-[#A1A1AA]">
          <div className="flex items-center gap-3">
            <span className="font-mono tabular-nums">
              Showing {pageItems.length} of {filtered.length} drafts
            </span>
            <label className="flex items-center gap-2">
              <span className="text-[#71717A]">Rows:</span>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
                className="bg-[#09090B] border border-[#27272A] rounded px-2 py-1 font-mono text-[#FAFAFA] focus:outline-none"
              >
                <option value={5}>5</option>
                <option value={10}>10</option>
              </select>
            </label>
          </div>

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
            <span className="px-2 font-mono tabular-nums text-[#A1A1AA]">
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

      {selectedPiece && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/60">
          <div className="w-full max-w-2xl h-full bg-[#111113] border-l border-[#27272A] flex flex-col">
            <div className="px-6 py-5 border-b border-[#27272A] flex items-start justify-between gap-4 shrink-0">
              <div>
                <div className="flex items-center gap-2 text-[12px] text-[#A1A1AA]">
                  <span className="font-mono text-[#FAFAFA]">
                    {selectedPiece.piece_id}
                  </span>
                  <span className="text-[#71717A]">·</span>
                  <span>{getLabelInfo(selectedPiece.channel).label}</span>
                  <span className="text-[#71717A]">·</span>
                  <span className="font-mono tabular-nums">
                    {selectedPiece.publish_date}
                  </span>
                </div>
                <h3 className="mt-1.5 text-[16px] font-semibold text-[#FAFAFA]">
                  {selectedPiece.headline}
                </h3>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    exportSingleDraftPdf(
                      selectedPiece,
                      getRawApprovalStatus(selectedPiece),
                      {
                        brandName: activeClient?.brand_name,
                        clientId: activeClient?.client_id,
                      }
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-[#27272A] bg-[#18181B] text-[#FAFAFA] text-[12px] font-medium hover:border-[#52525B] transition-colors whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download Sign-Off PDF
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedPieceId(null)}
                  className="p-2 rounded-md border border-[#27272A] bg-[#18181B] text-[#A1A1AA] hover:text-[#FAFAFA]"
                  aria-label="Close drawer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-8">
              <section className="space-y-4">
                <div className="text-[12px] font-semibold uppercase tracking-wider text-[#A1A1AA]">
                  1. Draft Copy &amp; AI Disclosure
                </div>

                <div className="bg-[#09090B] border border-[#27272A] rounded-md p-4 text-[13px] leading-relaxed text-[#FAFAFA] whitespace-pre-line">
                  {selectedPiece.stage2_draft.draft_text}
                </div>

                <div className="bg-[#09090B] border border-[#27272A] rounded-md p-4 space-y-1.5">
                  <div className="text-[11px] font-mono uppercase tracking-wider text-[#71717A]">
                    AI Disclosure (Auto-Attached)
                  </div>
                  <div className="text-[12px] text-[#FBBF24] leading-relaxed">
                    {selectedPiece.stage4_final.disclosure_line}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="bg-[#09090B] border border-[#27272A] rounded-md p-3.5">
                    <div className="text-[11px] text-[#71717A]">Word Count</div>
                    <div className="mt-1 font-mono text-[14px] font-semibold tabular-nums text-[#FAFAFA]">
                      {selectedPiece.stage2_draft.word_count} words
                    </div>
                  </div>
                  <div className="bg-[#09090B] border border-[#27272A] rounded-md p-3.5">
                    <div className="text-[11px] text-[#71717A]">Copy Overlap</div>
                    <div className="mt-1 font-mono text-[14px] font-semibold tabular-nums text-[#4ADE80]">
                      {selectedPiece.stage3_verification.originality_check.max_4gram_overlap_pct.toFixed(
                        2
                      )}
                      % / 15% max
                    </div>
                  </div>
                  <div className="bg-[#09090B] border border-[#27272A] rounded-md p-3.5">
                    <div className="text-[11px] text-[#71717A]">Safety Check</div>
                    <div className="mt-1">
                      <StatusBadge
                        label={
                          getLabelInfo(
                            selectedPiece.stage3_verification.gate_status
                          ).label
                        }
                        tooltip={
                          getLabelInfo(
                            selectedPiece.stage3_verification.gate_status
                          ).tooltip
                        }
                      />
                    </div>
                  </div>
                </div>
              </section>

              <section className="space-y-3">
                <div className="text-[12px] font-semibold uppercase tracking-wider text-[#A1A1AA]">
                  2. Fact-Check Breakdown (
                  {selectedPiece.stage3_verification.claim_audit.length} claims)
                </div>
                <div className="space-y-3">
                  {selectedPiece.stage3_verification.claim_audit.map((c) => {
                    const tierInfo = getLabelInfo(c.claim_tier);
                    const verdictInfo = getLabelInfo(c.verdict);
                    return (
                      <div
                        key={c.claim_id}
                        className="bg-[#09090B] border border-[#27272A] rounded-md p-4 space-y-3"
                      >
                        <p className="text-[13px] leading-relaxed text-[#FAFAFA]">
                          {c.claim_text}
                        </p>
                        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <StatusBadge
                              label={tierInfo.label}
                              tooltip={tierInfo.tooltip}
                            />
                            <StatusBadge
                              label={verdictInfo.label}
                              tooltip={verdictInfo.tooltip}
                            />
                          </div>
                          {c.public_source_url ? (
                            <a
                              href={c.public_source_url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-[12px] font-mono text-[#FAFAFA] underline underline-offset-2"
                            >
                              View public source
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          ) : (
                            <span className="text-[12px] text-[#A1A1AA]">
                              Verified against client brief
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>

            <div className="px-6 py-4 border-t border-[#27272A] bg-[#111113] shrink-0 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="text-[12px] text-[#A1A1AA]">Status:</span>
                <StatusBadge
                  label={
                    getLabelInfo(getRawApprovalStatus(selectedPiece)).label
                  }
                  tooltip={
                    getLabelInfo(getRawApprovalStatus(selectedPiece)).tooltip
                  }
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {getRawApprovalStatus(selectedPiece) !==
                  "PENDING_MANAGER_HITL" && (
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateHitl(
                        selectedPiece.piece_id,
                        "PENDING_MANAGER_HITL"
                      )
                    }
                    className="px-3 py-2 rounded-md text-[12px] font-medium text-[#A1A1AA] hover:text-[#FAFAFA]"
                  >
                    Reset
                  </button>
                )}
                <button
                  type="button"
                  onClick={() =>
                    onUpdateHitl(selectedPiece.piece_id, "REJECTED")
                  }
                  className="px-4 py-2 rounded-md text-[12px] font-medium bg-[#18181B] text-[#F87171] border border-[#27272A] hover:border-[#991B1B] transition-colors"
                >
                  Request Revision
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateHitl(selectedPiece.piece_id, "APPROVED")
                  }
                  className="px-4 py-2 rounded-md text-[12px] font-medium bg-[#FAFAFA] text-[#09090B] hover:bg-[#E4E4E7] transition-colors"
                >
                  Approve for Publishing
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
