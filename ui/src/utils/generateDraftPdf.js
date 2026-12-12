import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { getLabelInfo } from "./labels.js";

const MARGIN_X = 14;
const PAGE_W = 210;
const PAGE_H = 297;
const USABLE_W = PAGE_W - MARGIN_X * 2;

const C_TEXT = [9, 9, 11];
const C_MUTED = [82, 82, 91];
const C_HEADER_BG = [244, 244, 245];
const C_CALLOUT_BG = [250, 250, 250];
const C_BORDER = [228, 228, 231];
const C_GREEN = [21, 128, 61];
const C_AMBER = [180, 83, 9];
const C_RED = [185, 28, 28];

function renderSingleDraftAttempt(
  piece,
  approvalStatus,
  compact = false,
  clientMeta = {}
) {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const fontPad = compact ? -0.5 : 0;
  const lineH = compact ? 3.8 : 4.2;

  const brandName = clientMeta.brandName || "VoltPulse Media";
  const clientId = clientMeta.clientId || piece.client_id || "CLIENT_01";
  const channelLabel = getLabelInfo(piece.channel).label;
  const approvalLabel = getLabelInfo(approvalStatus).label;
  const safetyLabel = getLabelInfo(piece.stage3_verification.gate_status).label;
  const overlapPct = Number(
    piece.stage3_verification.originality_check?.max_4gram_overlap_pct ?? 0
  ).toFixed(2);
  const wordCount = piece.stage2_draft.word_count;

  let y = 14;
  doc.setFillColor(...C_HEADER_BG);
  doc.setDrawColor(...C_BORDER);
  doc.setLineWidth(0.4);
  doc.rect(MARGIN_X, y, USABLE_W, 18, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(...C_TEXT);
  doc.text(
    `StoryStack Client Sign-Off Sheet — ${piece.piece_id}`,
    MARGIN_X + 4,
    y + 6.5
  );
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.2);
  doc.setTextColor(...C_MUTED);
  doc.text(
    `${brandName} (${clientId}) · ${piece.headline}`,
    MARGIN_X + 4,
    y + 13
  );
  y += 22;

  autoTable(doc, {
    theme: "grid",
    startY: y,
    margin: { left: MARGIN_X, right: MARGIN_X },
    styles: {
      font: "helvetica",
      fontSize: 8 + fontPad,
      cellPadding: compact ? 1.8 : 2.3,
      textColor: C_TEXT,
      lineColor: C_BORDER,
      lineWidth: 0.3,
    },
    headStyles: {
      fillColor: C_HEADER_BG,
      textColor: C_TEXT,
      fontStyle: "bold",
      fontSize: 7.7 + fontPad,
      lineColor: C_BORDER,
      lineWidth: 0.3,
    },
    head: [
      [
        "ID",
        "Channel",
        "Scheduled Date",
        "Approval Status",
        "Copy Overlap",
        "Word Count",
        "Safety Check",
      ],
    ],
    body: [
      [
        piece.piece_id,
        channelLabel,
        piece.publish_date,
        approvalLabel,
        `${overlapPct}% (<15%)`,
        `${wordCount} words`,
        safetyLabel,
      ],
    ],
    didParseCell(data) {
      if (data.section === "body") {
        data.cell.styles.fontStyle = "bold";
        if (data.column.index === 3) {
          if (approvalStatus === "APPROVED") data.cell.styles.textColor = C_GREEN;
          else if (approvalStatus === "REJECTED") data.cell.styles.textColor = C_RED;
          else data.cell.styles.textColor = C_AMBER;
        }
        if (data.column.index === 4) {
          data.cell.styles.textColor = Number(overlapPct) >= 15 ? C_RED : C_GREEN;
        }
        if (data.column.index === 6) {
          data.cell.styles.textColor =
            piece.stage3_verification.gate_status === "PASS" ? C_GREEN : C_RED;
        }
      }
    },
  });
  y = doc.lastAutoTable.finalY + 6;

  // Final Copy Block
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(...C_TEXT);
  doc.text("1. Approved Draft Copy", MARGIN_X, y);
  y += 2.5;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.6 + fontPad);
  const copyLines = doc.splitTextToSize(
    piece.stage2_draft.draft_text,
    USABLE_W - 8
  );
  const copyBoxH = copyLines.length * lineH + 7;
  doc.setFillColor(...C_CALLOUT_BG);
  doc.setDrawColor(...C_BORDER);
  doc.setLineWidth(0.35);
  doc.rect(MARGIN_X, y, USABLE_W, copyBoxH, "FD");
  doc.setTextColor(...C_TEXT);
  let curY = y + 5;
  for (const line of copyLines) {
    doc.text(line, MARGIN_X + 4, curY);
    curY += lineH;
  }
  y += copyBoxH + 5;

  // AI Disclosure Box
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  const discLines = doc.splitTextToSize(
    piece.stage4_final.disclosure_line,
    USABLE_W - 8
  );
  const discH = 6 + discLines.length * 3.8 + 3;
  doc.setFillColor(...C_HEADER_BG);
  doc.setDrawColor(...C_BORDER);
  doc.rect(MARGIN_X, y, USABLE_W, discH, "FD");
  doc.setTextColor(...C_TEXT);
  doc.text("AI Disclosure (Auto-Attached · ASCI Sept 2026)", MARGIN_X + 4, y + 4.5);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.8);
  doc.setTextColor(...C_AMBER);
  let dY = y + 8.8;
  for (const dl of discLines) {
    doc.text(dl, MARGIN_X + 4, dY);
    dY += 3.8;
  }
  y += discH + 6;

  // Fact-Check Breakdown Table
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(...C_TEXT);
  const claims = piece.stage3_verification.claim_audit || [];
  doc.text(
    `2. Fact-Check Breakdown (${claims.length} ${claims.length === 1 ? "Claim" : "Claims"})`,
    MARGIN_X,
    y
  );
  y += 2.5;

  const claimRows =
    claims.length > 0
      ? claims.map((c) => [
          c.claim_text,
          getLabelInfo(c.claim_tier).label,
          getLabelInfo(c.verdict).label,
          c.public_source_url || `Verified against client brief (match=${c.brief_match})`,
          c.action,
        ])
      : [
          [
            piece.headline,
            "Client Brief Fact",
            "Unverifiable",
            "Sandbox automated safety evaluation",
            piece.stage3_verification.gate_status === "PASS" ? "RETAIN" : "REVISE",
          ],
        ];

  autoTable(doc, {
    theme: "grid",
    startY: y,
    margin: { left: MARGIN_X, right: MARGIN_X },
    styles: {
      font: "helvetica",
      fontSize: 7.5 + fontPad,
      cellPadding: compact ? 1.6 : 2.1,
      textColor: C_TEXT,
      lineColor: C_BORDER,
      lineWidth: 0.3,
      valign: "top",
    },
    headStyles: {
      fillColor: C_HEADER_BG,
      textColor: C_TEXT,
      fontStyle: "bold",
      fontSize: 7.5 + fontPad,
      lineColor: C_BORDER,
      lineWidth: 0.3,
    },
    head: [["Claim", "Source Type", "Verdict", "Public URL / Brief Match", "Action"]],
    body: claimRows,
    columnStyles: {
      0: { cellWidth: 64 },
      1: { cellWidth: 28, fontStyle: "bold" },
      2: { cellWidth: 22 },
      3: { cellWidth: 50 },
      4: { cellWidth: USABLE_W - 164, fontStyle: "bold" },
    },
    didParseCell(data) {
      if (data.section === "body" && data.column.index === 1) {
        const val = data.cell.raw;
        if (val === "Public Tech Fact") data.cell.styles.textColor = C_GREEN;
        else if (val === "Client Brief Fact") data.cell.styles.textColor = C_AMBER;
        else data.cell.styles.textColor = C_RED;
      }
    },
  });

  // Footer
  doc.setDrawColor(...C_BORDER);
  doc.setLineWidth(0.35);
  doc.line(MARGIN_X, PAGE_H - 13, PAGE_W - MARGIN_X, PAGE_H - 13);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(...C_MUTED);
  doc.text(
    `StoryStack Variant C · Client Sign-Off Sheet (${piece.piece_id})`,
    MARGIN_X,
    PAGE_H - 8.5
  );
  doc.text("Page 1 of 1", PAGE_W - MARGIN_X, PAGE_H - 8.5, { align: "right" });

  return doc;
}

export function buildSingleDraftPdfDoc(piece, approvalStatus, clientMeta = {}) {
  const doc = renderSingleDraftAttempt(piece, approvalStatus, false, clientMeta);
  if (doc.getNumberOfPages() === 1) return doc;
  return renderSingleDraftAttempt(piece, approvalStatus, true, clientMeta);
}

export function exportSingleDraftPdf(piece, approvalStatus, clientMeta = {}) {
  const doc = buildSingleDraftPdfDoc(piece, approvalStatus, clientMeta);
  doc.save(`StoryStack_${piece.piece_id}_SignOff.pdf`);
  return doc.getNumberOfPages();
}
