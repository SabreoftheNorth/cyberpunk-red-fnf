
import type {
  ButtonHTMLAttributes,
  ReactNode,
} from "react";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "friendly"
  | "danger"
  | "ghost";

export type ButtonSize =
  | "sm"
  | "md"
  | "lg";

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;

  size?: ButtonSize;

  icon?: ReactNode;

  fullWidth?: boolean;
}

const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    "border-fnf-primary bg-fnf-primary-dim " +
    "text-fnf-primary hover:bg-fnf-primary " +
    "hover:text-fnf-background",

  secondary:
    "border-fnf-border-strong bg-fnf-elevated " +
    "text-fnf-text hover:bg-fnf-hover",

  friendly:
    "border-fnf-friendly bg-fnf-friendly-dim " +
    "text-fnf-friendly hover:bg-fnf-friendly " +
    "hover:text-fnf-background",

  danger:
    "border-fnf-danger bg-fnf-hostile-dim " +
    "text-fnf-danger hover:bg-fnf-danger " +
    "hover:text-fnf-background",

  ghost:
    "border-transparent bg-transparent " +
    "text-fnf-muted hover:bg-fnf-elevated " +
    "hover:text-fnf-text",
};

const SIZES: Record<ButtonSize, string> = {
  sm: "min-h-7 px-2 text-xs",
  md: "min-h-9 px-3 text-sm",
  lg: "min-h-11 px-4 text-base",
};

export function Button({
  variant = "secondary",

  size = "md",

  icon,

  fullWidth = false,

  children,

  className = "",

  type = "button",

  ...props
}: ButtonProps) {
  const classes = [
    "inline-flex items-center justify-center gap-2",

    "rounded-tactical border",

    "font-tactical font-bold uppercase tracking-wider",

    "transition-colors duration-150",

    "disabled:pointer-events-none disabled:opacity-40",

    VARIANTS[variant],

    SIZES[size],

    fullWidth ? "w-full" : "",

    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <button
      type={type}
      className={classes}
      {...props}
    >
      {icon && (
        <span
          className="inline-flex shrink-0"
          aria-hidden="true"
        >
          {icon}
        </span>
      )}

      {children}
    </button>
  );
}
