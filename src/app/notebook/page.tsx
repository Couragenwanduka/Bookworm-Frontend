import type { Metadata } from "next";
import Notebook from "@/components/notebook";
import TopBar from "@/components/top-bar";

export const metadata: Metadata = { title: "Notebook" };

const NotebookPage = () => (
  <>
    <TopBar />
    <main className="flex-1 px-4 sm:px-10 pb-20">
      <section className="max-w-3xl mx-auto pt-8">
        <p className="text-sm uppercase tracking-[0.2em] text-amber">Your notebook</p>
        <h1 className="font-serif text-4xl font-semibold mt-2 mb-8">Lines worth keeping</h1>
        <Notebook />
        <p className="text-sm text-sky/80 mt-6">Saved on this device. Signing in to keep them everywhere is coming.</p>
      </section>
    </main>
  </>
);

export default NotebookPage;
