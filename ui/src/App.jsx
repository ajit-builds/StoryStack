import React, { useEffect, useRef, useState } from "react";
import { Download } from "lucide-react";
import Sidebar from "./components/Sidebar";
import AddClientModal from "./components/AddClientModal";
import OverviewView from "./views/OverviewView";
import ContentLibraryView from "./views/ContentLibraryView";
import LiveTesterView from "./views/LiveTesterView";
import AuditReliabilityView from "./views/AuditReliabilityView";
import GovernanceView from "./views/GovernanceView";
import { WorkspaceProvider, useWorkspace } from "./context/WorkspaceContext";
import { exportExecutiveReportPdf } from "./utils/generateExecutivePdf";

function getViewMeta(brandName) {
  const name = brandName || "VoltPulse Media";
  return {
    "/": {
      title: "Executive Summary",
      subtitle: `How StoryStack generates, fact-checks, and approves AI-assisted copy for ${name}.`,
    },
    "/content": {
      title: "Drafts & Approvals",
      subtitle: `Review AI-assisted drafts for ${name}, inspect fact-check results, and sign off before publishing.`,
    },
    "/tester": {
      title: "Live Safety Sandbox",
      subtitle: `Test any ${name} draft against brand rules, copy-overlap limit, and AI disclosure policy in real time.`,
    },
    "/audit": {
      title: "Quality & Fact Audit",
      subtitle: `Audit evidence and repeatability verification scoped to ${name}.`,
    },
    "/governance": {
      title: "AI Stack & Compliance",
      subtitle:
        "Why StoryStack splits drafting and fact-checking across two AI tools, and how we meet India's ASCI 2026 standards.",
    },
  };
}

function normalizePath(pathname) {
  const valid = ["/", "/content", "/tester", "/audit", "/governance"];
  return valid.includes(pathname) ? pathname : "/";
}

function ScrollToTop({ pathname, search }) {
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname, search]);
  return null;
}

class ViewErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div className="bg-[#450A0A] border border-[#991B1B] text-[#F87171] rounded-lg p-6 text-[13px] font-mono space-y-2">
          <div className="font-semibold">View Render Error</div>
          <div>{this.state.error.message || String(this.state.error)}</div>
        </div>
      );
    }
    return this.props.children;
  }
}

