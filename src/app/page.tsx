import Link from "next/link";
import HeroActions from "@/components/hero-actions";
import LogoMark from "@/components/logo";
import Shelf from "@/components/shelf";
import TopBar from "@/components/top-bar";

/** A page of the reader, drawn in HTML so it stays sharp and accessible. */
const ReaderPreview = () => (
  <div className="relative mx-auto w-full max-w-[460px]" aria-hidden>
    <div className="sheet relative rounded-md px-8 sm:px-10 pt-10 pb-12 rotate-[-1.5deg]">
      <div className="ribbon" />
      <p className="font-serif text-lg font-semibold text-center">Chapter I.</p>
      <p className="text-center text-amber-ink tracking-[0.4em] mt-1 mb-4">❦</p>
      <div className="prose-book text-[15px]">
        <p className="first">
          It is a <mark className="hl hl-amber">truth universally acknowledged</mark>, that a single man in possession of a good
          fortune must be in want of a wife.
        </p>
        <p>
          However little known the feelings or views of such a man may be on his first entering a neighbourhood, this truth is
          so well fixed in the minds of the surrounding families…
        </p>
      </div>
    </div>
    <div className="absolute -right-2 sm:-right-10 -bottom-10 w-[250px] rounded-xl bg-card text-ink p-4 shadow-[0_18px_40px_rgba(0,0,0,0.45)] rotate-[2deg] font-sans">
      <p className="text-[11px] uppercase tracking-[0.18em] text-amber-ink">The story so far</p>
      <p className="font-serif text-[14px] leading-snug mt-1.5">
        Mrs. Bennet is determined that the new tenant of Netherfield will marry one of her five daughters
        <span className="cite">1</span>
      </p>
    </div>
  </div>
);

const FEATURES = [
  {
    title: "Type that is kind to your eyes",
    body: "Warm paper, a proper book face, drop caps and chapters that end where the author meant them to. Nothing blinks.",
    mark: "Aa",
  },
  {
    title: "Keep the lines you love",
    body: "Highlight in three colours, write a note in the margin, and find every one later in your notebook, on any device.",
    mark: "✎",
  },
  {
    title: "A companion that won’t spoil it",
    body: "Lost the thread? Ask for the story so far, or ask about a line. It only knows the chapters you have read.",
    mark: "✦",
  },
];

const STEPS = [
  { n: "1", title: "You read to chapter 12", body: "Bookworm remembers your place." },
  { n: "2", title: "Only chapters 1 to 12 go in", body: "Later chapters are never sent, so they cannot leak." },
  { n: "3", title: "Every answer shows its lines", body: "Tap a number to jump to the passage it came from." },
];

const Home = () => (
  <>
    <TopBar />
    <main className="relative flex-1">
      <section className="px-6 sm:px-10 pt-10 sm:pt-16 pb-24">
        <div className="max-w-6xl mx-auto grid lg:grid-cols-[1.05fr_1fr] gap-14 lg:gap-10 items-center">
          <div>
            <p className="text-sm uppercase tracking-[0.2em] text-amber">A reading room for classic books</p>
            <h1 className="font-serif text-[2.6rem] sm:text-6xl lg:text-[3.35rem] xl:text-6xl font-semibold mt-4 leading-[1.05]">
              Pull up a chair.
              <br />
              The library is open.
            </h1>
            <p className="text-sky text-lg mt-5 max-w-lg">
              Austen, Shelley, Stoker, Carroll and more, free to read and set in type that is kind to your eyes. Highlight
              the lines you love, and ask a companion when you lose the thread.
            </p>
            <HeroActions />
            <p className="text-sm text-sky/70 mt-4">Free, always. A library card opens every book.</p>
          </div>
          <ReaderPreview />
        </div>
      </section>

      <section className="px-6 sm:px-10 pb-24">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-end justify-between gap-4 mb-6">
            <div>
              <p className="text-sm uppercase tracking-[0.2em] text-amber">On the shelf</p>
              <h2 className="font-serif text-3xl font-semibold mt-2">Pick a spine to start</h2>
            </div>
            <Link href="/stacks" className="text-sm text-sky hover:text-cream whitespace-nowrap">
              See the whole library →
            </Link>
          </div>
          <Shelf limit={10} />
        </div>
      </section>

      <section className="px-6 sm:px-10 pb-24">
        <div className="max-w-6xl mx-auto grid md:grid-cols-3 gap-6">
          {FEATURES.map((f) => (
            <article key={f.title} className="rounded-2xl bg-card text-ink p-7 shadow-[0_14px_30px_rgba(0,0,0,0.3)]">
              <span className="grid place-items-center w-11 h-11 rounded-xl bg-amber-soft text-amber-ink font-serif text-lg font-semibold" aria-hidden>
                {f.mark}
              </span>
              <h3 className="font-serif text-xl font-semibold mt-5">{f.title}</h3>
              <p className="text-[15px] text-[#5b4a33] mt-2 leading-relaxed">{f.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="px-6 sm:px-10 pb-24">
        <div className="max-w-6xl mx-auto rounded-3xl border border-white/10 bg-black/15 p-8 sm:p-12">
          <p className="text-sm uppercase tracking-[0.2em] text-amber">How the companion stays spoiler-free</p>
          <h2 className="font-serif text-3xl font-semibold mt-2 max-w-2xl">It can only answer from pages you have already turned.</h2>
          <ol className="grid md:grid-cols-3 gap-8 mt-10">
            {STEPS.map((s) => (
              <li key={s.n} className="flex gap-4">
                <span className="grid place-items-center shrink-0 w-9 h-9 rounded-full bg-amber text-ink font-semibold">{s.n}</span>
                <div>
                  <p className="font-medium text-cream">{s.title}</p>
                  <p className="text-sky text-[15px] mt-1">{s.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="px-6 sm:px-10 pb-20 text-center">
        <h2 className="font-serif text-3xl sm:text-4xl font-semibold">Your next favourite book is already here.</h2>
        <div className="flex justify-center">
          <HeroActions />
        </div>
      </section>

      <footer className="px-6 sm:px-10 py-8 border-t border-white/10 text-sm text-sky/70">
        <div className="max-w-6xl mx-auto flex flex-wrap justify-between gap-3">
          <p>Books from Project Gutenberg, free and in the public domain.</p>
          <p className="flex items-center gap-2">
            <LogoMark size={16} className="text-amber" />
            Bookworm · a cozy place to read
          </p>
        </div>
      </footer>
    </main>
  </>
);

export default Home;
