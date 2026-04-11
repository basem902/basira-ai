import sharp from "sharp";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = resolve(__dirname, "..");
const PUBLIC_DIR = resolve(PROJECT_ROOT, "public");

const BG = "#0f0f0f";
const ACCENT = "#10b981";
const TEXT = "#ffffff";

function iconSvg(size) {
  const radius = Math.round(size * 0.2);
  const fontSize = Math.round(size * 0.55);
  // Use a generic sans-serif that ships with most OSes — the Arabic
  // character may or may not render without a font file embedded, so we
  // use Latin "B" as a reliable fallback mark.
  return `
    <svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
      <rect x="0" y="0" width="${size}" height="${size}" rx="${radius}" ry="${radius}" fill="${BG}"/>
      <text x="50%" y="50%"
            dominant-baseline="central"
            text-anchor="middle"
            font-family="Arial, Helvetica, sans-serif"
            font-weight="700"
            font-size="${fontSize}"
            fill="${TEXT}">B</text>
      <rect x="${Math.round(size * 0.15)}" y="${Math.round(size * 0.75)}"
            width="${Math.round(size * 0.7)}" height="${Math.round(size * 0.04)}"
            fill="${ACCENT}" rx="${Math.round(size * 0.02)}"/>
    </svg>
  `;
}

function ogImageSvg() {
  return `
    <svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
      <rect width="1200" height="630" fill="${BG}"/>
      <rect x="80" y="80" width="1040" height="470" rx="32" fill="none" stroke="${ACCENT}" stroke-width="4"/>
      <text x="600" y="280" dominant-baseline="central" text-anchor="middle"
            font-family="Arial, Helvetica, sans-serif" font-weight="800" font-size="120" fill="${TEXT}">
        Basira AI
      </text>
      <text x="600" y="400" dominant-baseline="central" text-anchor="middle"
            font-family="Arial, Helvetica, sans-serif" font-weight="500" font-size="40" fill="${ACCENT}">
        Real Estate Intelligence · Jeddah
      </text>
    </svg>
  `;
}

async function render(svg, outPath) {
  const buffer = Buffer.from(svg);
  await sharp(buffer).png().toFile(outPath);
  console.log("wrote", outPath);
}

mkdirSync(PUBLIC_DIR, { recursive: true });
await render(iconSvg(192), resolve(PUBLIC_DIR, "icon.png"));
await render(iconSvg(512), resolve(PUBLIC_DIR, "icon-512.png"));
await render(iconSvg(180), resolve(PUBLIC_DIR, "apple-touch-icon.png"));
await render(ogImageSvg(), resolve(PUBLIC_DIR, "og-image.png"));
console.log("all icons generated");
