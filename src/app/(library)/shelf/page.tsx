import type { Metadata } from "next";
import { Suspense } from "react";
import MyShelf from "@/components/my-shelf";
import { getBooks } from "@/lib/api";

export const metadata: Metadata = { title: "My shelf" };

const Load = async () => <MyShelf books={await getBooks()} />;

const ShelfPage = () => (
  <Suspense fallback={<p className="text-muted">Dusting the shelves…</p>}>
    <Load />
  </Suspense>
);

export default ShelfPage;
