import fs from "fs/promises";
import path from "path";

interface AvatarSpec {
  file: string;
  initials: string;
  bg1: string;
  bg2: string;
  accent: string;
  glow: string;
  symbol: string;
}

const SPECS: AvatarSpec[] = [
  { file: "maya.svg", initials: "ML", bg1: "#4c1d95", bg2: "#ec4899", accent: "#fbcfe8", glow: "#f472b6", symbol: "✦" },
  { file: "arjun.svg", initials: "AK", bg1: "#1e1b4b", bg2: "#7c3aed", accent: "#c4b5fd", glow: "#818cf8", symbol: "◈" },
  { file: "sofia.svg", initials: "SR", bg1: "#701a75", bg2: "#f43f5e", accent: "#ffe4e6", glow: "#fb7185", symbol: "✧" },
  { file: "liam.svg", initials: "LC", bg1: "#312e81", bg2: "#06b6d4", accent: "#cffafe", glow: "#22d3ee", symbol: "◆" },
  { file: "ananya.svg", initials: "AP", bg1: "#581c87", bg2: "#db2777", accent: "#fce7f3", glow: "#f472b6", symbol: "❀" },
  { file: "noah.svg", initials: "NJ", bg1: "#0f172a", bg2: "#6366f1", accent: "#e0e7ff", glow: "#818cf8", symbol: "▲" },
  { file: "chloe.svg", initials: "CK", bg1: "#4a044e", bg2: "#a855f7", accent: "#f3e8ff", glow: "#c084fc", symbol: "✶" },
  { file: "ethan.svg", initials: "EW", bg1: "#1e293b", bg2: "#8b5cf6", accent: "#ddd6fe", glow: "#a78bfa", symbol: "●" },
  { file: "zara.svg", initials: "ZA", bg1: "#831843", bg2: "#9333ea", accent: "#fae8ff", glow: "#e879f9", symbol: "❋" },
  { file: "dev.svg", initials: "DP", bg1: "#172554", bg2: "#ec4899", accent: "#fbcfe8", glow: "#f472b6", symbol: "◇" },
  { file: "elena.svg", initials: "EV", bg1: "#3b0764", bg2: "#f97316", accent: "#ffedd5", glow: "#fb923c", symbol: "☀" },
  { file: "marcus.svg", initials: "MB", bg1: "#1e1b4b", bg2: "#14b8a6", accent: "#ccfbf1", glow: "#2dd4bf", symbol: "⬢" },
  { file: "priya.svg", initials: "PN", bg1: "#4c1d95", bg2: "#e11d48", accent: "#ffe4e6", glow: "#fb7185", symbol: "✿" },
  { file: "admin.svg", initials: "CC", bg1: "#090512", bg2: "#9333ea", accent: "#f472b6", glow: "#c084fc", symbol: "♥" },
];

function makeSvg(s: AvatarSpec, variant = 0): string {
  const id = `${s.file.replace(".svg", "")}_${variant}`;
  const shiftX = variant === 0 ? 0 : variant === 1 ? 60 : -50;
  const shiftY = variant === 0 ? 0 : variant === 1 ? -40 : 50;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 800" width="600" height="800">
  <defs>
    <linearGradient id="bg_${id}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${s.bg1}"/>
      <stop offset="55%" stop-color="${s.bg2}"/>
      <stop offset="100%" stop-color="#0d061a"/>
    </linearGradient>
    <radialGradient id="gl1_${id}" cx="${30 + variant * 18}%" cy="22%" r="55%">
      <stop offset="0%" stop-color="${s.glow}" stop-opacity="0.72"/>
      <stop offset="100%" stop-color="${s.glow}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="gl2_${id}" cx="82%" cy="68%" r="48%">
      <stop offset="0%" stop-color="${s.accent}" stop-opacity="0.35"/>
      <stop offset="100%" stop-color="${s.accent}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="sil_${id}" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="#090512" stop-opacity="0.55"/>
    </linearGradient>
  </defs>
  <rect width="600" height="800" fill="url(#bg_${id})"/>
  <rect width="600" height="800" fill="url(#gl1_${id})"/>
  <rect width="600" height="800" fill="url(#gl2_${id})"/>

  <!-- Ambient concentric rings -->
  <circle cx="${300 + shiftX}" cy="${290 + shiftY}" r="220" fill="none" stroke="${s.accent}" stroke-opacity="0.16" stroke-width="1.5"/>
  <circle cx="${300 + shiftX}" cy="${290 + shiftY}" r="168" fill="none" stroke="${s.accent}" stroke-opacity="0.22" stroke-width="1" stroke-dasharray="6 8"/>

  <!-- Soft bokeh orbs -->
  <circle cx="110" cy="145" r="46" fill="${s.accent}" fill-opacity="0.14"/>
  <circle cx="495" cy="195" r="64" fill="${s.glow}" fill-opacity="0.2"/>
  <circle cx="470" cy="540" r="38" fill="${s.accent}" fill-opacity="0.12"/>
  <circle cx="95" cy="585" r="52" fill="${s.glow}" fill-opacity="0.15"/>

  <!-- Stylized portrait silhouette -->
  <circle cx="300" cy="300" r="108" fill="url(#sil_${id})"/>
  <path d="M120 715 C120 535, 200 455, 300 455 C400 455, 480 535, 480 715 L480 800 L120 800 Z" fill="url(#sil_${id})"/>

  <!-- Monogram glass emblem -->
  <circle cx="300" cy="300" r="88" fill="#090512" fill-opacity="0.28" stroke="#ffffff" stroke-opacity="0.32" stroke-width="2"/>
  <text x="300" y="324" text-anchor="middle" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif" font-size="68" font-weight="800" fill="#ffffff" letter-spacing="2">${s.initials}</text>

  <!-- Subtle sparkles -->
  <text x="148" y="218" font-size="30" fill="${s.accent}" fill-opacity="0.82">${s.symbol}</text>
  <text x="440" y="340" font-size="24" fill="#ffffff" fill-opacity="0.7">✦</text>
  <text x="190" y="458" font-size="18" fill="${s.accent}" fill-opacity="0.6">✧</text>

  <!-- Bottom vignette -->
  <linearGradient id="vig_${id}" x1="0%" y1="0%" x2="0%" y2="100%">
    <stop offset="0%" stop-color="#090512" stop-opacity="0"/>
    <stop offset="100%" stop-color="#090512" stop-opacity="0.82"/>
  </linearGradient>
  <rect y="520" width="600" height="280" fill="url(#vig_${id})"/>
</svg>`;
}

export async function generateDemoAvatars() {
  const outDir = path.join(process.cwd(), "public", "demo-avatars");
  await fs.mkdir(outDir, { recursive: true });
  for (const spec of SPECS) {
    await fs.writeFile(path.join(outDir, spec.file), makeSvg(spec, 0), "utf-8");
    const altName = spec.file.replace(".svg", "-2.svg");
    await fs.writeFile(path.join(outDir, altName), makeSvg(spec, 1), "utf-8");
  }
  console.log(`Generated ${SPECS.length * 2} demo avatar assets in public/demo-avatars`);
}

if (require.main === module) {
  generateDemoAvatars().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
