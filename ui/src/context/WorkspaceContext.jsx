import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { computeDashboardStats, loadAllStoryStackData } from "../utils/dataLoader";

export const CLIENTS_STORAGE_KEY = "storystack_clients_v3";
export const ACTIVE_CLIENT_STORAGE_KEY = "storystack_active_client_v3";
export const CLIENT01_HITL_STORAGE_KEY = "storystack_hitl_map";
export const CLIENT01_EXTRAS_STORAGE_KEY = "storystack_client01_extras_v3";

export const DEFAULT_BANNED_TERMS = [
  "game-changer",
  "revolutionize",
  "delve",
  "unlock the power",
  "cutting-edge",
  "disruptive",
  "paradigm shift",
  "seamless",
  "in today's fast-paced world",
  "tapestry",
  "testament",
  "next-gen magic",
];

export function buildDisclosureTemplate(brandName) {
  const cleanName = (brandName || "").trim() || "your brand";
  return `Disclosure: This content was drafted with AI assistance under StoryStack editorial supervision for ${cleanName} and human-verified prior to publication (ASCI SGC 2026).`;
}

function readStorageJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeStorageJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

function removeStorageKey(key) {
  try {
    localStorage.removeItem(key);
  } catch {
    // ignore storage errors
  }
}

function normalizeClientPayload(raw, staticData) {
  if (!raw) return null;
  if (raw.isBuiltIn && staticData) {
    return raw;
  }

  const samples = Array.isArray(raw.sample_posts)
    ? raw.sample_posts.slice(0, 3)
    : [];
  const pieces = Array.isArray(raw.pieces) ? raw.pieces : [];
  const auditRows = Array.isArray(raw.auditRows) ? raw.auditRows : [];
  const approvals = raw.approvals && typeof raw.approvals === "object" ? raw.approvals : {};

  return {
    ...raw,
    isBuiltIn: false,
    sample_posts: samples,
    pieces,
    auditRows,
    approvals,
    reliabilityRuns: [],
    adversarialCases: [],
    inputSummaries: pieces.map((p) => ({
      piece_id: p.piece_id,
      channel: p.channel,
      headline: p.headline,
      publish_date: p.publish_date,
      raw_summary: p.raw_summary || p.headline,
    })),
    calendarRows: pieces.map((p) => ({
      Piece_ID: p.piece_id,
      Client_ID: raw.client_id,
      Channel: p.channel,
      Publish_Date: p.publish_date,
      Draft_Version: "v3.0",
      Word_Count: String(p.stage2_draft?.word_count ?? 0),
    })),
    brandBrief: {
      client_id: raw.client_id,
      brand_name: raw.brand_name,
      agency: "StoryStack",
      city: "Bengaluru, India",
      domain: raw.industry || "Technology & Digital Media",
      voice_rules: {
        sentence_length_avg_words: raw.sentence_length_range || { min: 10, max: 22 },
        banned_cliches: Array.isArray(raw.banned_terms) ? raw.banned_terms : [],
      },
      disclosure_policy: {
        regulatory_framework:
          "ASCI September 2026 Guidelines for Responsible Labelling of Synthetically Generated Content (SGC) in India",
        mandatory_hitl_signoff: true,
        standard_disclosure_line:
          raw.mandatory_disclosure_line || buildDisclosureTemplate(raw.brand_name),
      },
      approved_samples: samples.map((text, idx) => ({
        sample_id: `${raw.client_id}_SAMPLE_${idx + 1}`,
        channel: "reference",
        title: `Approved Reference Post ${idx + 1}`,
        full_text: text,
      })),
    },
  };
}

const WorkspaceContext = createContext(null);

