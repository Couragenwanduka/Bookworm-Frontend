import type { Metadata } from "next";
import { Suspense } from "react";
import MyShelf from "@/components/my-shelf";
import { getBooks } from "@/lib/api";
import { ShelfSkeleton } from "@/components/loading";

export const metadata: Metadata = { title: "My shelf" };

const Load = async () => <MyShelf books={await getBooks()} />;

const ShelfPage = () => (
  <Suspense fallback={<ShelfSkeleton />}>
    <Load />
  </Suspense>
);

export default ShelfPage;
