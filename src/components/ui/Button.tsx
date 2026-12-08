import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Icon, type IconName } from "./Icon";

export type ButtonStyle = "primary" | "secondary" | "ghost";
type Size = "sm" | "md";

const base =
  "inline-flex shrink-0 select-none items-center justify-center gap-1.5 whitespace-nowrap border text-[13px] font-medium leading-none transition-colors disabled:opacity-40";

const styles: Record<ButtonStyle, string> = {
  primary: "border-ink bg-ink text-on-ink hover:bg-[#26262a] hover:border-[#26262a]",
  secondary: "border-line bg-surface text-ink hover:border-ink",
  ghost: "border-transparent bg-transparent text-ink hover:bg-subtle",
};

const sizes: Record<Size, string> = {
  sm: "h-7 px-2.5",
  md: "h-8 px-3",
};

const iconOnly: Record<Size, string> = {
  sm: "h-7 w-7",
  md: "h-8 w-8",
};

export type ButtonProps = {
  variant?: ButtonStyle;
  size?: Size;
  icon?: IconName;
  /** show/hide the leading icon (Figma: showIcon) */
  showIcon?: boolean;
  iconRight?: IconName;
  /** small mono label at the end, e.g. "CTRL K" or a count */
  kbd?: string;
  active?: boolean;
  label?: ReactNode;
  children?: ReactNode;
  href?: string;
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children">;

export function buttonClass({
  variant = "secondary",
  size = "md",
  square,
  active,
}: {
  variant?: ButtonStyle;
  size?: Size;
  square?: boolean;
  active?: boolean;
}) {
  return cn(
    base,
    styles[variant],
    square ? iconOnly[size] : sizes[size],
    active && variant !== "primary" && "border-ink bg-subtle",
  );
}

export function Button({
  variant = "secondary",
  size = "md",
  icon,
  showIcon = true,
  iconRight,
  kbd,
  label,
  children,
  active,
  className,
  href,
  type = "button",
  ...rest
}: ButtonProps) {
  const content = label ?? children;
  const square = !content && !!icon;
  const cls = cn(buttonClass({ variant, size, square, active }), className);
  const inner = (
    <>
      {icon && showIcon && <Icon name={icon} size={size === "sm" ? 14 : 16} />}
      {content}
      {kbd && (
        <span
          className={cn(
            "mono-label ml-1",
            variant === "primary" ? "text-on-ink/60" : "text-muted",
          )}
        >
          {kbd}
        </span>
      )}
      {iconRight && <Icon name={iconRight} size={14} />}
    </>
  );
  if (href) {
    return (
      <Link href={href} className={cls} aria-label={rest["aria-label"]}>
        {inner}
      </Link>
    );
  }
  return (
    <button type={type} className={cls} aria-pressed={active} {...rest}>
      {inner}
    </button>
  );
}
