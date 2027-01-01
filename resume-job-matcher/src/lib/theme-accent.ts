export const DEFAULT_ACCENT = "#a34f36";
export const ACCENT_KEY = "skillmatch-accent";
export const ACCENT_PRESETS = [
  { name: "Terracotta", color: DEFAULT_ACCENT },
  { name: "Copper", color: "#925a38" },
  { name: "Rose", color: "#a34c62" },
  { name: "Ochre", color: "#8b5e22" },
  { name: "Cocoa", color: "#754b3d" },
  { name: "Plum", color: "#694b70" },
];

const shades = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
const accentNames = ["main", "ink", "soft", "tint", "border", "wash", "dark-ink", "dark-tint", "dark-hero"];
const validHex = (s: unknown): s is string => typeof s === "string" && /^#[0-9a-f]{6}$/i.test(s);
function rgb(hex: string) {
  return [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
}
function mix(a: string, b: string, amount: number) {
  const x = rgb(a), y = rgb(b);
  return "#" + x.map((v, i) => Math.round(v * (1 - amount) + y[i] * amount).toString(16).padStart(2, "0")).join("");
}
function luminance(hex: string) {
  const [r, g, b] = rgb(hex).map(v => {
    const n = v / 255;
    return n <= 0.04045 ? n / 12.92 : Math.pow((n + 0.055) / 1.055, 2.4);
  });
  return r * 0.2126 + g * 0.7152 + b * 0.0722;
}
function whiteSafe(hex: string) {
  let result = hex;
  while (1.05 / (luminance(result) + 0.05) < 4.5) result = mix(result, "#000000", 0.08);
  return result;
}
function palette(color: string): Record<string, string> {
  const base = whiteSafe(color);
  const vars: Record<string, string> = {};
  const amounts = [0.95, 0.88, 0.74, 0.57, 0.32, 0.12];
  for (const [name, hue] of [["indigo", base], ["violet", whiteSafe(mix(base, "#a97832", 0.22))]]) {
    shades.forEach((shade, i) => {
      vars["--color-" + name + "-" + shade] = i < 6 ? mix(hue, "#ffffff", amounts[i]) :
        i === 6 ? hue : mix(hue, "#000000", [0.16, 0.31, 0.46, 0.64][i - 7]);
    });
  }
  Object.assign(vars, {
    "--accent-main": base, "--accent-ink": mix(base, "#000000", 0.16),
    "--accent-soft": mix(base, "#ffffff", 0.86), "--accent-tint": mix(base, "#ffffff", 0.94),
    "--accent-border": mix(base, "#ffffff", 0.72), "--accent-wash": mix("#f2e4d4", base, 0.18),
    "--accent-dark-ink": mix(base, "#ffffff", 0.65), "--accent-dark-tint": mix(base, "#302722", 0.32),
    "--accent-dark-hero": mix(base, "#302722", 0.72),
  });
  return vars;
}
export function readAccent(): string {
  try {
    const saved = JSON.parse(localStorage.getItem(ACCENT_KEY) || "null");
    return validHex(saved?.color) ? saved.color.toLowerCase() : DEFAULT_ACCENT;
  } catch { return DEFAULT_ACCENT; }
}
export function applyAccent(color: string) {
  const root = document.documentElement;
  const names = [...["indigo", "violet"].flatMap(n => shades.map(s => "--color-" + n + "-" + s)),
    ...accentNames.map(n => "--accent-" + n)];
  if (!validHex(color) || color.toLowerCase() === DEFAULT_ACCENT) {
    names.forEach(n => root.style.removeProperty(n));
    return;
  }
  Object.entries(palette(color)).forEach(([name, value]) => root.style.setProperty(name, value));
}
export function saveAccent(color: string) {
  if (!validHex(color)) return;
  const normalized = color.toLowerCase();
  applyAccent(normalized);
  try {
    if (normalized === DEFAULT_ACCENT) localStorage.removeItem(ACCENT_KEY);
    else localStorage.setItem(ACCENT_KEY, JSON.stringify({ color: normalized, variables: palette(normalized) }));
  } catch { /* Keep the current page usable when storage is unavailable. */ }
}

// Apply the saved palette before the page paints.
export const accentBootstrap = "try{var a=JSON.parse(localStorage.getItem('skillmatch-accent')||'null');if(a&&a.variables){Object.entries(a.variables).forEach(function(e){if(/^--(?:color-(?:indigo|violet)-(?:50|100|200|300|400|500|600|700|800|900|950)|accent-(?:main|ink|soft|tint|border|wash|dark-ink|dark-tint|dark-hero))$/.test(e[0])&&typeof e[1]==='string'&&/^#[0-9a-f]{6}$/i.test(e[1]))document.documentElement.style.setProperty(e[0],e[1])})}}catch(e){}";
