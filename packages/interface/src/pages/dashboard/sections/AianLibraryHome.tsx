import { useState, type HTMLAttributes, type InputHTMLAttributes } from "react";
import {
  ArrowRight,
  BookOpen,
  CloudDownload,
  FileImage,
  FolderOpen,
  Settings2,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import SupabaseLibraryDialog from "../../../components/dashboard/SupabaseLibraryDialog";
import "./aian-library-home.css";

interface AianLibraryHomeProps {
  getRootProps: () => Record<string, unknown>;
  getInputProps: () => Record<string, unknown>;
  isDragActive: boolean;
  onDrop: (files: File[], folders?: ReadonlyMap<File, string>) => void | Promise<void>;
  onImportWorkspace: () => void;
  onOpenSettings?: () => void;
}

export default function AianLibraryHome({
  getRootProps,
  getInputProps,
  isDragActive,
  onDrop,
  onImportWorkspace,
  onOpenSettings,
}: AianLibraryHomeProps) {
  const [supabaseOpen, setSupabaseOpen] = useState(false);
  const rootProps = getRootProps() as HTMLAttributes<HTMLDivElement>;
  const inputProps = getInputProps() as InputHTMLAttributes<HTMLInputElement>;

  return (
    <>
      <div className="aian-library-home">
        <header className="aian-library-header">
          <a className="aian-library-brand" href="#/" aria-label="AiAN Studio home">
            <span className="aian-library-mark" aria-hidden="true">A</span>
            <span>AiAN <strong>Studio</strong></span>
          </a>
          <div className="aian-library-header-actions">
            <span className="aian-library-local-pill"><span /> Local-first workspace</span>
            {onOpenSettings && (
              <button type="button" className="aian-library-icon-button" onClick={onOpenSettings} aria-label="Open settings" title="Settings">
                <Settings2 size={17} />
              </button>
            )}
          </div>
        </header>

        <section className="aian-library-content">
          <section className="aian-library-intro">
            <div className="aian-library-eyebrow"><span /> YOUR WORKSPACE</div>
            <h1>Every chapter starts <em>here.</em></h1>
            <p>Bring in your pages or connect a chapter library. Your source files stay in your control while you move through recognition, translation, cleanup and lettering.</p>
          </section>

          <section className="aian-library-actions" aria-label="Start a chapter">
            <div
              {...rootProps}
              className={`aian-library-dropzone ${isDragActive ? "is-drag-active" : ""}`}
              aria-label="Import chapter pages by browsing or dropping files"
            >
              <input {...inputProps} />
              <span className="aian-library-action-icon"><FileImage size={22} /></span>
              <span className="aian-library-action-title">Import a chapter</span>
              <span className="aian-library-action-copy">Images, folders, CBZ, ZIP, PDF and PSD</span>
              <span className="aian-library-browse">
                {isDragActive ? "Release to add pages" : "Browse files or drop them here"}
                <ArrowRight size={14} />
              </span>
              <span className="aian-library-drop-hint">Your pages are processed locally where supported.</span>
            </div>

            <article className="aian-library-action-card">
              <span className="aian-library-action-icon aian-library-cloud"><CloudDownload size={22} /></span>
              <span className="aian-library-action-title">Connect your library</span>
              <span className="aian-library-action-copy">Browse series and chapters stored in your Supabase project.</span>
              <button type="button" className="aian-library-secondary-action" onClick={() => setSupabaseOpen(true)}>
                Open Supabase Library <ArrowRight size={14} />
              </button>
            </article>

            <article className="aian-library-action-card">
              <span className="aian-library-action-icon aian-library-workspace"><FolderOpen size={22} /></span>
              <span className="aian-library-action-title">Open a saved workspace</span>
              <span className="aian-library-action-copy">Restore an AiAN workspace file and continue where you left off.</span>
              <button type="button" className="aian-library-secondary-action" onClick={onImportWorkspace}>
                Choose workspace file <ArrowRight size={14} />
              </button>
            </article>
          </section>

          <section className="aian-library-principles">
            <div className="aian-library-principle">
              <ShieldCheck size={17} />
              <div><strong>Review before applying</strong><span>OCR and translation stay editable.</span></div>
            </div>
            <div className="aian-library-principle">
              <Sparkles size={17} />
              <div><strong>Local models first</strong><span>Cloud providers are optional.</span></div>
            </div>
            <div className="aian-library-principle">
              <BookOpen size={17} />
              <div><strong>Manhwa-native workflow</strong><span>Pages, regions and lettering stay together.</span></div>
            </div>
          </section>
        </section>

        <footer className="aian-library-footer">
          <span>AiAN Studio</span>
          <span>Manhwa production workspace</span>
        </footer>
      </div>

      <SupabaseLibraryDialog
        open={supabaseOpen}
        onClose={() => setSupabaseOpen(false)}
        onImport={onDrop}
      />
    </>
  );
}
