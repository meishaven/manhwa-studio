"use client";

import { useState } from "react";
import {
  ArrowRight,
  Check,
  Cloud,
  Cpu,
  Eraser,
  Files,
  Languages,
  Layers3,
  Menu,
  Monitor,
  ScanText,
  Settings2,
  ShieldCheck,
  Type,
  X,
} from "lucide-react";

const REPO = "https://github.com/meishaven/manhwa-studio";
const RELEASES = `${REPO}/releases/latest`;
const ISSUES = `${REPO}/issues`;

const features = [
  { icon: ScanText, title: "Korean text recognition", text: "Detect and recognize dialogue in speech bubbles and visual regions. Keep the source text available for review." },
  { icon: Languages, title: "Context-aware translation", text: "Translate chapters with page context, configurable providers and room for manual corrections." },
  { icon: Eraser, title: "Artwork cleanup", text: "Remove original lettering and repair the area underneath while keeping the original page accessible." },
  { icon: Type, title: "Natural typesetting", text: "Fit translated text to bubbles, adjust lettering and export a page that still feels like a manhwa." },
  { icon: Layers3, title: "Chapter production", text: "Move through pages, long vertical strips, cleanup and export in one connected workspace." },
  { icon: Cpu, title: "Local-first models", text: "Use local OCR and translation where practical. Cloud services stay optional and under your control." },
];

const stages = [
  ["01", "Bring in a chapter", "Import local pages or connect to your Supabase library."],
  ["02", "Recognize the dialogue", "Review detected regions and OCR text before translating."],
  ["03", "Translate and refine", "Keep Korean and English together, fix nuance and preserve terminology."],
  ["04", "Clean and typeset", "Repair the artwork, place the lettering and export the chapter."],
];

function Mark() {
  return (
    <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-jade/35 bg-jade/10 text-jade">
      <svg viewBox="0 0 32 32" width="23" height="23" fill="none" aria-hidden="true">
        <path d="M7 25 15.8 6.5 25 25M10 19.2h11.5" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M22.2 7.5h3.6v3.6" stroke="#D99A67" strokeWidth="2" strokeLinecap="round"/>
      </svg>
    </span>
  );
}

function ProductPreview() {
  return (
    <div className="relative mx-auto w-full max-w-[650px]">
      <div className="absolute -inset-8 rounded-[36px] bg-jade/[0.05] blur-3xl" aria-hidden="true" />
      <div className="relative overflow-hidden rounded-2xl border border-line bg-[#151c1f] shadow-2xl shadow-black/30">
        <div className="flex h-12 items-center justify-between border-b border-line px-4">
          <div className="flex items-center gap-2"><Mark/><span className="text-sm font-semibold tracking-wide">AiAN Studio</span></div>
          <div className="flex items-center gap-2 text-[11px] text-muted"><span className="h-2 w-2 rounded-full bg-jade"/><span>Local workspace</span></div>
        </div>
        <div className="grid min-h-[360px] grid-cols-[150px_minmax(0,1fr)_170px]">
          <aside className="border-r border-line p-3">
            <p className="mb-3 text-[10px] font-semibold uppercase tracking-[.16em] text-muted">Library</p>
            <div className="rounded-lg border border-jade/25 bg-jade/[0.07] p-2 text-xs text-paper">Recent chapters</div>
            <div className="mt-4 space-y-3">
              {[1,2,3].map((n) => <div key={n} className="flex gap-2 opacity-70"><div className="h-9 w-7 rounded bg-[#344044]"/><div className="min-w-0 pt-1"><div className="h-2 w-16 rounded bg-[#536166]"/><div className="mt-2 h-1.5 w-10 rounded bg-[#39464a]"/></div></div>)}
            </div>
          </aside>
          <main className="flex flex-col items-center justify-center bg-[#0f1517] p-5">
            <div className="mb-3 flex w-full items-center justify-between text-[10px] text-muted"><span>Chapter 08 · Page 12</span><span>Fit width</span></div>
            <div className="relative flex h-[285px] w-[190px] flex-col gap-2 overflow-hidden rounded-md border border-[#536166] bg-[#d8d0c0] p-3">
              <div className="h-[42%] rounded-sm bg-[#8d9a95]"/>
              <div className="absolute left-5 top-6 h-10 w-14 rounded-full border border-[#4e5e5a] bg-[#eee8d9]"/>
              <div className="absolute right-4 top-[38%] h-12 w-16 rounded-xl border border-jade bg-[#f1eee5] p-2"><div className="h-1 w-full rounded bg-[#66716d]"/><div className="mt-2 h-1 w-3/4 rounded bg-[#66716d]"/></div>
              <div className="mt-auto h-[28%] rounded-sm bg-[#9eaaa2]"/>
              <span className="absolute bottom-4 left-5 rounded bg-[#f1eee5] px-2 py-1 text-[8px] font-semibold text-[#33413d]">Dialogue region</span>
            </div>
            <div className="mt-3 flex gap-2 text-[9px] text-muted"><span>← Previous</span><span>12 / 36</span><span>Next →</span></div>
          </main>
          <aside className="border-l border-line p-3">
            <div className="mb-3 flex items-center justify-between"><p className="text-[10px] font-semibold uppercase tracking-[.16em] text-muted">Inspector</p><Settings2 size={13} className="text-muted"/></div>
            <div className="rounded-lg border border-line bg-[#1c2629] p-2">
              <p className="text-[9px] uppercase tracking-wide text-copper">Source · Korean</p>
              <p className="mt-2 text-xs text-paper">잠깐만요…</p>
              <div className="my-2 h-px bg-line"/>
              <p className="text-[9px] uppercase tracking-wide text-jade">English</p>
              <p className="mt-2 text-xs text-paper">Wait a moment…</p>
            </div>
            <div className="mt-3 rounded-lg border border-line p-2">
              <p className="text-[9px] uppercase tracking-wide text-muted">Stage status</p>
              {["Detected","OCR reviewed","Translated"].map((item) => <p key={item} className="mt-2 flex items-center gap-2 text-[10px] text-muted"><Check size={11} className="text-jade"/>{item}</p>)}
            </div>
          </aside>
        </div>
        <div className="flex items-center justify-between border-t border-line px-4 py-3 text-[10px] text-muted"><span>Chapter workspace preview</span><span className="text-jade">Review remains in your hands</span></div>
      </div>
    </div>
  );
}

