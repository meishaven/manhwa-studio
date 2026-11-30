import Link from "next/link";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { PRIVACY, TERMS, type LegalDocument } from "@/content/legal";

const REPOSITORY = "https://github.com/meishaven/manhwa-studio";

const siblingDocument = (doc: LegalDocument): LegalDocument =>
  doc.slug === "terms-of-service" ? PRIVACY : TERMS;

function BrandMark() {
  return (
    <span className="grid h-9 w-9 place-items-center rounded-xl border border-jade/35 bg-jade/10 text-jade font-bold">
      A
    </span>
  );
}

export default function LegalPageTemplate({ doc }: { doc: LegalDocument }) {
  const sibling = siblingDocument(doc);

  return (
    <main className="min-h-screen bg-ink text-paper">
      <header className="border-b border-line">
        <div className="mx-auto flex h-[68px] max-w-6xl items-center justify-between px-5 sm:px-8">
          <Link href="/" className="flex items-center gap-3 font-semibold" aria-label="AiAN Studio home">
            <BrandMark />
            <span>AiAN <strong className="text-jade">Studio</strong></span>
          </Link>
          <Link href="/" className="inline-flex items-center gap-2 text-sm text-muted transition hover:text-paper">
            <ArrowLeft size={15}/> Home
          </Link>
        </div>
      </header>

      <section className="border-b border-line bg-[#151c1f]">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8">
          <p className="text-xs font-semibold uppercase tracking-[.18em] text-jade">Project information</p>
          <h1 className="mt-4 max-w-4xl text-4xl font-semibold leading-tight tracking-[-.04em] sm:text-5xl">{doc.title}</h1>
          <p className="mt-5 max-w-3xl text-base leading-7 text-muted">{doc.lead}</p>
          <p className="mt-5 max-w-3xl text-sm leading-6 text-muted">{doc.scopeNote}</p>
          <p className="mt-6 text-xs text-copper">{doc.version} · Effective {doc.effectiveDate}</p>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-10 px-5 py-14 sm:px-8 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div className="space-y-5">
          {doc.sections.map((section) => (
            <article key={section.id} id={section.id} className="scroll-mt-24 rounded-xl border border-line bg-[#151c1f] p-6 sm:p-8">
              <h2 className="text-xl font-semibold tracking-tight">{section.title}</h2>
              {section.paragraphs.map((paragraph, index) => (
                <p key={index} className="mt-4 text-sm leading-7 text-muted">{paragraph}</p>
              ))}
              {section.bullets && (
                <ul className="mt-4 space-y-3">
                  {section.bullets.map((bullet) => (
                    <li key={bullet} className="flex gap-3 text-sm leading-6 text-muted">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-jade"/>
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
              )}
            </article>
          ))}
        </div>

        <aside className="self-start space-y-4 lg:sticky lg:top-8">
          <nav aria-label="Document contents" className="rounded-xl border border-line bg-[#151c1f] p-5">
            <p className="text-xs font-semibold uppercase tracking-[.16em] text-jade">On this page</p>
            <ol className="mt-4 space-y-2">
              {doc.sections.map((section, index) => (
                <li key={section.id}>
                  <a href={`#${section.id}`} className="block rounded-md px-2 py-2 text-xs leading-5 text-muted transition hover:bg-white/[.04] hover:text-paper">
                    <span className="mr-2 text-copper">{String(index + 1).padStart(2, "0")}</span>{section.title}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
          <nav aria-label="Other project information" className="rounded-xl border border-line bg-[#151c1f] p-5">
            <p className="text-xs font-semibold uppercase tracking-[.16em] text-copper">Related</p>
            <Link href={`/${sibling.slug}/`} className="mt-3 block text-sm text-muted transition hover:text-paper">{sibling.title}</Link>
            <a href={`${REPOSITORY}/blob/main/LICENSE`} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-2 text-sm text-muted transition hover:text-paper">License <ArrowUpRight size={13}/></a>
          </nav>
        </aside>
      </section>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-5 py-7 text-xs text-muted sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <Link href="/" className="flex items-center gap-2 text-paper"><BrandMark/> AiAN Studio</Link>
          <div className="flex gap-5">
            <a href={REPOSITORY} target="_blank" rel="noreferrer">Source</a>
            <a href={`${REPOSITORY}/issues`} target="_blank" rel="noreferrer">Support</a>
            <Link href="/">Home</Link>
          </div>
        </div>
      </footer>
    </main>
  );
}
