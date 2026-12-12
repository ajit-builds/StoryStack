import React, { useEffect, useState } from "react";
import { X, Sparkles, ArrowLeft, ArrowRight, Check } from "lucide-react";
import {
  DEFAULT_BANNED_TERMS,
  buildDisclosureTemplate,
} from "../context/WorkspaceContext";

const SAMPLE_TECH_BRAND = {
  brandName: "FinPulse India",
  industry: "Fintech, UPI infrastructure & digital banking",
  minWords: 10,
  maxWords: 22,
  bannedTermsText: DEFAULT_BANNED_TERMS.join(", "),
  disclosureLine: buildDisclosureTemplate("FinPulse India"),
  sample1:
    "Merchant UPI settlement delays rarely stem from bank liquidity alone. Under NPCI UPI 2.0 real-time clearing rules, switch timeouts above 1500 milliseconds trigger automatic reconciliation retries across acquirer nodes. Bengaluru payment gateway IndPay cut peak-hour retry drops by 34 percent after shifting to dedicated ISO 20022 message queues. Engineering leads building high-volume checkout stacks should benchmark node latency before festive sales. Review IndPay's NPCI switch telemetry breakdown on FinPulse India.",
  sample2:
    "Cross-border SaaS payouts face strict RBI reporting checks. ISO 20022 XML messaging adds structured purpose codes and automated sanction screening metadata without manual spreadsheet batching. Treasury teams adopting structured remittance fields reduce compliance holds and accelerate vendor reconciliation across Bengaluru and Mumbai corridors.",
  sample3:
    "Reserve Bank Account Aggregator (AA) consent flows standardize encrypted bank-statement sharing across licensed Financial Information Providers. Lending startups replacing screen-scraping with signed AA tokens drop underwriting turnarounds under four minutes while maintaining explicit borrower revocation controls.",
};