export default function AianHome() {
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <main className="min-h-screen overflow-hidden bg-ink text-paper">
      <header className="sticky top-0 z-30 border-b border-line/80 bg-ink/95 backdrop-blur-sm">
        <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between px-5 sm:px-8">
          <a href="#top" className="flex items-center gap-3" aria-label="AiAN Studio home"><Mark/><span className="font-semibold tracking-tight">AiAN <span className="text-jade">Studio</span></span></a>
          <nav className="hidden items-center gap-8 text-sm text-muted md:flex" aria-label="Main navigation">
            <a className="transition hover:text-paper" href="#workflow">Workflow</a>
            <a className="transition hover:text-paper" href="#features">Capabilities</a>
            <a className="transition hover:text-paper" href="#principles">Principles</a>
            <a className="transition hover:text-paper" href={`${REPO}/tree/main/docs`}>Documentation</a>
          </nav>
          <div className="hidden items-center gap-3 md:flex">
            <a href={ISSUES} className="rounded-lg px-3 py-2 text-sm text-muted transition hover:text-paper">Feedback</a>
            <a href={RELEASES} className="inline-flex items-center gap-2 rounded-lg bg-jade px-4 py-2.5 text-sm font-semibold text-[#102019] transition hover:bg-[#7bd8ba]">Get the app <ArrowRight size={15}/></a>
          </div>
          <button type="button" className="rounded-lg border border-line p-2 md:hidden" aria-label={menuOpen ? "Close menu" : "Open menu"} aria-expanded={menuOpen} onClick={() => setMenuOpen((v) => !v)}>{menuOpen ? <X size={18}/> : <Menu size={18}/>}</button>
        </div>
        {menuOpen && <nav className="border-t border-line bg-ink px-5 py-4 md:hidden" aria-label="Mobile navigation">{[["Workflow","#workflow"],["Capabilities","#features"],["Principles","#principles"],["Documentation",`${REPO}/tree/main/docs`],["Get the app",RELEASES]].map(([label,href])=><a key={label} href={href} onClick={()=>setMenuOpen(false)} className="block border-b border-line py-3 text-sm text-muted">{label}</a>)}</nav>}
      </header>

      <section id="top" className="mx-auto grid max-w-7xl items-center gap-14 px-5 pb-24 pt-20 sm:px-8 lg:grid-cols-[.9fr_1.1fr] lg:gap-10 lg:pb-32 lg:pt-28">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border border-jade/25 bg-jade/[0.07] px-3 py-1.5 text-xs font-medium text-jade"><span className="h-1.5 w-1.5 rounded-full bg-jade"/> A workspace built around the chapter</p>
          <h1 className="mt-7 max-w-[680px] text-5xl font-semibold leading-[1.04] tracking-[-.045em] sm:text-6xl xl:text-7xl">From raw pages to a <span className="text-jade">finished manhwa.</span></h1>
          <p className="mt-6 max-w-xl text-base leading-7 text-muted sm:text-lg">Recognize Korean dialogue, translate with context, clean the artwork and typeset the result in one focused desktop workspace.</p>
          <div className="mt-9 flex flex-wrap items-center gap-3">
            <a href={RELEASES} className="inline-flex items-center gap-2 rounded-lg bg-jade px-5 py-3 text-sm font-semibold text-[#102019] transition hover:bg-[#7bd8ba]">Download AiAN Studio <ArrowRight size={16}/></a>
            <a href={`${REPO}/blob/main/README.md`} className="rounded-lg border border-line px-5 py-3 text-sm font-medium text-paper transition hover:border-muted">Explore the project</a>
          </div>
          <div className="mt-10 flex flex-wrap gap-x-7 gap-y-3 border-t border-line pt-6 text-xs text-muted">
            <span className="inline-flex items-center gap-2"><Cpu size={14} className="text-jade"/> Local-first models</span>
            <span className="inline-flex items-center gap-2"><ShieldCheck size={14} className="text-jade"/> Manual review control</span>
            <span className="inline-flex items-center gap-2"><Cloud size={14} className="text-copper"/> Cloud is optional</span>
          </div>
        </div>
        <ProductPreview/>
      </section>

      <section id="workflow" className="border-y border-line bg-[#151c1f]">
        <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8">
          <div className="max-w-2xl"><p className="text-xs font-semibold uppercase tracking-[.18em] text-jade">A connected process</p><h2 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">The chapter stays at the center.</h2><p className="mt-4 leading-7 text-muted">Move from one stage to the next without losing the source page, the selected region or the translation context.</p></div>
          <div className="mt-12 grid gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
            {stages.map(([number,title,description])=><article key={number} className="bg-[#151c1f] p-6"><p className="text-xs font-semibold tracking-[.15em] text-copper">{number}</p><h3 className="mt-5 text-lg font-semibold">{title}</h3><p className="mt-3 text-sm leading-6 text-muted">{description}</p></article>)}
          </div>
        </div>
      </section>

      <section id="features" className="mx-auto max-w-7xl px-5 py-24 sm:px-8">
        <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end"><div><p className="text-xs font-semibold uppercase tracking-[.18em] text-jade">Made for real production work</p><h2 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">Everything around a speech bubble.</h2></div><p className="max-w-md text-sm leading-6 text-muted">The tools are connected, but each stage stays reviewable. Automation should save effort—not take control away.</p></div>
        <div className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {features.map(({icon:Icon,title,text})=><article key={title} className="rounded-xl border border-line bg-[#151c1f] p-6 transition hover:border-jade/35"><span className="inline-flex rounded-lg bg-jade/10 p-2.5 text-jade"><Icon size={20}/></span><h3 className="mt-5 text-lg font-semibold">{title}</h3><p className="mt-2 text-sm leading-6 text-muted">{text}</p></article>)}
        </div>
      </section>

      <section id="principles" className="border-y border-line bg-[#151c1f]">
        <div className="mx-auto grid max-w-7xl gap-12 px-5 py-20 sm:px-8 lg:grid-cols-[.8fr_1.2fr]">
          <div><p className="text-xs font-semibold uppercase tracking-[.18em] text-copper">Product principles</p><h2 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">A tool should work with your setup.</h2><p className="mt-5 leading-7 text-muted">AiAN is designed for local workflows first. Use the models that fit your machine, connect cloud services only when you choose, and keep source pages and decisions reviewable.</p></div>
          <div className="grid gap-3 sm:grid-cols-2">
            {[
              { icon: Monitor, title: "Built for desktop", description: "A focused workspace for long chapters and precise page work." },
              { icon: Cpu, title: "Local where possible", description: "Choose OCR and translation models according to your available hardware." },
              { icon: Cloud, title: "Optional cloud services", description: "Connect your own provider or endpoint when it makes sense." },
              { icon: Files, title: "Your chapter, your call", description: "Review text and regions before applying cleanup or rendering changes." },
            ].map(({ icon: Icon, title, description }) => (
              <article key={title} className="rounded-xl border border-line p-5">
                <Icon size={18} className="text-jade" />
                <h3 className="mt-3 font-semibold">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted">{description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-24 sm:px-8">
        <div className="rounded-2xl border border-jade/25 bg-jade/[0.06] px-6 py-12 sm:px-12">
          <div className="mx-auto max-w-3xl text-center"><Mark/><h2 className="mt-6 text-3xl font-semibold tracking-tight sm:text-5xl">Make the page yours.</h2><p className="mx-auto mt-5 max-w-xl leading-7 text-muted">Explore the current release, follow development, or report what would make your chapter workflow better.</p><div className="mt-8 flex flex-wrap justify-center gap-3"><a href={RELEASES} className="inline-flex items-center gap-2 rounded-lg bg-jade px-5 py-3 text-sm font-semibold text-[#102019]">Get AiAN Studio <ArrowRight size={15}/></a><a href={ISSUES} className="rounded-lg border border-line px-5 py-3 text-sm font-medium">Share feedback</a></div></div>
        </div>
      </section>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-7xl flex-col gap-5 px-5 py-8 text-xs text-muted sm:flex-row sm:items-center sm:justify-between sm:px-8"><a href="#top" className="flex items-center gap-2 text-paper"><Mark/>AiAN Studio</a><p>Manhwa production workspace · Open source · MIT license</p><div className="flex gap-5"><a href={REPO}>Source</a><a href={RELEASES}>Releases</a><a href={ISSUES}>Support</a></div></div>
      </footer>
    </main>
  );
}
