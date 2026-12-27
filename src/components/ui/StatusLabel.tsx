
import type {
  ReactNode,
} from "react";

export type StatusTone =
  | "neutral"
  | "primary"
  | "friendly"
  | "hostile"
  | "success"
  | "warning"
  | "danger";

export interface StatusLabelProps {
  children: ReactNode;

  tone?: StatusTone;

  indicator?: boolean;

  className?: string;
}

const TONES: Record<StatusTone, string> = {
  neutral:
    "border-fnf-border text-fnf-muted " +
    "bg-fnf-elevated",

  primary:
    "border-fnf-primary/40 text-fnf-primary " +
    "bg-fnf-primary-dim",

  friendly:
    "border-fnf-friendly/40 text-fnf-friendly " +
    "bg-fnf-friendly-dim",

  hostile:
    "border-fnf-hostile/40 text-fnf-hostile " +
    "bg-fnf-hostile-dim",

  success:
    "border-fnf-success/40 text-fnf-success " +
    "bg-fnf-success-dim",

  warning:
    "border-fnf-warning/40 text-fnf-warning " +
    "bg-fnf-primary-dim",

  danger:
    "border-fnf-danger/40 text-fnf-danger " +
    "bg-fnf-hostile-dim",
};

export function StatusLabel({
  children,

  tone = "neutral",

  indicator = false,

  className = "",
}: StatusLabelProps) {
  return (
    <span
      className={[
        "inline-flex items-center gap-1.5",

        "rounded-tactical border px-2 py-0.5",

        "font-tactical text-xs font-bold",

        "uppercase tracking-wider",

        TONES[tone],

        className,
      ].join(" ")}
    >
      {indicator && (
        <span
          aria-hidden="true"
          className="size-1.5 rounded-full bg-current"
        />
      )}

      {children}
    </span>
  );
}
