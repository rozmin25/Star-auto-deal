"use client";

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="grid min-h-screen place-items-center p-6 text-center">
      <div>
        <h1 className="text-2xl font-bold">Something went wrong</h1>
        <p className="mt-2 text-fg-muted">Please try again in a moment.</p>
        <button onClick={reset} className="mt-6 rounded bg-accent px-5 py-3 font-semibold text-white">Try again</button>
      </div>
    </main>
  );
}