export default function AddClientModal({ isOpen, onClose, onSaveClient }) {
  const [step, setStep] = useState(1);
  const [brandName, setBrandName] = useState("");
  const [industry, setIndustry] = useState("");
  const [minWords, setMinWords] = useState(10);
  const [maxWords, setMaxWords] = useState(22);
  const [bannedTermsText, setBannedTermsText] = useState(
    DEFAULT_BANNED_TERMS.join(", ")
  );
  const [disclosureLine, setDisclosureLine] = useState(
    buildDisclosureTemplate("")
  );
  const [disclosureEdited, setDisclosureEdited] = useState(false);

  const [sample1, setSample1] = useState("");
  const [sample2, setSample2] = useState("");
  const [sample3, setSample3] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    setStep(1);
    setBrandName("");
    setIndustry("");
    setMinWords(10);
    setMaxWords(22);
    setBannedTermsText(DEFAULT_BANNED_TERMS.join(", "));
    setDisclosureLine(buildDisclosureTemplate(""));
    setDisclosureEdited(false);
    setSample1("");
    setSample2("");
    setSample3("");
    setErrorMsg("");
  }, [isOpen]);

  if (!isOpen) return null;

  const handleBrandNameChange = (val) => {
    setBrandName(val);
    if (!disclosureEdited) {
      setDisclosureLine(buildDisclosureTemplate(val));
    }
  };

  const handleFillSample = () => {
    setBrandName(SAMPLE_TECH_BRAND.brandName);
    setIndustry(SAMPLE_TECH_BRAND.industry);
    setMinWords(SAMPLE_TECH_BRAND.minWords);
    setMaxWords(SAMPLE_TECH_BRAND.maxWords);
    setBannedTermsText(SAMPLE_TECH_BRAND.bannedTermsText);
    setDisclosureLine(SAMPLE_TECH_BRAND.disclosureLine);
    setDisclosureEdited(true);
    setSample1(SAMPLE_TECH_BRAND.sample1);
    setSample2(SAMPLE_TECH_BRAND.sample2);
    setSample3(SAMPLE_TECH_BRAND.sample3);
    setErrorMsg("");
  };

  const handleNextStep = () => {
    if (!brandName.trim()) {
      setErrorMsg("Client / Brand Name is required before continuing.");
      return;
    }
    const min = Number(minWords);
    const max = Number(maxWords);
    if (!Number.isFinite(min) || !Number.isFinite(max) || min < 4 || max <= min) {
      setErrorMsg("Target sentence length requires a valid Min < Max range (e.g. 10–22).");
      return;
    }
    setErrorMsg("");
    setStep(2);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!brandName.trim()) {
      setStep(1);
      setErrorMsg("Client / Brand Name is required.");
      return;
    }
    if (!sample1.trim() || !sample2.trim() || !sample3.trim()) {
      setErrorMsg(
        "Please provide all 3 approved sample posts (or click Fill Sample Tech Brand)."
      );
      return;
    }

    const parsedBanned = bannedTermsText
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    onSaveClient({
      brand_name: brandName.trim(),
      industry: industry.trim() || "Technology & Digital Media",
      sentence_length_range: {
        min: Number(minWords) || 10,
        max: Number(maxWords) || 22,
      },
      banned_terms: parsedBanned,
      mandatory_disclosure_line:
        disclosureLine.trim() || buildDisclosureTemplate(brandName),
      sample_posts: [sample1.trim(), sample2.trim(), sample3.trim()],
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-2xl bg-[#111113] border border-[#27272A] rounded-lg max-h-[90vh] flex flex-col">
        <div className="px-6 py-5 border-b border-[#27272A] flex items-start justify-between gap-4 shrink-0">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-[#71717A]">
              <span>Onboard New Client</span>
              <span>·</span>
              <span className="text-[#FAFAFA]">Step {step} of 2</span>
            </div>
            <h2 className="mt-1 text-[16px] font-semibold text-[#FAFAFA]">
              {step === 1
                ? "Brand Identity & Guardrails"
                : "3 Approved Sample Posts (Voice & Originality Baseline)"}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleFillSample}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[12px] font-medium bg-[#18181B] text-[#FAFAFA] border border-[#27272A] hover:border-[#52525B] transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#A1A1AA]" />
              Fill Sample Tech Brand
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close onboarding modal"
              className="p-2 rounded-md border border-[#27272A] bg-[#18181B] text-[#A1A1AA] hover:text-[#FAFAFA]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5">
          {errorMsg && (
            <div className="bg-[#450A0A] border border-[#991B1B] text-[#F87171] rounded-md px-4 py-2.5 text-[12px]">
              {errorMsg}
            </div>
          )}

          {step === 1 ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="space-y-1.5">
                  <span className="block text-[11px] font-mono uppercase tracking-wider text-[#A1A1AA]">
                    Client / Brand Name *
                  </span>
                  <input
                    type="text"
                    value={brandName}
                    onChange={(e) => handleBrandNameChange(e.target.value)}
                    placeholder="e.g., FinPulse India"
                    className="w-full px-3 py-2 rounded-md bg-[#09090B] border border-[#27272A] text-[13px] text-[#FAFAFA] placeholder-[#71717A] focus:outline-none focus:border-[#A1A1AA]"
                  />
                </label>

                <label className="space-y-1.5">
                  <span className="block text-[11px] font-mono uppercase tracking-wider text-[#A1A1AA]">
                    Industry / Beat
                  </span>
                  <input
                    type="text"
                    value={industry}
                    onChange={(e) => setIndustry(e.target.value)}
                    placeholder="e.g., Fintech & Payments"
                    className="w-full px-3 py-2 rounded-md bg-[#09090B] border border-[#27272A] text-[13px] text-[#FAFAFA] placeholder-[#71717A] focus:outline-none focus:border-[#A1A1AA]"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <label className="space-y-1.5">
                  <span className="block text-[11px] font-mono uppercase tracking-wider text-[#A1A1AA]">
                    Target Sentence Length (Min Words)
                  </span>
                  <input
                    type="number"
                    min={4}
                    max={40}
                    value={minWords}
                    onChange={(e) => setMinWords(e.target.value)}
                    className="w-full px-3 py-2 rounded-md bg-[#09090B] border border-[#27272A] text-[13px] font-mono tabular-nums text-[#FAFAFA] focus:outline-none focus:border-[#A1A1AA]"
                  />
                </label>

                <label className="space-y-1.5">
                  <span className="block text-[11px] font-mono uppercase tracking-wider text-[#A1A1AA]">
                    Target Sentence Length (Max Words)
                  </span>
                  <input
                    type="number"
                    min={6}
                    max={60}
                    value={maxWords}
                    onChange={(e) => setMaxWords(e.target.value)}
                    className="w-full px-3 py-2 rounded-md bg-[#09090B] border border-[#27272A] text-[13px] font-mono tabular-nums text-[#FAFAFA] focus:outline-none focus:border-[#A1A1AA]"
                  />
                </label>
              </div>

              <label className="block space-y-1.5">
                <span className="block text-[11px] font-mono uppercase tracking-wider text-[#A1A1AA]">
                  Banned Words / Clichés (Comma-Separated)
                </span>
                <textarea
                  rows={3}
                  value={bannedTermsText}
                  onChange={(e) => setBannedTermsText(e.target.value)}
                  className="w-full px-3 py-2 rounded-md bg-[#09090B] border border-[#27272A] text-[12px] font-mono text-[#FAFAFA] placeholder-[#71717A] focus:outline-none focus:border-[#A1A1AA]"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="block text-[11px] font-mono uppercase tracking-wider text-[#A1A1AA]">
                  Mandatory AI Disclosure Line (ASCI Sept 2026)
                </span>
                <textarea
                  rows={2}
                  value={disclosureLine}
                  onChange={(e) => {
                    setDisclosureLine(e.target.value);
                    setDisclosureEdited(true);
                  }}
                  className="w-full px-3 py-2 rounded-md bg-[#09090B] border border-[#27272A] text-[12px] text-[#FAFAFA] placeholder-[#71717A] focus:outline-none focus:border-[#A1A1AA]"
                />
              </label>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="bg-[#09090B] border border-[#27272A] rounded-md px-4 py-3 text-[12px] text-[#A1A1AA]">
                Used automatically to measure copy overlap (&lt;15% limit) in the Live Safety Sandbox.
              </div>

              <label className="block space-y-1.5">
                <span className="block text-[11px] font-mono uppercase tracking-wider text-[#A1A1AA]">
                  Sample Post 1 *
                </span>
                <textarea
                  rows={4}
                  value={sample1}
                  onChange={(e) => setSample1(e.target.value)}
                  placeholder="Paste approved LinkedIn or flagship sample post 1..."
                  className="w-full px-3 py-2 rounded-md bg-[#09090B] border border-[#27272A] text-[13px] leading-relaxed text-[#FAFAFA] placeholder-[#71717A] focus:outline-none focus:border-[#A1A1AA]"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="block text-[11px] font-mono uppercase tracking-wider text-[#A1A1AA]">
                  Sample Post 2 *
                </span>
                <textarea
                  rows={3}
                  value={sample2}
                  onChange={(e) => setSample2(e.target.value)}
                  placeholder="Paste approved short-form / X sample post 2..."
                  className="w-full px-3 py-2 rounded-md bg-[#09090B] border border-[#27272A] text-[13px] leading-relaxed text-[#FAFAFA] placeholder-[#71717A] focus:outline-none focus:border-[#A1A1AA]"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="block text-[11px] font-mono uppercase tracking-wider text-[#A1A1AA]">
                  Sample Post 3 *
                </span>
                <textarea
                  rows={3}
                  value={sample3}
                  onChange={(e) => setSample3(e.target.value)}
                  placeholder="Paste approved newsletter / product blurb sample post 3..."
                  className="w-full px-3 py-2 rounded-md bg-[#09090B] border border-[#27272A] text-[13px] leading-relaxed text-[#FAFAFA] placeholder-[#71717A] focus:outline-none focus:border-[#A1A1AA]"
                />
              </label>
            </div>
          )}

          <div className="pt-4 border-t border-[#27272A] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-[11px] font-mono text-[#71717A]">
              <span className={step === 1 ? "text-[#FAFAFA]" : "text-[#71717A]"}>
                1. Brand Rules
              </span>
              <span>/</span>
              <span className={step === 2 ? "text-[#FAFAFA]" : "text-[#71717A]"}>
                2. Sample Posts
              </span>
            </div>

            <div className="flex items-center gap-2">
              {step === 2 && (
                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg("");
                    setStep(1);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-[12px] font-medium bg-[#18181B] text-[#FAFAFA] border border-[#27272A] hover:border-[#52525B]"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Back
                </button>
              )}

              {step === 1 ? (
                <button
                  type="button"
                  onClick={handleNextStep}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-[12px] font-medium bg-[#FAFAFA] text-[#09090B] hover:bg-[#E4E4E7]"
                >
                  Next: Sample Posts
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              ) : (
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-[12px] font-medium bg-[#FAFAFA] text-[#09090B] hover:bg-[#E4E4E7]"
                >
                  <Check className="w-3.5 h-3.5" />
                  Save &amp; Switch Workspace
                </button>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
