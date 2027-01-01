"use client";

const ErrorPage = ({ retry }: { error: unknown; retry: () => void }) => (
  <main className="flex-1 grid place-items-center px-6 text-center">
    <div>
      <p className="text-sm uppercase tracking-[0.2em] text-amber">The lights flickered</p>
      <h1 className="font-serif text-3xl font-semibold mt-3">We could not reach the library.</h1>
      <p className="text-sky mt-3">Your place in the book is safe. Try again in a moment.</p>
      <button
        type="button"
        onClick={() => retry()}
        className="mt-6 rounded-xl bg-amber text-ink font-medium px-5 py-3"
      >
        Try again
      </button>
    </div>
  </main>
);

export default ErrorPage;
