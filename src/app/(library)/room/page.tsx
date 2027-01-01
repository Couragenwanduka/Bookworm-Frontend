import type { Metadata } from "next";
import { Suspense } from "react";
import ReadingRoom from "@/components/reading-room";
import { getBooks } from "@/lib/api";

export const metadata: Metadata = { title: "Reading room" };

const Room = async () => <ReadingRoom books={await getBooks()} />;

const RoomPage = () => (
  <Suspense fallback={<p className="text-muted">Lighting the lamp…</p>}>
    <Room />
  </Suspense>
);

export default RoomPage;
