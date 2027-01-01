import Link from "next/link";
import TopBar from "@/components/top-bar";

const NotFound = () => (
  <>
    <TopBar />
    <main className="flex-1 grid place-items-center px-6 text-center">
      <div>
        <p className="text-sm uppercase tracking-[0.2em] text-amber">Not on our shelves</p>
        <h1 className="font-serif text-3xl font-semibold mt-3">We could not find that page.</h1>
        <Link href="/stacks" className="inline-block mt-6 rounded-xl bg-amber text-ink font-medium px-5 py-3">
          Back to the library
        </Link>
      </div>
    </main>
  </>
);

export default NotFound;
