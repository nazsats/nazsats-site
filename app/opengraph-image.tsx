import { ImageResponse } from "next/og";

export const alt = "NAZSATS — AI Systems and Secure Software";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", background: "linear-gradient(120deg, #100e10, #221619 72%, #412727)", color: "#faf2f0", width: "100%", height: "100%", padding: 82 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 24, fontSize: 46, fontWeight: 800, letterSpacing: 5 }}>
          <svg width="78" height="78" viewBox="0 0 64 64">
            <rect width="64" height="64" rx="15" fill="#c2410c" />
            <path d="M10 45V19h5l10 16V19h5v26h-5L15 29v16z" fill="#fdfcfb" />
            <path d="M34 19h20v5L41 40h13v5H34v-5l13-16H34z" fill="#fee5d4" />
          </svg>
          NAZSATS
        </div>
        <div style={{ fontSize: 89, fontWeight: 800, letterSpacing: -4, marginTop: 35 }}>AI systems.</div>
        <div style={{ fontSize: 89, fontWeight: 800, letterSpacing: -4, color: "#ff907d" }}>Secure by design.</div>
        <div style={{ fontSize: 27, color: "#bcb0b1", marginTop: 15 }}>LLM applications · Encryption · Post-quantum readiness</div>
      </div>
    ),
    size,
  );
}
