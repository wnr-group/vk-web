"use client";

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <html lang="en">
      <body
        style={{ fontFamily: "system-ui, sans-serif", background: "#FAF4EA", color: "#2B1810" }}
      >
        <main style={{ maxWidth: 520, margin: "15vh auto", padding: 16, textAlign: "center" }}>
          <h1>Something went wrong.</h1>
          <p>Please try again. If it keeps happening, call or WhatsApp Lakshmi Wood Carvings.</p>
          <button
            type="button"
            onClick={reset}
            style={{
              padding: "12px 20px",
              borderRadius: 8,
              border: 0,
              background: "#C9973A",
              color: "#2B1810",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
