"use client";

// Last-resort page for errors thrown while rendering the root layout. Shows nothing technical.
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, background: "#f6f6f8", color: "#16161d", fontFamily: "system-ui, sans-serif" }}>
        <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24, textAlign: "center" }}>
          <div>
            <h1 style={{ fontSize: 24 }}>Something went wrong</h1>
            <p style={{ color: "#454552" }}>Please try again in a moment.</p>
            <button onClick={reset} style={{ marginTop: 24, padding: "12px 20px", background: "#b3202a", color: "#fff", border: 0, borderRadius: 4, fontWeight: 600 }}>
              Try again
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}
