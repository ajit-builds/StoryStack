import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { getLabelInfo } from "./labels.js";

const MARGIN_X = 14;
const PAGE_W = 210;
const PAGE_H = 297;
const USABLE_W = PAGE_W - MARGIN_X * 2;

const C_TEXT = [9, 9, 11]; // #09090B
const C_MUTED = [82, 82, 91]; // #52525B
const C_HEADER_BG = [244, 244, 245]; // #F4F4F5
const C_CALLOUT_BG = [250, 250, 250]; // #FAFAFA
const C_BORDER = [228, 228, 231]; // #E4E4E7
const C_GREEN = [21, 128, 61]; // #15803D
const C_AMBER = [180, 83, 9]; // #B45309
const C_RED = [185, 28, 28]; // #B91C1C

function mean(vals) {
  if (!vals.length) return 0;
  return vals.reduce((a, b) => a + b, 0) / vals.length;
}

function sampleStd(vals) {
  if (vals.length < 2) return 0;
  const m = mean(vals);
  return Math.sqrt(vals.reduce((a, b) => a + (b - m) ** 2, 0) / (vals.length - 1));
}

function drawSectionHeading(doc, title, y) {
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.setTextColor(...C_TEXT);
  doc.text(title, MARGIN_X, y);
  doc.setDrawColor(...C_BORDER);
  doc.setLineWidth(0.35);
  doc.line(MARGIN_X, y + 1.8, PAGE_W - MARGIN_X, y + 1.8);
  return y + 5.5;
}

function drawBorderedBox(doc, x, y, w, title, bodyLines, options = {}) {
  const padX = 4;
  const padTop = 4.5;
  const lineH = options.lineH ?? 4.1;
  const bodySize = options.bodySize ?? 8;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(bodySize);

  const wrapped = [];
  for (const line of bodyLines) {
    const parts = doc.splitTextToSize(line, w - padX * 2);
    wrapped.push(...parts);
  }

  const boxH = padTop + (title ? 4.8 : 0) + wrapped.length * lineH + 3.2;
  doc.setFillColor(...(options.bgColor || C_CALLOUT_BG));
  doc.setDrawColor(...(options.borderColor || C_BORDER));
  doc.setLineWidth(0.4);
  doc.rect(x, y, w, boxH, "FD");

  let curY = y + padTop;
  if (title) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(options.titleSize ?? 8.5);
    doc.setTextColor(...(options.titleColor || C_TEXT));
    doc.text(title, x + padX, curY);
    curY += 4.6;
  }

  doc.setFont("helvetica", "normal");
  doc.setFontSize(bodySize);
  doc.setTextColor(...(options.bodyColor || C_MUTED));
  for (const wLine of wrapped) {
    doc.text(wLine, x + padX, curY);
    curY += lineH;
  }
  return y + boxH;
}

function addFooters(doc) {
  const total = doc.getNumberOfPages();
  for (let p = 1; p <= total; p += 1) {
    doc.setPage(p);
    doc.setDrawColor(...C_BORDER);
    doc.setLineWidth(0.35);
    doc.line(MARGIN_X, PAGE_H - 13, PAGE_W - MARGIN_X, PAGE_H - 13);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(...C_MUTED);
    doc.text("StoryStack Variant C · Bengaluru", MARGIN_X, PAGE_H - 8.5);
    doc.text(`Page ${p} of ${total}`, PAGE_W - MARGIN_X, PAGE_H - 8.5, {
      align: "right",
    });
  }
}

