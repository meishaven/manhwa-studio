import {
  BookOpen,
  ChevronDown,
  Download,
  Eraser,
  FilePlus2,
  FolderOpen,
  Languages,
  LogOut,
  PanelLeft,
  PanelRight,
  Redo2,
  RotateCw,
  Settings2,
  SlidersHorizontal,
  Sparkles,
  Type,
  Undo2,
  UserRound,
  WandSparkles,
  Zap,
} from "lucide-react";
import type { ToolMode, ViewMode } from "./koma-topbar/KomaTopbar.shared";
import "./aian-production-topbar.css";

interface AianProductionTopbarProps {
  mode: ToolMode;
  onModeChange: (mode: ToolMode) => void;
  processing: boolean;
  activeId: string | null;
  onRotateImage: (id: string) => void;
  canUndoWorkspace: boolean;
  canRedoWorkspace: boolean;
  onUndoWorkspace: () => void;
  onRedoWorkspace: () => void;
  onExportWorkspace: () => void;
  onImportWorkspace: () => void;
  onCloseWorkspace: () => void;
  hasDownloadActions: boolean;
  hasDownloads: boolean;
  onDownload: (scope: string | null) => void;
  canExportPsd: boolean;
  downloadPsdLoading: boolean;
  onDownloadPsd: () => void;
  toolsPanelVisible: boolean;
  onToolsPanelToggle: () => void;
  isCompactViewport: boolean;
  onOpenShortcuts: () => void;
  sidebarCollapsed?: boolean;
  onSidebarToggle?: () => void;
  userDisplayName: string;
  userDisplayEmail: string;
  onOpenSettings?: () => void;
  onOpenModelRankings?: () => void;
  onOpenScanlationFeed?: () => void;
  onReplayTour?: () => void;
  onLogout: () => void;
  batchThreads: number;
  onBatchThreadsChange: (threads: number) => void;
  batchThreadsEnabled: boolean;
  onBatchThreadsToggle: (enabled: boolean) => void;
  viewMode: ViewMode;
  onViewModeChange: (viewMode: ViewMode) => void;
}

const PRIMARY_MODES: Array<{ id: ToolMode; label: string; icon: typeof Zap }> = [
  { id: "aio", label: "Pipeline", icon: Zap },
  { id: "translator", label: "Translate", icon: Languages },
  { id: "cleaner", label: "Clean", icon: Eraser },
  { id: "typesetter", label: "Letter", icon: Type },
];

const EXTRA_MODES: Array<{ id: ToolMode; label: string }> = [
  { id: "proofreader", label: "Proofreader" },
  { id: "raw", label: "Raw pages" },
  { id: "stitch", label: "Stitch" },
  { id: "split", label: "Split" },
  { id: "watermark", label: "Watermark" },
  { id: "enhance", label: "Enhance" },
  { id: "optimizer", label: "Optimize" },
  { id: "blogger", label: "Blogger" },
  { id: "imgur", label: "Image host" },
  { id: "guides", label: "Guides" },
  { id: "resources", label: "Resources" },
];

