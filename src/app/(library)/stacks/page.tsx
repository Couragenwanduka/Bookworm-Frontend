import type { Metadata } from "next";
import { Suspense } from "react";
import Stacks from "@/components/stacks";
import { getBooks } from "@/lib/api";
import { StacksSkeleton } from "@/components/loading";

export const metadata: Metadata = { title: "Browse the stacks" };

const Load = async ({ searchParams }: { searchParams: PageProps<"/stacks">["searchParams"] }) => {
  const [books, sp] = await Promise.all([getBooks(), searchParams]);
  const q = typeof sp.q === "string" ? sp.q.slice(0, 100) : "";
  return <Stacks books={books} initialQuery={q} />;
};

const StacksPage = ({ searchParams }: PageProps<"/stacks">) => (
  <Suspense fallback={<StacksSkeleton />}>
    <Load searchParams={searchParams} />
  </Suspense>
);

export default StacksPage;