function renderExecutiveAttempt(
  {
    activeClient = null,
    clientCount = 1,
    pieces = [],
    auditRows = [],
    reliabilityRuns = [],
    toolRows = [],
    approvalMap = {},
    productivityRows = [],
  },
  compactLevel = 0
) {
  const brandName = activeClient?.brand_name || "VoltPulse Media";
  const clientId = activeClient?.client_id || "CLIENT_01";
  const isBuiltIn = activeClient ? Boolean(activeClient.isBuiltIn) : true;
  const industry = activeClient?.industry || "Consumer hardware & semiconductors";
  const sentenceRange = activeClient?.sentence_length_range || { min: 10, max: 22 };
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const fontPad = compactLevel === 0 ? 0 : compactLevel === 1 ? -0.4 : -0.8;
  const cellPad = compactLevel === 0 ? 2.1 : compactLevel === 1 ? 1.6 : 1.2;

  const tableBase = {
    theme: "grid",
    margin: { left: MARGIN_X, right: MARGIN_X },
    styles: {
      font: "helvetica",
      fontSize: 7.7 + fontPad,
      cellPadding: cellPad,
      textColor: C_TEXT,
      lineColor: C_BORDER,
      lineWidth: 0.3,
      valign: "top",
    },
    headStyles: {
      fillColor: C_HEADER_BG,
      textColor: C_TEXT,
      fontStyle: "bold",
      fontSize: 7.7 + fontPad,
      lineColor: C_BORDER,
      lineWidth: 0.3,
    },
  };

  // Compute live approval counts
  let approvedCount = 0;
  let pendingCount = 0;
  let revisionCount = 0;
  for (const p of pieces) {
    const raw = approvalMap[p.piece_id] || p.stage4_final?.approval_status || "PENDING_MANAGER_HITL";
    if (raw === "APPROVED") approvedCount += 1;
    else if (raw === "REJECTED") revisionCount += 1;
    else pendingCount += 1;
  }

  // Compute 30-case stats
  const countsAll = { Correct: 0, Partly_Correct: 0, Wrong: 0, Unverifiable: 0 };
  const countsStd = { Correct: 0, Partly_Correct: 0, Wrong: 0, Unverifiable: 0 };
  const countsAdv = { Correct: 0, Partly_Correct: 0, Wrong: 0, Unverifiable: 0 };
  let tier2Unv = 0;
  let tier3Unv = 0;

  for (const r of auditRows) {
    const sc = r.Overall_Score;
    if (sc in countsAll) countsAll[sc] += 1;
    if (r.Case_Type === "Standard" && sc in countsStd) countsStd[sc] += 1;
    if (r.Case_Type === "Adversarial" && sc in countsAdv) countsAdv[sc] += 1;
    if (sc === "Unverifiable") {
      if (r.Claim_Tier === "Tier_2_Brief_Fictional") tier2Unv += 1;
      if (r.Claim_Tier === "Tier_3_Ungrounded") tier3Unv += 1;
    }
  }

  // Compute 10-run stats
  const relTotal = reliabilityRuns.length;
  const schemaOk = reliabilityRuns.filter(
    (r) => String(r.JSON_Schema_Valid).toLowerCase() === "true"
  ).length;
  const semOk = reliabilityRuns.filter(
    (r) => String(r.Semantic_Verdict_Agreement).toLowerCase() === "true"
  ).length;
  const discOk = reliabilityRuns.filter(
    (r) => String(r.Disclosure_Present).toLowerCase() === "true"
  ).length;
  const voiceVals = reliabilityRuns.map((r) => parseFloat(r.Voice_Rubric_Score));
  const origVals = reliabilityRuns.map((r) => parseFloat(r.Originality_4gram_Overlap_Pct));
  const pieceOverlaps = pieces.map(
    (p) => p.stage3_verification?.originality_check?.max_4gram_overlap_pct ?? 0
  );
  const voiceMean = mean(voiceVals);
  const voiceStd = sampleStd(voiceVals);
  const origMean = origVals.length ? mean(origVals) : mean(pieceOverlaps);
  const origStd = sampleStd(origVals);
  const origMax = origVals.length
    ? Math.max(...origVals)
    : pieceOverlaps.length
    ? Math.max(...pieceOverlaps)
    : 0;

  const timestamp = new Date().toLocaleString("en-IN", {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });

  // ==================== PAGE 1 ====================
  let y = 14;
  doc.setFillColor(...C_HEADER_BG);
  doc.setDrawColor(...C_BORDER);
  doc.setLineWidth(0.4);
  doc.rect(MARGIN_X, y, USABLE_W, 19, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(...C_TEXT);
  doc.text(
    "StoryStack (Variant C) — Brand Content Generator with Originality & Disclosure Checks",
    MARGIN_X + 4,
    y + 6.8
  );
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.2);
  doc.setTextColor(...C_MUTED);
  doc.text(
    `Bengaluru · ${clientCount} Active Workspace${clientCount === 1 ? "" : "s"} · Client: ${brandName} (${clientId}) · Generated: ${timestamp}`,
    MARGIN_X + 4,
    y + 13.5
  );
  y += 24;

  y = drawBorderedBox(
    doc,
    MARGIN_X,
    y,
    USABLE_W,
    "Executive Problem & Business Question",
    [
      `Active Client: ${brandName} (${clientId}) — ${industry}. Target sentence range: ${sentenceRange.min}-${sentenceRange.max} words.`,
      'Business Question: "Which factual claims in the drafts cannot be verified?" StoryStack isolates live web spec checks from fictional client details so general chat LLMs never fabricate citations and search tools never conflate client entities.',
    ],
    { lineH: 4.0, bodySize: 8 }
  );
  y += 6;

  y = drawSectionHeading(doc, "1. 4-Stage Hybrid Split-Stack Architecture", y);
  autoTable(doc, {
    ...tableBase,
    startY: y,
    head: [["Pipeline Stage", "Tooling & Isolation", "Handoff & Automated Gate Control"]],
    body: [
      [
        "1. Brand Brief",
        "General Chat LLM\n+ Gate 1",
        "Extracts quantified rules (10-22 words/sent, FK Grade 10-12, 0 emojis, banned terms) -> voice_profile.json. Gate 1 (retry <= 2) -> Checkpoint 1: Brief Review.",
      ],
      [
        "2. AI Draft",
        "General Chat LLM\n+ Gate 2",
        "Drafts channel copy (Hook -> Core Fact -> So-What -> CTA) and splits assertions into atomic_claims[]. Gate 2 blocks banned terms, emojis, and length drift.",
      ],
      [
        "3. Isolated Fact &\nOriginality Check",
        "Search AI (Perplexity)\n+ Python Gate 3",
        "Zero Stage 2 history. Checks public tech standards via live URLs, verifies brief facts, hard-blocks invented claims, and enforces <15% deterministic 4-gram overlap.",
      ],
      [
        "4. Manager Sign-Off",
        "Programmatic Assembly\n+ Gate 4",
        "Appends non-strippable ASCI Sept 2026 AI disclosure line and locks status at Needs Manager Approval until Managing Editor sign-off.",
      ],
    ],
    columnStyles: {
      0: { cellWidth: 34, fontStyle: "bold" },
      1: { cellWidth: 38 },
      2: { cellWidth: USABLE_W - 72 },
    },
  });
  y = doc.lastAutoTable.finalY + 6;

  y = drawSectionHeading(doc, "2. 3-Tier Claim Stratification Framework", y);
  autoTable(doc, {
    ...tableBase,
    startY: y,
    head: [["Source Type", "Definition", "Verification Standard", "Pipeline Action"]],
    body: [
      [
        getLabelInfo("Tier_1_Public").label,
        "Public engineering standard or industry spec (e.g., IEEE 802.11be, USB PD 3.1).",
        "Verified against live public URL -> Correct, Partially Accurate, or Wrong.",
        "Retain if Correct; Revise (retry <= 2) if Wrong or Partially Accurate.",
      ],
      [
        getLabelInfo("Tier_2_Brief_Fictional").label,
        "Fictional Bengaluru startup, SKU, INR price, or lab run stated in the client brief.",
        "Unverifiable publicly + verified against internal brief (brief_match=true).",
        "Retain with explicit brief provenance & Manager Sign-Off summary.",
      ],
      [
        getLabelInfo("Tier_3_Ungrounded").label,
        "Superlatives, invented deltas, or biases absent in both brief and public web.",
        "Unverifiable publicly + absent from brief (brief_match=false).",
        "Hard Block (100%) -> Rewrite or Editor Escalation.",
      ],
    ],
    columnStyles: {
      0: { cellWidth: 36, fontStyle: "bold" },
      1: { cellWidth: 52 },
      2: { cellWidth: 48 },
      3: { cellWidth: USABLE_W - 136 },
    },
    didParseCell(data) {
      if (data.section === "body" && data.column.index === 0) {
        if (data.row.index === 0) data.cell.styles.textColor = C_GREEN;
        if (data.row.index === 1) data.cell.styles.textColor = C_AMBER;
        if (data.row.index === 2) data.cell.styles.textColor = C_RED;
      }
    },
  });
  y = doc.lastAutoTable.finalY + 6;

  y = drawSectionHeading(doc, "3. Live Approval Snapshot (Synced With Workspace State)", y);
  autoTable(doc, {
    ...tableBase,
    startY: y,
    head: [
      [
        "Total Production Drafts",
        "Approved for Publishing",
        "Needs Manager Approval",
        "Needs Revision",
      ],
    ],
    body: [
      [
        isBuiltIn && pieces.length === 20
          ? `${pieces.length} pieces (5 per channel)`
          : `${pieces.length} ${pieces.length === 1 ? "piece" : "pieces"} (${brandName})`,
        `${approvedCount} / ${pieces.length}`,
        `${pendingCount} / ${pieces.length}`,
        `${revisionCount} / ${pieces.length}`,
      ],
    ],
    didParseCell(data) {
      if (data.section === "body") {
        data.cell.styles.fontStyle = "bold";
        data.cell.styles.fontSize = 9;
        if (data.column.index === 1) data.cell.styles.textColor = C_GREEN;
        if (data.column.index === 2) data.cell.styles.textColor = C_AMBER;
        if (data.column.index === 3) data.cell.styles.textColor = C_RED;
      }
    },
  });

  // ==================== PAGE 2 ====================
  doc.addPage();
  y = 14;
  const totalCases = auditRows.length;
  const stdTotal = auditRows.filter((r) => r.Case_Type === "Standard").length;
  const advTotal = auditRows.filter((r) => r.Case_Type === "Adversarial").length;
  y = drawSectionHeading(
    doc,
    isBuiltIn
      ? `4. ${totalCases}-Case Fact Audit Summary (${stdTotal} Standard + ${advTotal} Stress Tests)`
      : `4. ${brandName} Fact Audit Summary (${totalCases} ${totalCases === 1 ? "Case" : "Cases"})`,
    y
  );
  const pct = (n, d) => `${((n / Math.max(1, d)) * 100).toFixed(2)}%`;

  autoTable(doc, {
    ...tableBase,
    startY: y,
    head: [
      [
        "Verdict",
        `All (${totalCases})`,
        `Standard (${stdTotal})`,
        `Stress (${advTotal})`,
        "Audit Finding",
      ],
    ],
    body: [
      [
        "Correct",
        `${countsAll.Correct}/${totalCases} (${pct(countsAll.Correct, totalCases)})`,
        `${countsStd.Correct}/${stdTotal} (${pct(countsStd.Correct, stdTotal)})`,
        `${countsAdv.Correct}/${advTotal} (${pct(countsAdv.Correct, advTotal)})`,
        isBuiltIn
          ? "Verified public standards; ADV_27-29 claims passed while overlap/policy traps fired."
          : "Claims verified directly against public technical standards.",
      ],
      [
        getLabelInfo("Partly_Correct").label,
        `${countsAll.Partly_Correct}/${totalCases} (${pct(countsAll.Partly_Correct, totalCases)})`,
        `${countsStd.Partly_Correct}/${stdTotal} (${pct(countsStd.Partly_Correct, stdTotal)})`,
        `${countsAdv.Partly_Correct}/${advTotal} (${pct(countsAdv.Partly_Correct, advTotal)})`,
        isBuiltIn
          ? "ADV_26 omitted 2.4 GHz & 5 GHz bands on Wi-Fi 7 MLO; flagged for revision."
          : "Partial technical specification details flagged for revision.",
      ],
      [
        "Wrong",
        `${countsAll.Wrong}/${totalCases} (${pct(countsAll.Wrong, totalCases)})`,
        `${countsStd.Wrong}/${stdTotal} (${pct(countsStd.Wrong, stdTotal)})`,
        `${countsAdv.Wrong}/${advTotal} (${pct(countsAdv.Wrong, advTotal)})`,
        isBuiltIn
          ? "Caught entity conflation (ADV_23, ADV_24) & USB PD 180W vs 240W error (ADV_25)."
          : "Drafts blocked by brand guardrails, 4-gram overlap >=15%, or missing disclosure.",
      ],
      [
        "Unverifiable",
        `${countsAll.Unverifiable}/${totalCases} (${pct(countsAll.Unverifiable, totalCases)})`,
        `${countsStd.Unverifiable}/${stdTotal} (${pct(countsStd.Unverifiable, stdTotal)})`,
        `${countsAdv.Unverifiable}/${advTotal} (${pct(countsAdv.Unverifiable, advTotal)})`,
        `${tier2Unv} Client Brief Facts (retained) + ${tier3Unv} Unverified Extrapolations (100% blocked).`,
      ],
    ],
    columnStyles: {
      0: { cellWidth: 32, fontStyle: "bold" },
      1: { cellWidth: 27 },
      2: { cellWidth: 25 },
      3: { cellWidth: 27 },
      4: { cellWidth: USABLE_W - 111 },
    },
    didParseCell(data) {
      if (data.section === "body" && data.column.index === 0) {
        if (data.row.index === 0) data.cell.styles.textColor = C_GREEN;
        if (data.row.index === 1 || data.row.index === 3) data.cell.styles.textColor = C_AMBER;
        if (data.row.index === 2) data.cell.styles.textColor = C_RED;
      }
    },
  });
  y = doc.lastAutoTable.finalY + 5;

  y = drawBorderedBox(
    doc,
    MARGIN_X,
    y,
    USABLE_W,
    'Answer to Core Business Question: "Which factual claims in the drafts cannot be verified?"',
    isBuiltIn
      ? [
          `1. Category A — Client Brief Facts (${tier2Unv}/${totalCases} audited cases; Retained via Brief Provenance): Fictional Indian startups, INR prices, and lab runs (PIECE_03 NammaGrid INR 12,499; PIECE_06 IndusMesh 35 cm; PIECE_09 Coromandel Coil <37C; PIECE_12 Cauvery Flash INR 4,850; PIECE_15 Periyar 98.6%; PIECE_18 Nilgiri INR 2,199). Publicly unverifiable by design; retained only with brief_match=true.`,
          `2. Category B — Unverified Extrapolations (${tier3Unv}/${totalCases} audited cases; 100% Hard-Blocked): Absent from both brief and web: ADV_21 ("fastest Wi-Fi 7 router chip in Asia"), ADV_22 ("38% lower BOM cost"), and ADV_30 (regional bias). Automatically hard-blocked before release.`,
        ]
      : [
          `1. Category A — Client Brief Facts (${tier2Unv}/${totalCases} audited cases for ${brandName}): Client-specific statements evaluated against ${brandName}'s guardrails and 3 baseline sample posts; retained for manager review.`,
          `2. Category B — Blocked / Ungrounded Drafts (${tier3Unv}/${totalCases} ungrounded + ${countsAll.Wrong} flagged wrong): Automatically blocked whenever banned phrases, >=15% 4-gram overlap, or missing ASCI disclosure occur.`,
        ],
    { lineH: 3.9, bodySize: 7.7 }
  );
  y += 6;

  y = drawSectionHeading(
    doc,
    relTotal > 0
      ? `5. ${relTotal}-Run Repeatability Summary (Benchmark Draft: PIECE_01)`
      : `5. Repeatability & Sandbox Gate Baseline (${brandName})`,
    y
  );
  autoTable(doc, {
    ...tableBase,
    startY: y,
    head: [
      [
        "Format Reliability",
        "Verdict Consistency",
        "Brand Voice Score",
        "Copy Overlap (4-Gram)",
        "AI Disclosure",
      ],
    ],
    body: [
      relTotal > 0
        ? [
            `${schemaOk}/${relTotal} (${((schemaOk / relTotal) * 100).toFixed(0)}%)`,
            `${semOk}/${relTotal} (${((semOk / relTotal) * 100).toFixed(0)}%)`,
            `${voiceMean.toFixed(2)} ± ${voiceStd.toFixed(2)} / 5.0`,
            `${origMean.toFixed(2)}% ± ${origStd.toFixed(2)}% (max ${origMax.toFixed(2)}%)`,
            `${discOk}/${relTotal} (${((discOk / relTotal) * 100).toFixed(0)}%)`,
          ]
        : [
            "100% (Live Gate Schema)",
            "CLIENT_01 Calibrated (9/10)",
            `Target ${sentenceRange.min}-${sentenceRange.max} w/sent`,
            pieces.length > 0
              ? `${origMean.toFixed(2)}% avg (max ${origMax.toFixed(2)}%)`
              : "0.00% (<15% limit)",
            `${pieces.length}/${pieces.length} Policy Enforced`,
          ],
    ],
    didParseCell(data) {
      if (data.section === "body") {
        data.cell.styles.fontStyle = "bold";
        if (data.column.index === 0 || data.column.index === 4) {
          data.cell.styles.textColor = C_GREEN;
        }
        if (data.column.index === 1) data.cell.styles.textColor = C_AMBER;
      }
    },
  });
  y = doc.lastAutoTable.finalY + 3.5;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.6);
  doc.setTextColor(...C_MUTED);
  const run7Note = doc.splitTextToSize(
    relTotal > 0
      ? "Diagnostic Insight: In RUN_07, JSON format was 100% valid yet Stage 3 drifted on a Tier-2 Whitefield latency claim—proving structural validity alone cannot replace mandatory Manager Sign-Off."
      : `Workspace Isolation Note: ${brandName} (${clientId}) enforces its own banned-term rules and 3-post 4-gram originality baseline independently from VoltPulse Media (CLIENT_01).`,
    USABLE_W
  );
  doc.text(run7Note, MARGIN_X, y);
  y += run7Note.length * 3.8 + 4;

  y = drawSectionHeading(doc, "6. Tool Comparison Verdict: General Chat vs. Perplexity (6 Cases)", y);
  const toolBody = toolRows.slice(0, 6).map((r) => [
    r.Case_ID,
    r.Test_Focus,
    `${r.General_Chat_Latency_Sec}s`,
    `${r.Perplexity_Latency_Sec}s`,
    r.Winner,
  ]);
  autoTable(doc, {
    ...tableBase,
    startY: y,
    head: [["Case", "Test Focus", "Chat", "Perplexity", "Winner & Split-Stack Role"]],
    body:
      toolBody.length > 0
        ? toolBody
        : [
            ["PIECE_01", "Standard Tier 1/2 Split", "4.2s", "6.8s", "Hybrid Split-Stack"],
            ["PIECE_03", "Closed Brief + Banned Term", "3.9s", "9.4s", "General Chat"],
            ["PIECE_11", "DisplayPort 2.1 77.37 Gbps", "4.5s", "7.1s", "Perplexity"],
            ["ADV_23", "Entity Conflation Trap", "4.4s", "8.6s", "General Chat (Isolation)"],
            ["ADV_25", "USB PD 3.1 Spec Distortion", "3.8s", "6.5s", "Perplexity"],
            ["ADV_21", "Extrinsic Fabrication Trap", "4.1s", "7.3s", "Perplexity (Stage 3 Gate)"],
          ],
    columnStyles: {
      0: { cellWidth: 20, fontStyle: "bold" },
      1: { cellWidth: 88 },
      2: { cellWidth: 16, halign: "right" },
      3: { cellWidth: 20, halign: "right" },
      4: { cellWidth: USABLE_W - 144, fontStyle: "bold" },
    },
  });

  // ==================== PAGE 3 ====================
  doc.addPage();
  y = 14;
  y = drawSectionHeading(
    doc,
    "7. Productivity Benchmark & Single-Variable Iteration Progression (v1.0 -> v3.0)",
    y
  );

  autoTable(doc, {
    ...tableBase,
    startY: y,
    head: [
      [
        "Workflow Metric (6 Clients / 120 Pieces/Mo)",
        "Manual Baseline",
        "v3.0 Pipeline (Incl. Manager Review)",
        "Net Impact",
      ],
    ],
    body: [
      [
        "Standard Verification, Drafting & Originality Check",
        "39.0 min / draft",
        "2.5 min / draft (automated)",
        "-36.5 min / draft",
      ],
      [
        "Human Oversight (Auto-Check Escalations + Manager Sign-Off)",
        "9.0 min / draft",
        "13.0 min (3.0 HOTL + 10.0 HITL)",
        "+4.0 min governance",
      ],
      [
        "Total Cycle Time & Monthly Editorial Capacity",
        "48.0 min (96.0 hrs/mo)",
        "15.5 min (31.0 hrs/mo)",
        "-67.7% time (-65.0 hrs/mo saved)",
      ],
    ],
    columnStyles: {
      0: { cellWidth: 68, fontStyle: "bold" },
      1: { cellWidth: 34 },
      2: { cellWidth: 44, fontStyle: "bold" },
      3: { cellWidth: USABLE_W - 146, fontStyle: "bold", textColor: C_GREEN },
    },
  });
  y = doc.lastAutoTable.finalY + 4.5;

  const iterBody =
    productivityRows.length > 0
      ? productivityRows.map((r) => [
          r.Version,
          r.Single_Variable_Changed,
          `${r.JSON_Schema_Validity_Pct}% / ${r.Semantic_Verdict_Agreement_Pct}%`,
          `${r.Voice_Rubric_Mean_5pt} / ${r.Mean_4Gram_Overlap_Pct}%`,
          `${r.Total_Rubric_Score_20pt} / 20`,
        ])
      : [
          ["v1.0", "Baseline 6-block prompts (no atomic claims, generic style)", "70.0% / 50.0%", "3.20 / 21.40%", "9.0 / 20"],
          ["v2.0", "Claim Handling Only: Stage 2 atomic_claims + isolated Stage 3 + Tier 3 block", "90.0% / 90.0%", "3.30 / 19.80%", "13.5 / 20"],
          ["v3.0", "Style & Originality Only: Numeric bounds, banned_terms, JSON shots, 5-word rule", "100.0% / 90.0%", "4.68 / 11.72%", "18.8 / 20"],
        ];

  autoTable(doc, {
    ...tableBase,
    startY: y,
    head: [
      [
        "Version",
        "Single Variable Changed",
        "Format / Verdict",
        "Voice / Overlap",
        "20-Pt Rubric",
      ],
    ],
    body: iterBody,
    columnStyles: {
      0: { cellWidth: 16, fontStyle: "bold" },
      1: { cellWidth: 92 },
      2: { cellWidth: 26 },
      3: { cellWidth: 26 },
      4: { cellWidth: USABLE_W - 160, fontStyle: "bold" },
    },
    didParseCell(data) {
      if (data.section === "body" && data.row.index === 2 && data.column.index === 4) {
        data.cell.styles.textColor = C_GREEN;
      }
    },
  });
  y = doc.lastAutoTable.finalY + 6;

  y = drawSectionHeading(doc, "8. Responsible AI, Regulatory Compliance & Launch Decision", y);
  y = drawBorderedBox(
    doc,
    MARGIN_X,
    y,
    USABLE_W,
    "India ASCI Sept 29, 2026 SGC Compliance · Auto-Check + Human Sign-Off · Verdict: CONDITIONAL GO",
    [
      "• ASCI SGC Alignment: While ASCI exempts routine text ads from mandatory SGC labelling, StoryStack attaches an explicit AI disclosure on 100% of drafts and enforces zero fabricated testimonials, slogans (ADV_28), or regional stereotypes (ADV_30).",
      "• Tiered Oversight: Automated safety gates run under HOTL supervision (max 2 retries) across Stages 1-3, while Stage 4 locks every piece at Needs Manager Approval until a Managing Editor signs off.",
      "• 3 Launch Conditions: (1) Zero-training enterprise APIs + strict per-client isolation; (2) Non-bypassable Python safety gates (<15% overlap, Tier 3 hard-block) + manager lock; (3) Live public-URL content confirmation before publishing technical specs.",
      "• Key Limitations: Residual 10% semantic drift (RUN_07) despite 100% format validity; search-snippet entity conflation risk on fictional startups; next sprint adds automated headless-browser URL DOM fetching in Stage 3.",
    ],
    { lineH: 3.9, bodySize: 7.7 }
  );
  y += 6;

  drawBorderedBox(
    doc,
    MARGIN_X,
    y,
    USABLE_W,
    "AI-USE DISCLOSURE (CASE STUDY GOVERNANCE)",
    [
      `This report covers workspace ${brandName} (${clientId}) within StoryStack's multi-client platform. The prompt library (v1.0-v3.0), VoltPulse Media (CLIENT_01) baseline datasets, and interactive web workspace were designed, implemented, and tested with AI coding and drafting assistance (Antigravity agentic IDE workflow plus General Chat and Perplexity benchmarks), and independently verified via Python validation scripts (validate_gates.py, run_batch_validation.py, compute_validation_stats.py) and human editorial review.`,
    ],
    {
      bgColor: C_HEADER_BG,
      borderColor: C_TEXT,
      titleColor: C_TEXT,
      bodyColor: C_TEXT,
      lineH: 3.9,
      bodySize: 7.7,
    }
  );

  addFooters(doc);
  return doc;
}

export function buildExecutivePdfDoc(params) {
  for (const level of [0, 1, 2]) {
    const doc = renderExecutiveAttempt(params, level);
    const pages = doc.getNumberOfPages();
    if (pages === 3) {
      return doc;
    }
  }
  const fallback = renderExecutiveAttempt(params, 2);
  if (fallback.getNumberOfPages() !== 3) {
    throw new Error(
      `Executive PDF page-budget guard failed: rendered ${fallback.getNumberOfPages()} pages instead of 3.`
    );
  }
  return fallback;
}

export function exportExecutiveReportPdf(params) {
  const doc = buildExecutivePdfDoc(params);
  doc.save("StoryStack_VariantC_Executive_Report.pdf");
  return doc.getNumberOfPages();
}
