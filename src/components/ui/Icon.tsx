import {
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  Crosshair,
  Download,
  Ellipsis,
  Eye,
  EyeOff,
  Folder,
  Hash,
  Heart,
  Layers,
  LayoutGrid,
  List,
  Lock,
  Map as MapIcon,
  Pause,
  PenTool,
  Play,
  Plus,
  Redo2,
  RotateCcw,
  Save,
  Search,
  Share2,
  Sparkles,
  Star,
  Type,
  Undo2,
  Upload,
  User,
  X,
  Zap,
  type LucideProps,
} from "lucide-react";
import type { ComponentType, SVGProps } from "react";

function Google(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" {...props}>
      <path d="M20.5 12.2c0 4.7-3.4 8.3-8.4 8.3a8.5 8.5 0 1 1 5.7-14.8" />
      <path d="M20.5 12h-8.2" />
    </svg>
  );
}

const icons = {
  search: Search,
  star: Star,
  user: User,
  download: Download,
  heart: Heart,
  "arrow-up-right": ArrowUpRight,
  grid: LayoutGrid,
  list: List,
  folder: Folder,
  "chevron-down": ChevronDown,
  "chevron-right": ChevronRight,
  undo: Undo2,
  redo: Redo2,
  reset: RotateCcw,
  upload: Upload,
  x: X,
  zap: Zap,
  play: Play,
  pause: Pause,
  book: BookOpen,
  hash: Hash,
  lock: Lock,
  check: Check,
  more: Ellipsis,
  pen: PenTool,
  sparkles: Sparkles,
  type: Type,
  share: Share2,
  google: Google,
  plus: Plus,
  layers: Layers,
  map: MapIcon,
  save: Save,
  eye: Eye,
  "eye-off": EyeOff,
  crosshair: Crosshair,
} satisfies Record<string, ComponentType<LucideProps> | ComponentType<SVGProps<SVGSVGElement>>>;

export type IconName = keyof typeof icons;
export const iconNames = Object.keys(icons) as IconName[];

type IconProps = {
  name: IconName;
  size?: number;
  strokeWidth?: number;
  className?: string;
  filled?: boolean;
};

/** Lucide-style 16px icon, stroke 2, square caps / miter joins (no rounding). */
export function Icon({ name, size = 16, strokeWidth = 2, className, filled }: IconProps) {
  const Cmp = icons[name] as ComponentType<SVGProps<SVGSVGElement>>;
  return (
    <Cmp
      width={size}
      height={size}
      strokeWidth={strokeWidth}
      strokeLinecap="square"
      strokeLinejoin="miter"
      fill={filled ? "currentColor" : "none"}
      aria-hidden
      className={className}
    />
  );
}
