import React, { useState } from "react";
import {
  LayoutDashboard,
  FileText,
  FlaskConical,
  ShieldCheck,
  Scale,
  RotateCcw,
  Plus,
  Download,
} from "lucide-react";

const NAV_ITEMS = [
  { path: "/", label: "1. Executive Summary", icon: LayoutDashboard },
  { path: "/content", label: "2. Drafts & Approvals", icon: FileText },
  { path: "/tester", label: "3. Live Safety Sandbox", icon: FlaskConical },
  { path: "/audit", label: "4. Quality & Fact Audit", icon: ShieldCheck },
  { path: "/governance", label: "5. AI Stack & Compliance", icon: Scale },
];

export default function Sidebar({
  currentPath,
  onNavigate,
  clients = [],
  activeClient,
  onSelectClient,
  onOpenAddClient,
  onExportClientJson,
  onResetDemoState,
}) {
  const [resetToast, setResetToast] = useState(false);

  const handleReset = () => {
    if (onResetDemoState) onResetDemoState();
    setResetToast(true);
    window.setTimeout(() => setResetToast(false), 2500);
  };

  const activeIdx = Math.max(
    1,
    clients.findIndex((c) => c.client_id === activeClient?.client_id) + 1
  );
  const totalClients = Math.max(1, clients.length);

  return (
    <aside className="fixed inset-y-0 left-0 w-[240px] bg-[#111113] border-r border-[#27272A] flex flex-col justify-between z-30">
      <div>
        <div className="px-5 py-5 border-b border-[#27272A]">
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-semibold tracking-tight text-[#FAFAFA]">
              StoryStack
            </span>
            <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-[#18181B] text-[#A1A1AA] border border-[#27272A]">
              v3.0
            </span>
          </div>
          <p className="mt-1 text-[11px] text-[#71717A] leading-snug">
            AI Content &amp; Fact-Check Studio · Bengaluru
          </p>
        </div>

        <nav className="p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = currentPath === item.path;
            return (
              <button
                key={item.path}
                type="button"
                onClick={() => onNavigate(item.path)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-[13px] font-medium transition-colors text-left ${
                  active
                    ? "bg-[#18181B] text-[#FAFAFA] border border-[#27272A]"
                    : "text-[#A1A1AA] hover:text-[#FAFAFA] hover:bg-[#18181B]/60 border border-transparent"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="p-4 border-t border-[#27272A] space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] uppercase tracking-wider text-[#71717A] font-medium">
            Active Workspace
          </span>
          {activeClient && onExportClientJson && (
            <button
              type="button"
              onClick={onExportClientJson}
              title={`Export ${activeClient.client_id} JSON workspace backup`}
              aria-label="Export active client JSON"
              className="p-1 rounded text-[#71717A] hover:text-[#FAFAFA] hover:bg-[#18181B] transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="bg-[#09090B] border border-[#27272A] rounded-md p-2.5 space-y-1.5">
          <select
            aria-label="Select active client workspace"
            value={activeClient?.client_id || "CLIENT_01"}
            onChange={(e) => onSelectClient && onSelectClient(e.target.value)}
            className="w-full bg-[#09090B] text-[12px] font-medium text-[#FAFAFA] focus:outline-none cursor-pointer"
          >
            {clients.map((client, idx) => (
              <option key={client.client_id} value={client.client_id}>
                {client.brand_name} ({client.client_id}) · {idx + 1} of {totalClients}
              </option>
            ))}
          </select>
          <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-[#71717A] tabular-nums">
            <span className="truncate">{activeClient?.client_id || "CLIENT_01"}</span>
            <span className="shrink-0">
              {activeIdx} of {totalClients} {totalClients === 1 ? "Client" : "Clients"}
            </span>
          </div>
          {activeClient?.industry && (
            <div
              title={activeClient.industry}
              className="text-[11px] text-[#71717A] truncate"
            >
              {activeClient.industry}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onOpenAddClient}
          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md text-[12px] font-medium bg-[#18181B] text-[#FAFAFA] border border-[#27272A] hover:border-[#52525B] transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add New Client</span>
        </button>

        <button
          type="button"
          onClick={handleReset}
          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md text-[12px] font-medium bg-[#09090B] text-[#A1A1AA] border border-[#27272A] hover:text-[#FAFAFA] hover:border-[#52525B] transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{resetToast ? "Demo State Reset" : "Reset Demo State"}</span>
        </button>
      </div>
    </aside>
  );
}
