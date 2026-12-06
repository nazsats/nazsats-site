import { ImageResponse } from "next/og";

export const alt = "NAZSATS — Software & Digital Services";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", background: "linear-gradient(120deg, #f9faf7, #e2f0e7 65%, #e9eefb)", color: "#172d2a", width: "100%", height: "100%", padding: 82 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 24, fontSize: 46, fontWeight: 800, letterSpacing: 5 }}>
          <svg width="78" height="78" viewBox="0 0 64 64">
            <rect width="64" height="64" rx="15" fill="#123d37" />
            <path d="M10 45V19h5l10 16V19h5v26h-5L15 29v16z" fill="#d6f4e8" />
            <path d="M34 19h20v5L41 40h13v5H34v-5l13-16H34z" fill="#a8e2ce" />
          </svg>
          NAZSATS
        </div>
        <div style={{ fontSize: 77, fontWeight: 800, letterSpacing: -3, marginTop: 35 }}>Software &amp; digital services</div>
        <div style={{ fontSize: 30, color: "#435953", marginTop: 15 }}>Websites · SaaS · AI · Blockchain · Digital marketing</div>
      </div>
    ),
    size,
  );
}