function StoryStackShell() {
  const {
    loading,
    error,
    staticData,
    clients,
    activeClient,
    activeClientId,
    stats,
    workspaceToast,
    setActiveClientId,
    addClient,
    saveDraftToActiveClient,
    updateApprovalStatus,
    exportActiveClientJson,
    resetDemoState,
  } = useWorkspace();

  const [currentPath, setCurrentPath] = useState(() =>
    normalizePath(window.location.pathname)
  );
  const [currentSearch, setCurrentSearch] = useState(
    () => window.location.search || ""
  );
  const [addClientOpen, setAddClientOpen] = useState(false);
  const [pdfToast, setPdfToast] = useState("");
  const pdfTimerRef = useRef(null);

  useEffect(() => {
    const onPopState = () => {
      setCurrentPath(normalizePath(window.location.pathname));
      setCurrentSearch(window.location.search || "");
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
    return () => {
      if (pdfTimerRef.current) clearTimeout(pdfTimerRef.current);
    };
  }, []);

  const navigate = (target) => {
    const [rawPath, rawQuery] = String(target).split("?");
    const nextPath = normalizePath(rawPath);
    const nextSearch = rawQuery ? `?${rawQuery}` : "";
    const fullUrl = `${nextPath}${nextSearch}`;
    if (`${window.location.pathname}${window.location.search}` !== fullUrl) {
      window.history.pushState({}, "", fullUrl);
    }
    setCurrentPath(nextPath);
    setCurrentSearch(nextSearch);
  };

  const handleExportExecutivePdf = () => {
    if (!activeClient || !staticData) return;
    try {
      exportExecutiveReportPdf({
        activeClient,
        clientCount: clients.length,
        pieces: activeClient.pieces,
        auditRows: activeClient.auditRows,
        reliabilityRuns: activeClient.reliabilityRuns,
        toolRows: staticData.toolComparison,
        approvalMap: activeClient.approvals,
        productivityRows: staticData.productivityIterations,
      });
      setPdfToast("3-page PDF downloaded");
    } catch (err) {
      setPdfToast(err.message || "PDF export failed");
    }
    if (pdfTimerRef.current) clearTimeout(pdfTimerRef.current);
    pdfTimerRef.current = setTimeout(() => {
      setPdfToast("");
    }, 2500);
  };

  const viewMetaMap = getViewMeta(activeClient?.brand_name);
  const meta = viewMetaMap[currentPath] || viewMetaMap["/"];
  const toastMessage = pdfToast || workspaceToast;

  return (
    <div className="min-h-screen bg-[#09090B] text-[#FAFAFA]">
      <ScrollToTop pathname={currentPath} search={currentSearch} />
      <Sidebar
        currentPath={currentPath}
        onNavigate={navigate}
        clients={clients}
        activeClient={activeClient}
        onSelectClient={setActiveClientId}
        onOpenAddClient={() => setAddClientOpen(true)}
        onExportClientJson={exportActiveClientJson}
        onResetDemoState={resetDemoState}
      />

      <div className="pl-[240px] min-h-screen flex flex-col">
        <header className="sticky top-0 z-20 bg-[#09090B] border-b border-[#27272A] px-8 py-5 flex items-center justify-between gap-4">
          <div>
            <h1 className="text-[18px] font-semibold tracking-tight text-[#FAFAFA]">
              {meta.title}
            </h1>
            <p className="mt-0.5 text-[12px] text-[#A1A1AA]">{meta.subtitle}</p>
          </div>
          {stats && activeClient && (
            <div className="flex items-center gap-3 shrink-0">
              {toastMessage && (
                <span className="text-[12px] font-mono text-[#4ADE80] bg-[#052E16] border border-[#166534] rounded-md px-2.5 py-1.5 whitespace-nowrap">
                  {toastMessage}
                </span>
              )}
              <div className="hidden md:flex items-center gap-2 font-mono text-[11px] text-[#A1A1AA] bg-[#111113] border border-[#27272A] rounded-md px-3 py-1.5 tabular-nums">
                <span className="text-[#FAFAFA]">{activeClient.client_id}</span>
                <span className="text-[#71717A]">·</span>
                <span>{stats.totalAuditCases} Cases</span>
                <span className="text-[#71717A]">·</span>
                <span>{stats.standardTotal} Pieces</span>
                <span className="text-[#71717A]">·</span>
                <span>{stats.reliabilityTotal} Runs</span>
              </div>
              <button
                type="button"
                onClick={handleExportExecutivePdf}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md bg-[#FAFAFA] text-[#09090B] text-[12px] font-medium hover:bg-[#E4E4E7] transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                Export PDF Report
              </button>
            </div>
          )}
        </header>

        <main className="flex-1 p-8 max-w-[1440px] w-full">
          {error ? (
            <div className="bg-[#450A0A] border border-[#991B1B] text-[#F87171] rounded-lg p-6 text-[13px] font-mono">
              Error loading workspace data: {error}
            </div>
          ) : loading || !activeClient || !stats || !staticData ? (
            <div className="bg-[#111113] border border-[#27272A] rounded-lg p-6 text-[13px] text-[#A1A1AA] font-mono">
              Loading StoryStack workspace datasets...
            </div>
          ) : (
            <ViewErrorBoundary key={`${currentPath}:${activeClientId}`}>
              {currentPath === "/" ? (
                <OverviewView
                  activeClient={activeClient}
                  stats={stats}
                  onNavigate={navigate}
                />
              ) : currentPath === "/content" ? (
                <ContentLibraryView
                  activeClient={activeClient}
                  pieces={activeClient.pieces}
                  calendarRows={activeClient.calendarRows}
                  hitlMap={activeClient.approvals}
                  onUpdateHitl={updateApprovalStatus}
                  onNavigate={navigate}
                />
              ) : currentPath === "/tester" ? (
                <LiveTesterView
                  activeClient={activeClient}
                  brandBrief={activeClient.brandBrief}
                  inputSummaries={activeClient.inputSummaries}
                  generatedPieces={activeClient.pieces}
                  adversarialCases={activeClient.adversarialCases}
                  searchParams={currentSearch}
                  onSaveDraft={saveDraftToActiveClient}
                  onNavigate={navigate}
                />
              ) : currentPath === "/audit" ? (
                <AuditReliabilityView
                  activeClient={activeClient}
                  auditCases={activeClient.auditRows}
                  reliabilityRuns={activeClient.reliabilityRuns}
                  stats={stats}
                  searchParams={currentSearch}
                />
              ) : (
                <GovernanceView toolComparison={staticData.toolComparison} />
              )}
            </ViewErrorBoundary>
          )}
        </main>
      </div>

      <AddClientModal
        isOpen={addClientOpen}
        onClose={() => setAddClientOpen(false)}
        onSaveClient={addClient}
      />
    </div>
  );
}

export default function App() {
  return (
    <WorkspaceProvider>
      <StoryStackShell />
    </WorkspaceProvider>
  );
}
