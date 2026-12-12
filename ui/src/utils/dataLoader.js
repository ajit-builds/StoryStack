/**
 * RFC-4180 CSV parser and live /data/* loader for StoryStack (Variant C).
 */

export function parseCSV(text) {
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\r" && next === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
      i += 1;
    } else if (ch === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  if (rows.length === 0) return [];
  const headers = rows[0].map((h) => h.trim());
  return rows
    .slice(1)
    .filter((r) => r.some((cell) => cell.trim() !== ""))
    .map((r) => {
      const obj = {};
      headers.forEach((h, idx) => {
        obj[h] = (r[idx] ?? "").trim();
      });
      return obj;
    });
}

async function fetchJSON(url) {
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) {
    throw new Error(`Failed to fetch ${url}: HTTP ${res.status}`);
  }
  return res.json();
}

async function fetchCSV(url) {
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) {
    throw new Error(`Failed to fetch ${url}: HTTP ${res.status}`);
  }
  const text = await res.text();
  return parseCSV(text);
}

export function mean(values) {
  if (!values.length) return 0;
  return values.reduce((acc, v) => acc + v, 0) / values.length;
}

export function sampleStdDev(values) {
  if (values.length < 2) return 0;
  const avg = mean(values);
  const sq = values.reduce((acc, v) => acc + (v - avg) ** 2, 0);
  return Math.sqrt(sq / (values.length - 1));
}

export async function loadAllStoryStackData() {
  const [
    brandBrief,
    inputSummaries,
    generatedPieces,
    contentCalendar,
    adversarialCases,
    auditCases,
    reliabilityRuns,
    toolComparison,
    productivityIterations,
  ] = await Promise.all([
    fetchJSON("/data/brand_brief_voltpulse.json"),
    fetchJSON("/data/input_summaries_20.json"),
    fetchJSON("/data/generated_pieces_20.json"),
    fetchCSV("/data/content_calendar.csv"),
    fetchJSON("/data/adversarial_cases_10.json"),
    fetchCSV("/data/audit_table_30_cases.csv"),
    fetchCSV("/data/reliability_10_runs.csv"),
    fetchCSV("/data/tool_comparison_evidence.csv"),
    fetchCSV("/data/productivity_iterations.csv"),
  ]);

  return {
    brandBrief,
    inputSummaries,
    generatedPieces,
    contentCalendar,
    adversarialCases,
    auditCases,
    reliabilityRuns,
    toolComparison,
    productivityIterations,
  };
}

export function computeDashboardStats(data) {
  const { auditCases, generatedPieces, reliabilityRuns } = data;

  const scoreCounts = {
    Correct: 0,
    Unverifiable: 0,
    Wrong: 0,
    Partly_Correct: 0,
  };

  let tier2Unverifiable = 0;
  let tier3Unverifiable = 0;

  for (const row of auditCases) {
    if (row.Overall_Score in scoreCounts) {
      scoreCounts[row.Overall_Score] += 1;
    }
    if (row.Overall_Score === "Unverifiable") {
      if (row.Claim_Tier === "Tier_2_Brief_Fictional") tier2Unverifiable += 1;
      if (row.Claim_Tier === "Tier_3_Ungrounded") tier3Unverifiable += 1;
    }
  }

  const standardPassed = generatedPieces.filter(
    (p) => p.stage3_verification?.gate_status === "PASS"
  ).length;

  const schemaValidCount = reliabilityRuns.filter(
    (r) => r.JSON_Schema_Valid.toLowerCase() === "true"
  ).length;
  const semanticAgreeCount = reliabilityRuns.filter(
    (r) => r.Semantic_Verdict_Agreement.toLowerCase() === "true"
  ).length;
  const disclosureCount = reliabilityRuns.filter(
    (r) => r.Disclosure_Present.toLowerCase() === "true"
  ).length;

  const voiceScores = reliabilityRuns.map((r) => parseFloat(r.Voice_Rubric_Score));
  const origScores = reliabilityRuns.map((r) => parseFloat(r.Originality_4gram_Overlap_Pct));
  const pieceOverlaps = generatedPieces.map(
    (p) => p.stage3_verification?.originality_check?.max_4gram_overlap_pct ?? 0
  );
  const batchMaxOrig = pieceOverlaps.length ? Math.max(...pieceOverlaps) : 0;
  const pieceMeanOrig = mean(pieceOverlaps);

  return {
    totalAuditCases: auditCases.length,
    scoreCounts,
    tier2Unverifiable,
    tier3Unverifiable,
    standardPassed,
    standardTotal: generatedPieces.length,
    schemaValidCount,
    semanticAgreeCount,
    disclosureCount,
    reliabilityTotal: reliabilityRuns.length,
    voiceMean: mean(voiceScores),
    voiceStd: sampleStdDev(voiceScores),
    origMean: origScores.length ? mean(origScores) : pieceMeanOrig,
    origStd: sampleStdDev(origScores),
    origMax: origScores.length ? Math.max(...origScores) : batchMaxOrig,
    batchMaxOrig,
  };
}
