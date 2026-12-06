import type { CSSProperties } from "react";

const confetti = [
  [-108, -30, 75], [-88, -68, 120], [-43, -89, 175], [-8, -102, 125],
  [44, -89, 210], [84, -72, 160], [110, -37, 125], [120, 10, 140],
  [91, 52, 165], [48, 72, 210], [-63, 69, 125], [-112, 35, 180],
];

export default function CompanyCelebration() {
  return (
    <div className="company-confirmation-art" aria-hidden="true">
      {confetti.map(([x, y, tilt], index) => (
        <i key={index} style={{ "--x": `${x}px`, "--y": `${y}px`, "--tilt": `${tilt}deg` } as CSSProperties} />
      ))}
      <svg viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="20" cy="20" r="17" />
        <path d="m13 20 5 5 9-10" />
      </svg>
    </div>
  );
}
