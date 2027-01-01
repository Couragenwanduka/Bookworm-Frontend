import type { Metadata } from "next";
import { Suspense } from "react";
import ReadingRoom from "@/components/reading-room";
import { getBooks } from "@/lib/api";
import { RoomSkeleton } from "@/components/loading";

export const metadata: Metadata = { title: "Reading room" };

const Room = async () => <ReadingRoom books={await getBooks()} />;

const RoomPage = () => (
  <Suspense fallback={<RoomSkeleton />}>
    <Room />
  </Suspense>
);

export default RoomPage;