export default function AianProductionTopbar({
  mode, onModeChange, processing, activeId, onRotateImage,
  canUndoWorkspace, canRedoWorkspace, onUndoWorkspace, onRedoWorkspace,
  onExportWorkspace, onImportWorkspace, onCloseWorkspace,
  hasDownloadActions, hasDownloads, onDownload, canExportPsd,
  downloadPsdLoading, onDownloadPsd, toolsPanelVisible, onToolsPanelToggle,
  isCompactViewport, onOpenShortcuts, sidebarCollapsed = false, onSidebarToggle,
  userDisplayName, userDisplayEmail, onOpenSettings, onOpenModelRankings,
  onOpenScanlationFeed, onReplayTour, onLogout, batchThreads,
  onBatchThreadsChange, batchThreadsEnabled, onBatchThreadsToggle,
  viewMode, onViewModeChange,
}: AianProductionTopbarProps) {
  const handleExtraMode = (value: string) => {
    if (value) onModeChange(value as ToolMode);
  };

  return (
    <header className="aian-production-topbar">
      <div className="aian-production-identity">
        <span className="aian-production-mark" aria-hidden="true">A</span>
        {!isCompactViewport && <span className="aian-production-name">AiAN <strong>Studio</strong></span>}
        <span className="aian-production-divider" />
        <span className="aian-production-context">Chapter workspace</span>
      </div>
      <nav className="aian-production-modes" aria-label="Production stages">
        {PRIMARY_MODES.map(({ id, label, icon: Icon }) => (
          <button key={id} type="button" className={`aian-production-mode ${mode === id ? "is-active" : ""}`} aria-pressed={mode === id} onClick={() => onModeChange(id)}>
            <Icon size={15}/><span>{label}</span>
          </button>
        ))}
        <label className="aian-production-more">
          <span className="sr-only">More tools</span>
          <select value={EXTRA_MODES.some((item) => item.id === mode) ? mode : ""} onChange={(event) => handleExtraMode(event.target.value)} aria-label="More tools">
            <option value="">More</option>
            {EXTRA_MODES.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
          </select>
          <ChevronDown size={12} aria-hidden="true"/>
        </label>
      </nav>
      <div className="aian-production-actions">
        <div className="aian-production-history" role="group" aria-label="Workspace history">
          <button type="button" className="aian-production-icon" title="Undo" aria-label="Undo" disabled={!canUndoWorkspace || processing} onClick={onUndoWorkspace}><Undo2 size={16}/></button>
          <button type="button" className="aian-production-icon" title="Redo" aria-label="Redo" disabled={!canRedoWorkspace || processing} onClick={onRedoWorkspace}><Redo2 size={16}/></button>
        </div>
        <div className="aian-production-separator"/>
        <button type="button" className="aian-production-icon" title="Import workspace" aria-label="Import workspace" onClick={onImportWorkspace}><FolderOpen size={16}/></button>
        <button type="button" className="aian-production-icon" title="Save workspace" aria-label="Save workspace" onClick={onExportWorkspace}><FilePlus2 size={16}/></button>
        <button type="button" className="aian-production-icon" title="Rotate active page" aria-label="Rotate active page" disabled={!activeId || processing} onClick={() => activeId && onRotateImage(activeId)}><RotateCw size={16}/></button>
        <details className="aian-production-export">
          <summary className="aian-production-export-trigger" aria-label="Export chapter" title="Export chapter"><Download size={15}/><span>Export</span><ChevronDown size={12}/></summary>
          <div className="aian-production-export-menu">
            <button type="button" disabled={!hasDownloadActions && !hasDownloads} onClick={() => onDownload(null)}>Export current result</button>
            <button type="button" disabled={!hasDownloadActions && !hasDownloads} onClick={() => onDownload(mode)}>Export {mode}</button>
            <button type="button" disabled={!canExportPsd || downloadPsdLoading} onClick={onDownloadPsd}>Export layered PSD</button>
            <button type="button" disabled={!activeId} onClick={onCloseWorkspace}>Close chapter</button>
          </div>
        </details>
        <div className="aian-production-separator"/>
        {onSidebarToggle && <button type="button" className="aian-production-icon" aria-label={sidebarCollapsed ? "Show pages" : "Hide pages"} title={sidebarCollapsed ? "Show pages" : "Hide pages"} onClick={onSidebarToggle}><PanelLeft size={16}/></button>}
        <button type="button" className={`aian-production-icon ${toolsPanelVisible ? "is-selected" : ""}`} aria-label={toolsPanelVisible ? "Hide inspector" : "Show inspector"} title={toolsPanelVisible ? "Hide inspector" : "Show inspector"} onClick={onToolsPanelToggle}><PanelRight size={16}/></button>
        <button type="button" className="aian-production-icon" aria-label="Keyboard shortcuts" title="Keyboard shortcuts" onClick={onOpenShortcuts}><SlidersHorizontal size={16}/></button>
        <details className="aian-production-more-menu">
          <summary className="aian-production-icon" aria-label="More workspace actions" title="More workspace actions"><WandSparkles size={16}/></summary>
          <div className="aian-production-popover">
            <button type="button" onClick={() => onViewModeChange(viewMode === "long_strip" ? "paginated" : "long_strip")}><Sparkles size={14}/> Toggle page view</button>
            <button type="button" onClick={() => onBatchThreadsToggle(!batchThreadsEnabled)}><Zap size={14}/>{batchThreadsEnabled ? "Disable batch threads" : "Enable batch threads"}</button>
            <label>Batch threads <input type="number" min={1} max={16} value={batchThreads} onChange={(event) => onBatchThreadsChange(Math.max(1, Math.min(16, Number(event.target.value) || 1)))}/></label>
            {onOpenModelRankings && <button type="button" onClick={onOpenModelRankings}><Sparkles size={14}/> Model rankings</button>}
            {onOpenScanlationFeed && <button type="button" onClick={onOpenScanlationFeed}><BookOpen size={14}/> Community feed</button>}
            {onReplayTour && <button type="button" onClick={onReplayTour}><Download size={14}/> Replay tour</button>}
            <button type="button" onClick={onOpenShortcuts}><SlidersHorizontal size={14}/> Shortcuts</button>
          </div>
        </details>
        <details className="aian-production-account">
          <summary className="aian-production-account-trigger" aria-label="Account menu">
            <UserRound size={15}/>
            {!isCompactViewport && <span>{userDisplayName || "Account"}</span>}
            <ChevronDown size={12}/>
          </summary>
          <div className="aian-production-popover">
            <div className="aian-production-email">{userDisplayEmail}</div>
            {onOpenSettings && <button type="button" onClick={onOpenSettings}><Settings2 size={14}/> Settings</button>}
            <button type="button" onClick={onLogout}><LogOut size={14}/> Sign out</button>
          </div>
        </details>
      </div>
    </header>
  );
}
