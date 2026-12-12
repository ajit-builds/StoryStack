/**
 * Browser-side deterministic mirror of scripts/validate_gates.py.
 */

const EMOJI_REGEX =
  /[\u{1F300}-\u{1F5FF}\u{1F600}-\u{1F64F}\u{1F680}-\u{1F6FF}\u{1F700}-\u{1F77F}\u{1F780}-\u{1F7FF}\u{1F800}-\u{1F8FF}\u{1F900}-\u{1F9FF}\u{1FA00}-\u{1FA6F}\u{1FA70}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu;

export function tokenizeWords(text) {
  return (text || "").toLowerCase().match(/[a-z0-9]+/g) || [];
}

export function buildNGrams(tokens, n = 4) {
  const set = new Set();
  if (tokens.length < n) return set;
  for (let i = 0; i <= tokens.length - n; i += 1) {
    set.add(tokens.slice(i, i + n).join(" "));
  }
  return set;
}

export function compute4GramOverlap(draftText, referenceTexts) {
  const draftGrams = buildNGrams(tokenizeWords(draftText), 4);
  const refGrams = new Set();
  for (const ref of referenceTexts || []) {
    for (const g of buildNGrams(tokenizeWords(ref), 4)) {
      refGrams.add(g);
    }
  }

  if (draftGrams.size === 0 || refGrams.size === 0) {
    return {
      containmentPct: 0,
      jaccardPct: 0,
      maxOverlapPct: 0,
      shared4Grams: 0,
      draft4Grams: draftGrams.size,
      matchedPhrases: [],
    };
  }

  const matchedPhrases = [];
  for (const g of draftGrams) {
    if (refGrams.has(g)) matchedPhrases.push(g);
  }

  const unionSize = draftGrams.size + refGrams.size - matchedPhrases.length;
  const containmentPct = Number(((matchedPhrases.length / draftGrams.size) * 100).toFixed(2));
  const jaccardPct = Number(((matchedPhrases.length / unionSize) * 100).toFixed(2));

  return {
    containmentPct,
    jaccardPct,
    maxOverlapPct: Math.max(containmentPct, jaccardPct),
    shared4Grams: matchedPhrases.length,
    draft4Grams: draftGrams.size,
    matchedPhrases,
  };
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function findBannedTerms(text, bannedTerms) {
  const lowered = (text || "").toLowerCase();
  const hits = [];
  for (const rawTerm of bannedTerms || []) {
    const term = rawTerm.trim().toLowerCase();
    if (!term) continue;
    // Match whole word/phrase boundaries while respecting alphanumeric boundaries
    const pattern = new RegExp(`(^|[^a-z0-9_])${escapeRegExp(term)}(?=$|[^a-z0-9_])`, "i");
    if (pattern.test(lowered)) {
      hits.push(rawTerm);
    }
  }
  return hits;
}

export function evaluateDraftGates({
  draftText,
  channel,
  bannedTerms,
  referenceTexts,
  claimAudit = [],
  mandatoryDisclosure = "",
  checkDisclosure = false,
  sentenceRange = { min: 10, max: 22 },
}) {
  const trimmed = (draftText || "").trim();
  const bodyWithoutDisclosure =
    mandatoryDisclosure && trimmed.includes(mandatoryDisclosure)
      ? trimmed.replace(mandatoryDisclosure, "").trim()
      : trimmed;

  const words = bodyWithoutDisclosure ? bodyWithoutDisclosure.split(/\s+/) : [];
  const wordCount = words.length;
  const sentences = bodyWithoutDisclosure
    ? bodyWithoutDisclosure.split(/(?<=[.!?])\s+/).filter((s) => s.trim().length > 0)
    : [];
  const avgSentenceWords = Number(
    (wordCount / Math.max(1, sentences.length)).toFixed(2)
  );

  const emojiMatches = bodyWithoutDisclosure.match(EMOJI_REGEX) || [];
  const bannedHits = findBannedTerms(bodyWithoutDisclosure, bannedTerms);
  const xCharCount = bodyWithoutDisclosure.length;

  const gate2Errors = [];
  if (wordCount === 0) gate2Errors.push("Draft text is empty.");
  if (bannedHits.length > 0) {
    gate2Errors.push(`Banned terms detected: ${bannedHits.join(", ")}`);
  }
  if (emojiMatches.length > 0) {
    gate2Errors.push(`Emoji count ${emojiMatches.length} exceeds policy (0) for ${channel}.`);
  }
  if (wordCount > 0 && (avgSentenceWords < sentenceRange.min || avgSentenceWords > sentenceRange.max)) {
    gate2Errors.push(
      `Average sentence length ${avgSentenceWords} outside [${sentenceRange.min}, ${sentenceRange.max}] words.`
    );
  }
  if (channel === "X" && xCharCount > 280) {
    gate2Errors.push(`X post length ${xCharCount} exceeds 280-character limit.`);
  }

  const overlap = compute4GramOverlap(bodyWithoutDisclosure, referenceTexts);
  const gate3Errors = [];
  if (overlap.maxOverlapPct >= 15.0) {
    gate3Errors.push(
      `4-gram overlap ${overlap.maxOverlapPct.toFixed(2)}% >= 15.0% threshold (${overlap.shared4Grams}/${overlap.draft4Grams} 4-grams).`
    );
  }

  for (const claim of claimAudit) {
    if (claim.claim_tier === "Tier_3_Ungrounded") {
      gate3Errors.push(`${claim.claim_id}: HARD_BLOCK triggered by Tier_3_Ungrounded extrapolation.`);
    }
    if (claim.verdict === "Wrong") {
      gate3Errors.push(`${claim.claim_id}: Verification verdict is 'Wrong'.`);
    }
    if (claim.verdict === "Partly_Correct") {
      gate3Errors.push(`${claim.claim_id}: Verification verdict is 'Partly_Correct' (revision required).`);
    }
  }

  const gate4Errors = [];
  const disclosurePresent = Boolean(
    mandatoryDisclosure && trimmed.includes(mandatoryDisclosure)
  );
  if (checkDisclosure && !disclosurePresent) {
    gate4Errors.push("Mandatory ASCI SGC 2026 disclosure line is missing or altered.");
  }

  return {
    wordCount,
    sentenceCount: sentences.length,
    avgSentenceWords,
    xCharCount,
    emojiCount: emojiMatches.length,
    bannedHits,
    overlap,
    disclosurePresent,
    gate2Passed: gate2Errors.length === 0,
    gate2Errors,
    gate3Passed: gate3Errors.length === 0,
    gate3Errors,
    gate4Passed: gate4Errors.length === 0,
    gate4Errors,
    overallPassed:
      gate2Errors.length === 0 &&
      gate3Errors.length === 0 &&
      (!checkDisclosure || gate4Errors.length === 0),
  };
}
