# Sick Lab

Light-only design-instrument lab (rebuild of "D Tools"). Spec: `SICK_LAB_HANDOFF.md`.

```bash
npm install
npm run dev   # http://localhost:3000
```

| Route | Screen |
|---|---|
| `/` | 01 · Dashboard |
| `/lightrails` | 02 · Lightrails Studio (SVG placeholder engine) |
| `/styleguide` | Tokens, lab patterns, components |

## Structure

- `src/app/globals.css` — tokens (§3), `radius 0` / no shadow reset, pattern utilities: `bg-grid`, `bg-grid-fine`, `bg-dots`, `bg-hatch`, `crosshair`, `ruler-x/y`, `mono-label`.
- `src/components/ui/` — `Icon`, `Button`, `primitives` (Tag, NavItem, Segmented/Tabs, Toggle, SliderRow, SectionHeader/Section, Input, Select, Ruler, Meta, Pip), `lab` (Logo, StatusBar, ToolCard, LetterTile, FlowNode).
- `src/components/art/` — `LightrailsArt` (4 modes: perspective fan, rays, tunnel, spiral) and tool previews.
- `src/components/studio/` — Lightrails studio, templates (9), undo/redo history.
- `src/lib/tools.ts` — tool registry.
