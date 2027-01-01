import type { Metadata } from "next";
import { Suspense } from "react";
import Stacks from "@/components/stacks";
import { getBooks } from "@/lib/api";

export const metadata: Metadata = { title: "Browse the stacks" };

const Load = async ({ searchParams }: { searchParams: PageProps<"/stacks">["searchParams"] }) => {
  const [books, sp] = await Promise.all([getBooks(), searchParams]);
  const q = typeof sp.q === "string" ? sp.q.slice(0, 100) : "";
  return <Stacks books={books} initialQuery={q} />;
};

const StacksPage = ({ searchParams }: PageProps<"/stacks">) => (
  <Suspense fallback={<p className="text-muted">Walking to the stacks…</p>}>
    <Load searchParams={searchParams} />
  </Suspense>
);

export default StacksPage;
