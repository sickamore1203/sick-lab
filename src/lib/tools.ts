export type Category = "motion" | "grids" | "generative" | "typography" | "layout";

export const categories: { value: Category; label: string; swatch: string }[] = [
  { value: "motion", label: "Motion", swatch: "var(--blue)" },
  { value: "grids", label: "Grids", swatch: "var(--blue-soft)" },
  { value: "generative", label: "Generative", swatch: "var(--pink)" },
  { value: "typography", label: "Typography", swatch: "var(--navy)" },
  { value: "layout", label: "Layout", swatch: "var(--ink)" },
];

export type ToolId = "lightrails" | "linerails" | "ascii" | "logo-grid" | "inflate" | "ad-banner" | "toolkit";

export type Tool = {
  id: ToolId;
  no: number;
  name: string;
  code: string; // lab code
  href: string;
  /** route built yet? */
  live: boolean;
  tag: string;
  categories: Category[];
  description: string;
  exports: string[];
  beta?: boolean;
};

export const tools: Tool[] = [
  {
    id: "lightrails",
    no: 1,
    name: "Lightrails",
    code: "EXP—01",
    href: "/lightrails",
    live: true,
    tag: "Motion",
    categories: ["motion"],
    description: "Moving light patterns. Four motion modes, nine card layouts, exports to MP4, GIF and 6K stills.",
    exports: ["PNG", "MP4", "GIF"],
  },
  {
    id: "linerails",
    no: 2,
    name: "Linerails",
    code: "EXP—02",
    href: "/linerails",
    live: true,
    tag: "Grids",
    categories: ["grids", "motion"],
    description: "Line and node systems — chips, globes, cymatics, wormholes and dipoles.",
    exports: ["PNG", "MP4", "GIF"],
  },
  {
    id: "ascii",
    no: 3,
    name: "ASCII",
    code: "EXP—03",
    href: "/ascii",
    live: true,
    tag: "Generative",
    categories: ["generative"],
    description: "Character rain, checkmate and wave fields — or any image — built from tuneable type cells.",
    exports: ["PNG", "MP4", "GIF"],
  },
  {
    id: "logo-grid",
    no: 5,
    name: "Logo Grid Motion",
    code: "EXP—05",
    href: "/logo-grid",
    live: true,
    tag: "Grids",
    categories: ["grids", "motion"],
    description: "Animate construction guides, anchors and handles around your mark.",
    exports: ["SVG", "MP4", "GIF"],
  },
  {
    id: "inflate",
    no: 6,
    name: "Inflate",
    code: "EXP—06",
    href: "/inflate",
    live: true,
    tag: "Generative",
    categories: ["generative"],
    description: "Turn SVG, a letter or a sketch into a puffy 3D fabric object.",
    exports: ["PNG", "GLB", "MP4"],
    beta: true,
  },
  {
    id: "ad-banner",
    no: 7,
    name: "Ad Banner Creator",
    code: "EXP—07",
    href: "/ad-banner",
    live: true,
    tag: "Layout",
    categories: ["layout", "typography"],
    description: "One message, every ad size. Responsive layouts for 40+ platform formats, exported as a ZIP size kit.",
    exports: ["PNG", "JPG", "ZIP"],
    beta: true,
  },
  {
    id: "toolkit",
    no: 8,
    name: "Stealth Support Toolkit",
    code: "EXP—08",
    href: "/toolkit",
    live: true,
    tag: "Layout",
    categories: ["layout", "typography"],
    description: "Brand in, launch kit out: pitch deck, one-pager, coming-soon page and LinkedIn kit — written by AI, with every unknown fact left as a gap to fill.",
    exports: ["PDF", "PPTX", "HTML"],
    beta: true,
  },
];

/** Seed usage (recent order + open count) — replaced by local data once the user opens tools. */
export const seedUsage: Record<ToolId, { opens: number; last: number }> = {
  lightrails: { opens: 412, last: 6 },
  linerails: { opens: 188, last: 4 },
  ascii: { opens: 96, last: 2 },
  "logo-grid": { opens: 154, last: 3 },
  inflate: { opens: 307, last: 1 },
  "ad-banner": { opens: 64, last: 7 },
  toolkit: { opens: 12, last: 8 },
};
