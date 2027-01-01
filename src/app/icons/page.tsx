import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Icon, { ICON_NAMES } from "@/components/icons";
import LogoMark from "@/components/logo";
import TopBar from "@/components/top-bar";

export const metadata: Metadata = { title: "Icon pack" };

/** The icon pack, for design review. Development only. */
const IconsPage = () => {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <>
      <TopBar />
      <main className="flex-1 px-6 sm:px-10 pb-20">
        <section className="max-w-5xl mx-auto pt-10">
          <p className="text-sm uppercase tracking-[0.2em] text-amber">
            Design
          </p>
          <h1 className="font-serif text-4xl font-semibold mt-2">
            The Bookworm icon pack
          </h1>
          <p className="text-sky mt-3 max-w-2xl">
            {ICON_NAMES.length} library icons on a 24px grid, one stroke weight,
            round ends. They take the colour of the text around them. Use{" "}
            <code className="text-amber">{'<Icon name="armchair" />'}</code>.
          </p>

          <div className="mt-8 flex items-center gap-6 rounded-2xl bg-card text-ink p-6">
            <LogoMark size={56} className="text-amber" />
            <div>
              <p className="font-serif text-xl font-semibold">The mark</p>
              <p className="text-sm text-muted">
                Four quarter circles, redrawn from the 2023 logo. Also the
                favicon.
              </p>
            </div>
          </div>

          <ul className="mt-6 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
            {ICON_NAMES.map((n) => (
              <li
                key={n}
                className="rounded-xl bg-card text-ink p-4 flex flex-col items-center gap-3"
              >
                <Icon name={n} size={28} />
                <code className="text-xs text-muted">{n}</code>
              </li>
            ))}
          </ul>

          <div className="mt-6 grid sm:grid-cols-3 gap-3">
            {[
              ["On the wall", "bg-ink2 text-sky"],
              ["Lamplight", "bg-[#2a1c0d] text-amber"],
              ["On paper", "bg-paper text-amber-ink"],
            ].map(([label, cls]) => (
              <div key={label} className={`rounded-xl p-5 ${cls}`}>
                <p className="text-xs uppercase tracking-[0.15em] opacity-80">
                  {label}
                </p>
                <div className="flex flex-wrap gap-4 mt-4">
                  {(
                    [
                      "armchair",
                      "stacks",
                      "bookcase",
                      "notebook",
                      "lamp",
                      "candle",
                      "sparkles",
                      "library-card",
                    ] as const
                  ).map((n) => (
                    <Icon key={n} name={n} size={24} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
    </>
  );
};

export default IconsPage;