export function WorkspaceProvider({ children }) {
  const [staticData, setStaticData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [customClients, setCustomClients] = useState(() => {
    const stored = readStorageJson(CLIENTS_STORAGE_KEY, []);
    return Array.isArray(stored) ? stored : [];
  });
  const [activeClientId, setActiveClientIdState] = useState(() => {
    try {
      return localStorage.getItem(ACTIVE_CLIENT_STORAGE_KEY) || "CLIENT_01";
    } catch {
      return "CLIENT_01";
    }
  });
  const [client01Approvals, setClient01Approvals] = useState(() =>
    readStorageJson(CLIENT01_HITL_STORAGE_KEY, {})
  );
  const [client01Extras, setClient01Extras] = useState(() =>
    readStorageJson(CLIENT01_EXTRAS_STORAGE_KEY, { pieces: [], auditRows: [] })
  );

  const [workspaceToast, setWorkspaceToast] = useState("");
  const toastTimerRef = useRef(null);

  const showToast = useCallback((msg) => {
    setWorkspaceToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setWorkspaceToast("");
    }, 3000);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    loadAllStoryStackData()
      .then((d) => {
        setStaticData(d);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message || "Failed to load data/ files");
        setLoading(false);
      });
  }, []);

  const builtInClient = useMemo(() => {
    if (!staticData) return null;
    const { brandBrief } = staticData;
    const extraPieces = Array.isArray(client01Extras?.pieces)
      ? client01Extras.pieces
      : [];
    const extraAudit = Array.isArray(client01Extras?.auditRows)
      ? client01Extras.auditRows
      : [];
    const mergedPieces = [...staticData.generatedPieces, ...extraPieces];
    const mergedAudit = [...staticData.auditCases, ...extraAudit];
    const mergedCalendar = [
      ...staticData.contentCalendar,
      ...extraPieces.map((p) => ({
        Piece_ID: p.piece_id,
        Client_ID: "CLIENT_01",
        Channel: p.channel,
        Publish_Date: p.publish_date,
        Draft_Version: "v3.0",
        Word_Count: String(p.stage2_draft?.word_count ?? 0),
      })),
    ];

    return {
      client_id: "CLIENT_01",
      brand_name: brandBrief.brand_name || "VoltPulse Media",
      industry:
        brandBrief.domain ||
        "Consumer hardware, power electronics, wireless silicon, and semiconductor engineering",
      sentence_length_range: brandBrief.voice_rules?.sentence_length_avg_words || {
        min: 10,
        max: 22,
      },
      banned_terms: brandBrief.voice_rules?.banned_cliches || DEFAULT_BANNED_TERMS,
      mandatory_disclosure_line:
        brandBrief.disclosure_policy?.standard_disclosure_line ||
        buildDisclosureTemplate("VoltPulse Media"),
      sample_posts: (brandBrief.approved_samples || []).map((s) => s.full_text),
      isBuiltIn: true,
      brandBrief,
      inputSummaries: staticData.inputSummaries,
      pieces: mergedPieces,
      calendarRows: mergedCalendar,
      adversarialCases: staticData.adversarialCases,
      auditRows: mergedAudit,
      reliabilityRuns: staticData.reliabilityRuns,
      approvals: client01Approvals,
    };
  }, [staticData, client01Approvals, client01Extras]);

  const normalizedCustomClients = useMemo(
    () =>
      customClients
        .map((c) => normalizeClientPayload(c, staticData))
        .filter(Boolean),
    [customClients, staticData]
  );

  const clients = useMemo(() => {
    if (!builtInClient) return [];
    return [builtInClient, ...normalizedCustomClients];
  }, [builtInClient, normalizedCustomClients]);

  const activeClient = useMemo(() => {
    if (clients.length === 0) return null;
    return clients.find((c) => c.client_id === activeClientId) || clients[0];
  }, [clients, activeClientId]);

  const setActiveClientId = useCallback(
    (nextId) => {
      const target = clients.find((c) => c.client_id === nextId);
      if (!target) return;
      setActiveClientIdState(target.client_id);
      try {
        localStorage.setItem(ACTIVE_CLIENT_STORAGE_KEY, target.client_id);
      } catch {
        // ignore storage errors
      }
    },
    [clients]
  );

  const stats = useMemo(() => {
    if (!activeClient || !staticData) return null;
    return computeDashboardStats({
      auditCases: activeClient.auditRows,
      generatedPieces: activeClient.pieces,
      reliabilityRuns: activeClient.reliabilityRuns,
    });
  }, [activeClient, staticData]);

  const addClient = useCallback(
    (payload) => {
      const existingNums = clients.map((c) => {
        const m = String(c.client_id || "").match(/(\d+)$/);
        return m ? parseInt(m[1], 10) : 1;
      });
      const nextNum = Math.max(1, ...existingNums) + 1;
      const clientId = `CLIENT_${String(nextNum).padStart(2, "0")}`;

      const cleanSamples = (payload.sample_posts || [])
        .map((s) => String(s || "").trim())
        .filter(Boolean);
      const paddedSamples = [
        cleanSamples[0] || "",
        cleanSamples[1] || "",
        cleanSamples[2] || "",
      ];

      const newClientRecord = {
        client_id: clientId,
        brand_name: String(payload.brand_name || "").trim(),
        industry:
          String(payload.industry || "").trim() || "Technology & Digital Media",
        sentence_length_range: {
          min: Number(payload.sentence_length_range?.min) || 10,
          max: Number(payload.sentence_length_range?.max) || 22,
        },
        banned_terms: Array.isArray(payload.banned_terms)
          ? payload.banned_terms.map((t) => String(t).trim()).filter(Boolean)
          : DEFAULT_BANNED_TERMS,
        mandatory_disclosure_line:
          String(payload.mandatory_disclosure_line || "").trim() ||
          buildDisclosureTemplate(payload.brand_name),
        sample_posts: paddedSamples,
        pieces: [],
        auditRows: [],
        approvals: {},
      };

      setCustomClients((prev) => {
        const updated = [...prev, newClientRecord];
        writeStorageJson(CLIENTS_STORAGE_KEY, updated);
        return updated;
      });
      setActiveClientIdState(clientId);
      try {
        localStorage.setItem(ACTIVE_CLIENT_STORAGE_KEY, clientId);
      } catch {
        // ignore
      }
      showToast("Client onboarded — workspace switched");
      return clientId;
    },
    [clients, showToast]
  );

  const updateApprovalStatus = useCallback(
    (pieceId, status) => {
      if (!activeClient) return;
      if (activeClient.isBuiltIn) {
        setClient01Approvals((prev) => {
          const updated = { ...prev, [pieceId]: status };
          writeStorageJson(CLIENT01_HITL_STORAGE_KEY, updated);
          return updated;
        });
      } else {
        setCustomClients((prev) => {
          const updated = prev.map((c) => {
            if (c.client_id !== activeClient.client_id) return c;
            return {
              ...c,
              approvals: { ...(c.approvals || {}), [pieceId]: status },
            };
          });
          writeStorageJson(CLIENTS_STORAGE_KEY, updated);
          return updated;
        });
      }
    },
    [activeClient]
  );

  const saveDraftToActiveClient = useCallback(
    ({ headline, publishDate, channel, draftText, evalResult }) => {
      if (!activeClient) return null;
      const existingCount = activeClient.pieces.length;
      const pieceId = `PIECE_${String(existingCount + 1).padStart(2, "0")}`;
      const cleanHeadline =
        String(headline || "").trim() || `${activeClient.brand_name} ${channel} Draft`;
      const cleanDate =
        String(publishDate || "").trim() || new Date().toISOString().slice(0, 10);
      const passedAll = Boolean(evalResult?.overallPassed);
      const overlapPct = Number(evalResult?.overlap?.maxOverlapPct ?? 0);
      const wordCount = Number(evalResult?.wordCount ?? 0);

      const issueNotes = [
        ...(evalResult?.gate2Errors || []),
        ...(evalResult?.gate3Errors || []),
        ...(evalResult?.gate4Errors || []),
      ];

      const pieceRecord = {
        piece_id: pieceId,
        client_id: activeClient.client_id,
        channel,
        headline: cleanHeadline,
        publish_date: cleanDate,
        raw_summary: cleanHeadline,
        stage2_draft: {
          piece_id: pieceId,
          client_id: activeClient.client_id,
          channel,
          draft_text: String(draftText || "").trim(),
          word_count: wordCount,
          atomic_claims: [],
        },
        stage3_verification: {
          piece_id: pieceId,
          claim_audit: [
            {
              claim_id: "CLM_01",
              claim_text: cleanHeadline,
              claim_tier: passedAll ? "Tier_2_Brief_Fictional" : "Tier_3_Ungrounded",
              verdict: passedAll ? "Unverifiable" : "Wrong",
              public_source_url: null,
              brief_match: passedAll,
              action: passedAll ? "RETAIN" : "HARD_BLOCK",
              rationale: passedAll
                ? `Created in Live Safety Sandbox for ${activeClient.brand_name}; passed brand rules, ${overlapPct.toFixed(2)}% (<15%) 4-gram check, and ASCI disclosure verification.`
                : `Flagged in Live Safety Sandbox: ${issueNotes.join(" | ")}`,
            },
          ],
          originality_check: {
            max_4gram_overlap_pct: overlapPct,
            trademark_or_slogan_flags: [],
            originality_pass: overlapPct < 15.0,
          },
          license_flags: [],
          gate_status: passedAll ? "PASS" : "FAIL",
        },
        stage4_final: {
          piece_id: pieceId,
          client_id: activeClient.client_id,
          channel,
          final_copy: String(draftText || "").trim(),
          disclosure_line: activeClient.mandatory_disclosure_line,
          unverifiable_claims_summary: [],
          originality_score_pct: overlapPct,
          approval_status: "PENDING_MANAGER_HITL",
        },
      };

      const auditRecord = {
        Case_ID: `${activeClient.client_id}_${pieceId}`,
        Case_Type: "Standard",
        Channel: channel,
        Claim_Tested: cleanHeadline,
        Claim_Tier: passedAll ? "Tier_2_Brief_Fictional" : "Tier_3_Ungrounded",
        Overall_Score: passedAll ? "Unverifiable" : "Wrong",
        Public_Source_URL: "N/A",
        Brief_Match: passedAll ? "True" : "False",
        Originality_4gram_Pct: overlapPct.toFixed(2),
        Gate_Outcome: passedAll ? "PASS_BRIEF_GROUNDED" : "FAIL_GATE2_GATE4",
        Error_or_Hallucination_Type: passedAll
          ? "None (Sandbox Draft)"
          : issueNotes.join("; "),
        Mitigation_Applied: passedAll
          ? "Saved from Live Safety Sandbox after passing automated checks"
          : "Flagged Blocked pending editorial rewrite before approval",
      };

      if (activeClient.isBuiltIn) {
        setClient01Extras((prev) => {
          const updated = {
            pieces: [...(prev?.pieces || []), pieceRecord],
            auditRows: [...(prev?.auditRows || []), auditRecord],
          };
          writeStorageJson(CLIENT01_EXTRAS_STORAGE_KEY, updated);
          return updated;
        });
      } else {
        setCustomClients((prev) => {
          const updated = prev.map((c) => {
            if (c.client_id !== activeClient.client_id) return c;
            return {
              ...c,
              pieces: [...(c.pieces || []), pieceRecord],
              auditRows: [...(c.auditRows || []), auditRecord],
            };
          });
          writeStorageJson(CLIENTS_STORAGE_KEY, updated);
          return updated;
        });
      }

      return pieceRecord;
    },
    [activeClient]
  );

  const exportActiveClientJson = useCallback(() => {
    if (!activeClient) return;
    const bundle = {
      exported_at: new Date().toISOString(),
      client_id: activeClient.client_id,
      brand_name: activeClient.brand_name,
      industry: activeClient.industry,
      sentence_length_range: activeClient.sentence_length_range,
      banned_terms: activeClient.banned_terms,
      mandatory_disclosure_line: activeClient.mandatory_disclosure_line,
      sample_posts: activeClient.sample_posts,
      pieces: activeClient.pieces,
      auditRows: activeClient.auditRows,
      approvals: activeClient.approvals,
    };
    const blob = new Blob([JSON.stringify(bundle, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `StoryStack_${activeClient.client_id}_Workspace.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${activeClient.client_id} JSON bundle`);
  }, [activeClient, showToast]);

  const resetDemoState = useCallback(() => {
    removeStorageKey(CLIENTS_STORAGE_KEY);
    removeStorageKey(ACTIVE_CLIENT_STORAGE_KEY);
    removeStorageKey(CLIENT01_HITL_STORAGE_KEY);
    removeStorageKey(CLIENT01_EXTRAS_STORAGE_KEY);
    setCustomClients([]);
    setClient01Approvals({});
    setClient01Extras({ pieces: [], auditRows: [] });
    setActiveClientIdState("CLIENT_01");
    showToast("Demo state reset to VoltPulse Media (CLIENT_01)");
  }, [showToast]);

  const value = useMemo(
    () => ({
      loading,
      error,
      staticData,
      clients,
      activeClient,
      activeClientId: activeClient?.client_id || "CLIENT_01",
      stats,
      workspaceToast,
      setActiveClientId,
      addClient,
      saveDraftToActiveClient,
      updateApprovalStatus,
      exportActiveClientJson,
      resetDemoState,
    }),
    [
      loading,
      error,
      staticData,
      clients,
      activeClient,
      stats,
      workspaceToast,
      setActiveClientId,
      addClient,
      saveDraftToActiveClient,
      updateApprovalStatus,
      exportActiveClientJson,
      resetDemoState,
    ]
  );

  return (
    <WorkspaceContext.Provider value={value}>
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error("useWorkspace must be used inside WorkspaceProvider");
  }
  return ctx;
}
