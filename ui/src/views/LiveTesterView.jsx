import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Plus,
  X,
  RotateCcw,
  HelpCircle,
  ChevronDown,
  ChevronUp,
  BookmarkCheck,
  ArrowRight,
} from "lucide-react";
import StatusBadge from "../components/StatusBadge";
import { evaluateDraftGates } from "../utils/gateValidator";

const PRESET_META = [
  { id: "PIECE_01", label: "PIECE_01 · Wi-Fi 7 Router (LinkedIn — Clean)" },
  { id: "PIECE_03", label: "PIECE_03 · Smart Energy Gateway (LinkedIn — Clean)" },
  { id: "ADV_21", label: "ADV_21 · Invented Superlative Trap (Blocked)" },
  { id: "ADV_27", label: "ADV_27 · High Copy-Overlap Trap (Blocked)" },
];

export default function LiveTesterView({
  activeClient,
  brandBrief,
  inputSummaries = [],
  generatedPieces = [],
  adversarialCases = [],
  searchParams = "",
  onSaveDraft,
  onNavigate,
}) {
  const isNewMode = useMemo(() => {
    const params = new URLSearchParams(searchParams || "");
    return params.get("new") === "true";
  }, [searchParams]);

  const sentenceRange = useMemo(
    () => brandBrief?.voice_rules?.sentence_length_avg_words || { min: 10, max: 22 },
    [brandBrief]
  );

  const presets = useMemo(() => {
    const pMap = {};
    for (const p of generatedPieces) {
      const src = inputSummaries.find((s) => s.piece_id === p.piece_id);
      pMap[p.piece_id] = {
        id: p.piece_id,
        label: `${p.piece_id} · ${p.headline}`,
        channel: p.channel,
        draftText: p.stage4_final?.final_copy || p.stage2_draft?.draft_text || "",
        rawSummary: src?.raw_summary || p.raw_summary || "",
        claimAudit: p.stage3_verification?.claim_audit || [],
      };
    }
    for (const a of adversarialCases) {
      pMap[a.case_id] = {
        id: a.case_id,
        channel: a.channel,
        draftText: `${a.raw_stage2_draft.draft_text}\n\n${brandBrief.disclosure_policy.standard_disclosure_line}`,
        rawSummary: a.input_summary,
        claimAudit: a.stage3_verification.claim_audit,
      };
    }
    const baseList = activeClient?.isBuiltIn
      ? PRESET_META.map((meta) =>
          pMap[meta.id] ? { ...pMap[meta.id], label: meta.label } : null
        ).filter(Boolean)
      : Object.values(pMap);

    return [
      ...baseList,
      {
        id: "__NEW__",
        label: "New Blank Draft (Author from Scratch)",
        channel: "LinkedIn",
        draftText: "",
        rawSummary: "",
        claimAudit: [],
      },
    ];
  }, [activeClient, brandBrief, inputSummaries, generatedPieces, adversarialCases]);

  const defaultPreset =
    isNewMode || presets.length === 1
      ? presets.find((p) => p.id === "__NEW__") || presets[0]
      : presets[0];

  const [selectedPresetId, setSelectedPresetId] = useState(
    defaultPreset?.id || "__NEW__"
  );
  const [channel, setChannel] = useState(defaultPreset?.channel || "LinkedIn");
  const [draftText, setDraftText] = useState(defaultPreset?.draftText || "");
  const [rawSummary, setRawSummary] = useState(defaultPreset?.rawSummary || "");
  const [claimAudit, setClaimAudit] = useState(defaultPreset?.claimAudit || []);
  const [checkDisclosure, setCheckDisclosure] = useState(true);
  const [showAllSpans, setShowAllSpans] = useState(false);
  const [showDefaultRules, setShowDefaultRules] = useState(false);

  const [saveOpen, setSaveOpen] = useState(isNewMode);
  const [saveHeadline, setSaveHeadline] = useState("");
  const [saveDate, setSaveDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [savedNotice, setSavedNotice] = useState(null);

  useEffect(() => {
    if (isNewMode) {
      setSelectedPresetId("__NEW__");
      setChannel("LinkedIn");
      setDraftText("");
      setRawSummary("");
      setClaimAudit([]);
      setCheckDisclosure(true);
      setSaveOpen(true);
    }
  }, [isNewMode]);

  const defaultBanned = useMemo(
    () => brandBrief.voice_rules.banned_cliches || [],
    [brandBrief]
  );
  const [customTerms, setCustomTerms] = useState([]);
  const [newBannedInput, setNewBannedInput] = useState("");
  const [feedbackMsg, setFeedbackMsg] = useState("");
  const feedbackTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current) window.clearTimeout(feedbackTimerRef.current);
    };
  }, []);

  const showFeedback = (msg) => {
    setFeedbackMsg(msg);
    if (feedbackTimerRef.current) window.clearTimeout(feedbackTimerRef.current);
    feedbackTimerRef.current = window.setTimeout(() => {
      setFeedbackMsg("");
    }, 2500);
  };

  const sampleTexts = useMemo(
    () => (brandBrief.approved_samples || []).map((s) => s.full_text),
    [brandBrief]
  );

  const activeBannedTerms = useMemo(
    () => [...defaultBanned, ...customTerms],
    [defaultBanned, customTerms]
  );

  const handleSelectPreset = (id) => {
    const found = presets.find((p) => p.id === id);
    if (!found) return;
    setSelectedPresetId(id);
    setChannel(found.channel);
    setDraftText(found.draftText);
    setRawSummary(found.rawSummary);
    setClaimAudit(found.claimAudit);
    setShowAllSpans(false);
  };

  const handleResetDraft = () => {
    handleSelectPreset(selectedPresetId);
    setCheckDisclosure(true);
    showFeedback("Draft reset");
  };

  const handleClearCustomRules = () => {
    setCustomTerms([]);
    showFeedback("Custom rules cleared");
  };

  const handleAddCustomRule = (e) => {
    e.preventDefault();
    const cleaned = newBannedInput.trim();
    if (!cleaned) return;
    const alreadyExists = activeBannedTerms.some(
      (t) => t.toLowerCase() === cleaned.toLowerCase()
    );
    if (!alreadyExists) {
      setCustomTerms((prev) => [...prev, cleaned]);
    }
    setNewBannedInput("");
  };

  const handleRemoveCustomRule = (term) => {
    setCustomTerms((prev) => prev.filter((t) => t !== term));
  };

  const result = useMemo(
    () =>
      evaluateDraftGates({
        draftText,
        channel,
        bannedTerms: activeBannedTerms,
        referenceTexts: [...sampleTexts, rawSummary].filter(Boolean),
        claimAudit,
        mandatoryDisclosure: brandBrief.disclosure_policy.standard_disclosure_line,
        checkDisclosure,
        sentenceRange,
      }),
    [
      draftText,
      channel,
      activeBannedTerms,
      sampleTexts,
      rawSummary,
      claimAudit,
      brandBrief,
      checkDisclosure,
      sentenceRange,
    ]
  );

  const handleInsertDisclosure = () => {
    const line = brandBrief.disclosure_policy.standard_disclosure_line;
    if (!line || draftText.includes(line)) return;
    setDraftText((prev) =>
      prev.trim() ? `${prev.trim()}\n\n${line}` : line
    );
  };

  const handleSaveToQueue = (e) => {
    e.preventDefault();
    if (!draftText.trim() || !onSaveDraft) return;
    const saved = onSaveDraft({
      headline: saveHeadline,
      publishDate: saveDate,
      channel,
      draftText,
      evalResult: result,
    });
    setSavedNotice({
      pieceId: saved?.piece_id || "DRAFT",
      passed: result.overallPassed,
    });
    setSaveHeadline("");
    setSaveOpen(false);
  };

  const issueCount =
    result.gate2Errors.length +
    result.gate3Errors.length +
    (checkDisclosure ? result.gate4Errors.length : 0);

  const overlapPct = result.overlap.maxOverlapPct;
  const overlapBarWidth = Math.min(100, (overlapPct / 15.0) * 100);
  const overlapBarColor =
    overlapPct >= 15.0
      ? "bg-[#F87171]"
      : overlapPct >= 12.0
      ? "bg-[#FBBF24]"
      : "bg-[#4ADE80]";
  const overlapTextColor =
    overlapPct >= 15.0
      ? "text-[#F87171]"
      : overlapPct >= 12.0
      ? "text-[#FBBF24]"
      : "text-[#4ADE80]";

  const matchedPhrases = result.overlap.matchedPhrases;
  const visibleSpans = showAllSpans
    ? matchedPhrases
    : matchedPhrases.slice(0, 10);
  const hiddenSpanCount = Math.max(0, matchedPhrases.length - 10);
  const xOverLimit = result.xCharCount - 280;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-7 bg-[#111113] border border-[#27272A] rounded-lg p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-[15px] font-semibold text-[#FAFAFA]">
                Draft Editor &amp; Live Rules
              </h2>
              <p className="mt-1 text-[12px] text-[#A1A1AA]">
                Checking against <span className="text-[#FAFAFA] font-medium">{brandBrief.brand_name}</span> ({defaultBanned.length} banned rules · {sampleTexts.length} sample posts)
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {feedbackMsg && (
                <span className="px-2.5 py-1 rounded bg-[#18181B] border border-[#27272A] font-mono text-[11px] text-[#4ADE80]">
                  {feedbackMsg}
                </span>
              )}
              <button
                type="button"
                onClick={handleResetDraft}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[12px] font-medium bg-[#18181B] text-[#FAFAFA] border border-[#27272A] hover:border-[#52525B]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Draft
              </button>
              <button
                type="button"
                disabled={customTerms.length === 0}
                onClick={handleClearCustomRules}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[12px] font-medium bg-[#18181B] text-[#A1A1AA] border border-[#27272A] hover:text-[#FAFAFA] disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Clear Custom Rules
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="space-y-1.5">
              <span className="block text-[11px] font-mono uppercase tracking-wider text-[#71717A]">
                Load Sample Draft
              </span>
              <select
                value={selectedPresetId}
                onChange={(e) => handleSelectPreset(e.target.value)}
                className="w-full px-3 py-2 rounded-md bg-[#09090B] border border-[#27272A] text-[13px] text-[#FAFAFA] focus:outline-none focus:border-[#A1A1AA]"
              >
                {presets.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1.5">
              <span className="block text-[11px] font-mono uppercase tracking-wider text-[#71717A]">
                Target Platform
              </span>
              <select
                value={channel}
                onChange={(e) => setChannel(e.target.value)}
                className="w-full px-3 py-2 rounded-md bg-[#09090B] border border-[#27272A] text-[13px] text-[#FAFAFA] focus:outline-none focus:border-[#A1A1AA]"
              >
                <option value="LinkedIn">LinkedIn</option>
                <option value="X">X (280-char limit)</option>
                <option value="Newsletter">Newsletter</option>
                <option value="Product_Blurb">Product Blurb</option>
              </select>
            </label>
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-mono uppercase tracking-wider text-[#71717A]">
                Draft Copy Editor
              </span>
              <div className="flex items-center gap-3">
                {!result.disclosurePresent && (
                  <button
                    type="button"
                    onClick={handleInsertDisclosure}
                    className="text-[11px] font-mono text-[#A1A1AA] hover:text-[#FAFAFA] underline underline-offset-2"
                  >
                    + Insert Disclosure Line
                  </button>
                )}
                <label className="inline-flex items-center gap-2 text-[12px] text-[#A1A1AA] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={checkDisclosure}
                    onChange={(e) => setCheckDisclosure(e.target.checked)}
                    className="accent-[#FAFAFA]"
                  />
                  Require AI Disclosure Line
                </label>
              </div>
            </div>
            <textarea
              rows={9}
              value={draftText}
              placeholder={`Write or paste a ${brandBrief.brand_name} draft here...`}
              onChange={(e) => {
                setDraftText(e.target.value);
                if (savedNotice) setSavedNotice(null);
              }}
              className="w-full p-4 rounded-md bg-[#09090B] border border-[#27272A] text-[13px] leading-relaxed text-[#FAFAFA] placeholder-[#71717A] font-sans focus:outline-none focus:border-[#A1A1AA]"
            />
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono tabular-nums text-[#71717A]">
              <span>
                {result.wordCount} words · {result.sentenceCount} sentences
              </span>
              {channel === "X" ? (
                <span
                  className={
                    xOverLimit > 0 ? "text-[#F87171] font-medium" : "text-[#4ADE80]"
                  }
                >
                  {xOverLimit > 0
                    ? `${result.xCharCount} / 280 chars — ${xOverLimit} over limit`
                    : `${result.xCharCount} / 280 chars`}
                </span>
              ) : (
                <span>{result.xCharCount} chars (excluding disclosure)</span>
              )}
            </div>
          </div>

          <div className="space-y-4 pt-2 border-t border-[#27272A]">
            <div className="space-y-2">
              <div className="text-[11px] font-mono uppercase tracking-wider text-[#71717A]">
                Custom Examiner Rules
              </div>
              <form onSubmit={handleAddCustomRule} className="flex gap-2">
                <input
                  type="text"
                  value={newBannedInput}
                  onChange={(e) => setNewBannedInput(e.target.value)}
                  placeholder='Add a phrase to block live, e.g. "best in Bengaluru"'
                  className="flex-1 px-3 py-2 rounded-md bg-[#09090B] border border-[#27272A] text-[13px] text-[#FAFAFA] placeholder-[#71717A] focus:outline-none focus:border-[#A1A1AA]"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-[13px] font-medium bg-[#FAFAFA] text-[#09090B] hover:bg-[#E4E4E7] shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  Block Phrase
                </button>
              </form>

              {customTerms.length > 0 ? (
                <div className="flex flex-wrap gap-2 pt-1">
                  {customTerms.map((term) => {
                    const hit = result.bannedHits.includes(term);
                    return (
                      <span
                        key={term}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-mono border ${
                          hit
                            ? "bg-[#450A0A] text-[#F87171] border-[#991B1B]"
                            : "bg-[#18181B] text-[#FAFAFA] border-[#27272A]"
                        }`}
                      >
                        {term}
                        <button
                          type="button"
                          onClick={() => handleRemoveCustomRule(term)}
                          className="hover:text-[#FAFAFA]"
                          aria-label={`Remove ${term}`}
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    );
                  })}
                </div>
              ) : (
                <p className="text-[12px] text-[#71717A]">
                  No custom phrases added yet. Add one above to test instant blocking.
                </p>
              )}
            </div>

            <div className="bg-[#09090B] border border-[#27272A] rounded-md">
              <button
                type="button"
                onClick={() => setShowDefaultRules((prev) => !prev)}
                className="w-full px-3.5 py-2.5 flex items-center justify-between text-[12px] text-[#A1A1AA] hover:text-[#FAFAFA]"
              >
                <span className="font-mono">
                  {defaultBanned.length} Default Brand Rules Active (
                  {showDefaultRules ? "Hide" : "Show"})
                </span>
                {showDefaultRules ? (
                  <ChevronUp className="w-4 h-4 text-[#71717A]" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-[#71717A]" />
                )}
              </button>
              {showDefaultRules && (
                <div className="px-3.5 pb-3.5 pt-1 border-t border-[#27272A] flex flex-wrap gap-1.5">
                  {defaultBanned.map((term) => {
                    const hit = result.bannedHits.includes(term);
                    return (
                      <span
                        key={term}
                        className={`px-2 py-0.5 rounded text-[11px] font-mono border ${
                          hit
                            ? "bg-[#450A0A] text-[#F87171] border-[#991B1B]"
                            : "bg-[#18181B] text-[#A1A1AA] border-[#27272A]"
                        }`}
                      >
                        {term}
                      </span>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="xl:col-span-5 space-y-6">
          <div className="bg-[#111113] border border-[#27272A] rounded-lg p-6 space-y-5">
            <div className="flex items-center justify-between gap-3">
              <span className="text-[12px] font-semibold uppercase tracking-wider text-[#A1A1AA]">
                Safety Evaluation
              </span>
              {onSaveDraft && (
                <button
                  type="button"
                  disabled={!draftText.trim()}
                  onClick={() => setSaveOpen((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[12px] font-medium bg-[#FAFAFA] text-[#09090B] hover:bg-[#E4E4E7] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <BookmarkCheck className="w-3.5 h-3.5" />
                  Save to Approvals Queue
                </button>
              )}
            </div>

            {saveOpen && (
              <form
                onSubmit={handleSaveToQueue}
                className="bg-[#09090B] border border-[#27272A] rounded-md p-4 space-y-3"
              >
                <div className="text-[12px] font-medium text-[#FAFAFA]">
                  Save Draft to {brandBrief.brand_name} Approvals Queue
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <input
                    type="text"
                    required
                    value={saveHeadline}
                    onChange={(e) => setSaveHeadline(e.target.value)}
                    placeholder="Short headline..."
                    className="sm:col-span-2 px-3 py-1.5 rounded bg-[#111113] border border-[#27272A] text-[12px] text-[#FAFAFA] placeholder-[#71717A] focus:outline-none focus:border-[#A1A1AA]"
                  />
                  <input
                    type="date"
                    required
                    value={saveDate}
                    onChange={(e) => setSaveDate(e.target.value)}
                    className="px-2.5 py-1.5 rounded bg-[#111113] border border-[#27272A] text-[12px] font-mono text-[#FAFAFA] focus:outline-none focus:border-[#A1A1AA]"
                  />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-mono text-[#71717A]">
                    Status: Needs Manager Approval · Check:{" "}
                    {result.overallPassed ? "Passed" : "Blocked"}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSaveOpen(false)}
                      className="px-2.5 py-1 rounded text-[11px] bg-[#18181B] text-[#A1A1AA] border border-[#27272A] hover:text-[#FAFAFA]"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-3 py-1 rounded text-[11px] font-medium bg-[#FAFAFA] text-[#09090B] hover:bg-[#E4E4E7]"
                    >
                      Confirm Save
                    </button>
                  </div>
                </div>
              </form>
            )}

            {savedNotice && (
              <div className="bg-[#052E16] border border-[#166534] rounded-md px-4 py-3 flex items-center justify-between gap-3">
                <div className="text-[12px] text-[#4ADE80]">
                  Saved to Drafts &amp; Approvals ({savedNotice.pieceId} ·{" "}
                  {savedNotice.passed ? "Passed" : "Blocked"})
                </div>
                {onNavigate && (
                  <button
                    type="button"
                    onClick={() => onNavigate("/content")}
                    className="inline-flex items-center gap-1 text-[12px] font-medium text-[#FAFAFA] hover:underline shrink-0"
                  >
                    Open Queue
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}

            {result.overallPassed ? (
              <div className="bg-[#052E16] border border-[#166534] rounded-md p-4">
                <div className="text-[14px] font-semibold text-[#4ADE80]">
                  Ready for Manager Review
                </div>
                <p className="mt-1 text-[12px] text-[#4ADE80]/90">
                  All active safety checks passed.
                </p>
              </div>
            ) : (
              <div className="bg-[#450A0A] border border-[#991B1B] rounded-md p-4">
                <div className="text-[14px] font-semibold text-[#F87171]">
                  Blocked — {issueCount} {issueCount === 1 ? "Issue" : "Issues"} Found
                </div>
                <p className="mt-1 text-[12px] text-[#F87171]/90">
                  Fix the flagged check(s) below before approval.
                </p>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div className="bg-[#09090B] border border-[#27272A] rounded-md p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-[#A1A1AA] font-medium">
                    Copy Overlap
                  </span>
                  <span
                    title="Deterministic 4-gram overlap against sample posts & source summary"
                    className="text-[#71717A] hover:text-[#FAFAFA] cursor-help"
                  >
                    <HelpCircle className="w-3.5 h-3.5" />
                  </span>
                </div>
                <div className="flex items-baseline justify-between gap-2">
                  <span
                    className={`text-[22px] font-mono font-semibold tabular-nums ${overlapTextColor}`}
                  >
                    {overlapPct.toFixed(2)}%
                  </span>
                  <span className="text-[11px] font-mono text-[#71717A] tabular-nums">
                    15.0% max limit
                  </span>
                </div>
                <div className="w-full h-1.5 bg-[#18181B] rounded-sm overflow-hidden border border-[#27272A]">
                  <div
                    className={`h-full ${overlapBarColor}`}
                    style={{ width: `${overlapBarWidth}%` }}
                  />
                </div>
              </div>

              <div className="bg-[#09090B] border border-[#27272A] rounded-md p-4 space-y-2.5">
                <div className="text-[11px] text-[#A1A1AA] font-medium">
                  Avg Sentence Length
                </div>
                <div
                  className={`text-[22px] font-mono font-semibold tabular-nums ${
                    result.avgSentenceWords < sentenceRange.min ||
                    result.avgSentenceWords > sentenceRange.max
                      ? "text-[#F87171]"
                      : "text-[#FAFAFA]"
                  }`}
                >
                  {result.avgSentenceWords} words
                </div>
                <div className="text-[11px] font-mono text-[#71717A] tabular-nums">
                  Target {sentenceRange.min}–{sentenceRange.max} · {result.wordCount} total
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <div className="bg-[#09090B] border border-[#27272A] rounded-md p-4 space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="text-[12px] font-medium text-[#FAFAFA]">
                      1. Brand Voice &amp; Banned Words
                    </div>
                    <div className="text-[11px] text-[#71717A]">
                      Checks banned phrases, emoji limits, and sentence length
                    </div>
                  </div>
                  <StatusBadge label={result.gate2Passed ? "Passed" : "Blocked"} />
                </div>
                {result.gate2Errors.length > 0 && (
                  <ul className="text-[12px] text-[#F87171] space-y-1 font-mono pt-1">
                    {result.gate2Errors.map((err) => (
                      <li key={err}>• {err}</li>
                    ))}
                  </ul>
                )}
                {result.bannedHits.length > 0 && (
                  <div className="text-[12px] text-[#F87171] font-mono">
                    Matched banned words: {result.bannedHits.join(", ")}
                  </div>
                )}
              </div>

              <div className="bg-[#09090B] border border-[#27272A] rounded-md p-4 space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="text-[12px] font-medium text-[#FAFAFA]">
                      2. Originality &amp; Fact Safety
                    </div>
                    <div className="text-[11px] text-[#71717A]">
                      Blocks copy overlap ≥ 15% and unverified/invented claims
                    </div>
                  </div>
                  <StatusBadge label={result.gate3Passed ? "Passed" : "Blocked"} />
                </div>
                {result.gate3Errors.length > 0 && (
                  <ul className="text-[12px] text-[#F87171] space-y-1 font-mono pt-1">
                    {result.gate3Errors.map((err) => (
                      <li key={err}>• {err}</li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="bg-[#09090B] border border-[#27272A] rounded-md p-4 space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="text-[12px] font-medium text-[#FAFAFA]">
                      3. AI Disclosure Line
                    </div>
                    <div className="text-[11px] text-[#71717A]">
                      {checkDisclosure
                        ? "Verifies StoryStack's mandatory AI-assistance disclosure"
                        : "Optional detection while enforcement toggle is off"}
                    </div>
                  </div>
                  <StatusBadge
                    label={
                      !checkDisclosure
                        ? "Bypassed"
                        : result.gate4Passed
                        ? "Passed"
                        : "Blocked"
                    }
                    tone={!checkDisclosure ? "neutral" : undefined}
                  />
                </div>
                {!checkDisclosure ? (
                  <p className="text-[12px] text-[#71717A] pt-1">
                    {result.disclosurePresent
                      ? "Enforcement disabled — disclosure text present in draft"
                      : "Enforcement disabled — skipped"}
                  </p>
                ) : (
                  result.gate4Errors.length > 0 && (
                    <ul className="text-[12px] text-[#F87171] space-y-1 font-mono pt-1">
                      {result.gate4Errors.map((err) => (
                        <li key={err}>• {err}</li>
                      ))}
                    </ul>
                  )
                )}
              </div>
            </div>

            {matchedPhrases.length > 0 && (
              <div className="bg-[#09090B] border border-[#27272A] rounded-md p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-[#A1A1AA]">
                    Overlapping Phrases Detected ({matchedPhrases.length})
                  </span>
                  {hiddenSpanCount > 0 && (
                    <button
                      type="button"
                      onClick={() => setShowAllSpans((prev) => !prev)}
                      className="text-[11px] font-mono text-[#FAFAFA] underline underline-offset-2 hover:text-[#A1A1AA]"
                    >
                      {showAllSpans ? "Show less" : `+${hiddenSpanCount} more`}
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {visibleSpans.map((gram) => (
                    <span
                      key={gram}
                      className="px-2 py-0.5 rounded bg-[#18181B] border border-[#27272A] font-mono text-[11px] text-[#FBBF24]"
                    >
                      {gram}
                    </span>
                  ))}
                  {!showAllSpans && hiddenSpanCount > 0 && (
                    <button
                      type="button"
                      onClick={() => setShowAllSpans(true)}
                      className="px-2 py-0.5 rounded bg-[#18181B] border border-[#27272A] font-mono text-[11px] text-[#FAFAFA] hover:border-[#52525B]"
                    >
                      +{hiddenSpanCount} more
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
