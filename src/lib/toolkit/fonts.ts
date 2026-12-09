/** Curated Google Fonts the kits can use. Brand fonts outside the list map to the nearest style. */
export type FontStyle = "sans" | "grotesk" | "rounded" | "serif" | "display" | "mono";
export type KitFont = { name: string; style: FontStyle; weights: number[]; italic?: boolean };

export const kitFonts: KitFont[] = [
  { name: "Inter", style: "sans", weights: [400, 500, 600, 700, 800] },
  { name: "Manrope", style: "sans", weights: [400, 500, 600, 700, 800] },
  { name: "DM Sans", style: "sans", weights: [400, 500, 600, 700] },
  { name: "Plus Jakarta Sans", style: "sans", weights: [400, 500, 600, 700, 800] },
  { name: "Work Sans", style: "sans", weights: [400, 500, 600, 700] },
  { name: "IBM Plex Sans", style: "sans", weights: [400, 500, 600, 700] },
  { name: "Montserrat", style: "sans", weights: [400, 500, 600, 700, 800] },
  { name: "Roboto", style: "sans", weights: [400, 500, 700, 900] },
  { name: "Open Sans", style: "sans", weights: [400, 500, 600, 700, 800] },
  { name: "Lato", style: "sans", weights: [400, 700, 900] },
  { name: "Raleway", style: "sans", weights: [400, 500, 600, 700, 800] },
  { name: "Rubik", style: "rounded", weights: [400, 500, 600, 700, 800] },
  { name: "Figtree", style: "sans", weights: [400, 500, 600, 700, 800] },
  { name: "Space Grotesk", style: "grotesk", weights: [400, 500, 600, 700] },
  { name: "Sora", style: "grotesk", weights: [400, 500, 600, 700, 800] },
  { name: "Outfit", style: "grotesk", weights: [400, 500, 600, 700, 800] },
  { name: "Archivo", style: "grotesk", weights: [400, 500, 600, 700, 800] },
  { name: "Poppins", style: "rounded", weights: [400, 500, 600, 700, 800] },
  { name: "Nunito", style: "rounded", weights: [400, 600, 700, 800, 900] },
  { name: "Quicksand", style: "rounded", weights: [400, 500, 600, 700] },
  { name: "Fraunces", style: "serif", weights: [400, 500, 600, 700, 800] },
  { name: "Playfair Display", style: "serif", weights: [400, 500, 600, 700, 800] },
  { name: "Instrument Serif", style: "serif", weights: [400] },
  { name: "Libre Baskerville", style: "serif", weights: [400, 700] },
  { name: "DM Serif Display", style: "display", weights: [400] },
  { name: "Bricolage Grotesque", style: "display", weights: [400, 500, 600, 700, 800] },
  { name: "JetBrains Mono", style: "mono", weights: [400, 500, 600, 700] },
];

export const fontNames = kitFonts.map((f) => f.name) as [string, ...string[]];

const byName = new Map(kitFonts.map((f) => [f.name.toLowerCase(), f]));
export const findFont = (name: string) => byName.get(name.trim().toLowerCase());

/** Heaviest available weight up to `want` — headings in single-weight serifs stay at 400. */
export function weight(name: string, want: number) {
  const f = findFont(name);
  if (!f) return want;
  return f.weights.filter((w) => w <= want).pop() ?? f.weights[0];
}

const generic: Record<FontStyle, string> = {
  sans: "ui-sans-serif, system-ui, sans-serif",
  grotesk: "ui-sans-serif, system-ui, sans-serif",
  rounded: "ui-rounded, ui-sans-serif, system-ui, sans-serif",
  serif: "ui-serif, Georgia, serif",
  display: "ui-serif, Georgia, serif",
  mono: "ui-monospace, monospace",
};
export const stack = (name: string) => `"${name}", ${generic[findFont(name)?.style ?? "sans"]}`;

/** Map any font-family name (from a website or brand book) to the closest curated font. */
export function nearestFont(raw: string, role: "heading" | "body"): string | null {
  const name = raw.replace(/["']/g, "").split(",")[0].trim();
  if (!name) return null;
  const exact = findFont(name);
  if (exact) return exact.name;
  const n = name.toLowerCase();
  if (/^(system-ui|-apple-system|blinkmacsystemfont|segoe ui|helvetica|arial|sans-serif|inherit|initial|var\()/.test(n)) return null;
  if (/mono|code|courier|consol/.test(n)) return "JetBrains Mono";
  if (/nunito|rounded|quicksand|varela|comfortaa|feather|din round|circular/.test(n)) return "Nunito";
  if (/grotesk|grotesque|neue haas|aeonik|satoshi|general sans|clash|cabinet/.test(n)) return "Space Grotesk";
  if (/playfair|didot|bodoni/.test(n)) return "Playfair Display";
  if (/serif|garamond|georgia|times|tiempos|canela|freight|lyon|merriweather|caslon|baskerville|fraunces|recoleta/.test(n) && !/sans/.test(n)) return role === "heading" ? "Fraunces" : "Libre Baskerville";
  if (/montserrat|gotham|nexa|proxima|avenir|futura|brandon|gilroy|tt norms|sofia pro|museo sans/.test(n)) return "Montserrat";
  if (/roboto|helvetica now|sf pro/.test(n)) return "Roboto";
  if (/manrope|sohne|söhne|graphik|apercu|gt america|suisse|untitled sans|national/.test(n)) return "Manrope";
  if (/jakarta|lexend|onest|geist|mona/.test(n)) return "Plus Jakarta Sans";
  return "Inter";
}

/** One Google Fonts stylesheet URL for a set of families. */
export function googleFontsUrl(names: string[]) {
  const fams = [...new Set(names)]
    .map((n) => findFont(n))
    .filter((f): f is KitFont => !!f)
    .map((f) => `family=${encodeURIComponent(f.name).replace(/%20/g, "+")}:wght@${f.weights.join(";")}`);
  return fams.length ? `https://fonts.googleapis.com/css2?${fams.join("&")}&display=swap` : null;
}
