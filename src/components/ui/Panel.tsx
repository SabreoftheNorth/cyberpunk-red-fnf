
import {
  useId,
  type ReactNode,
} from "react";

export type PanelAccent =
  | "default"
  | "primary"
  | "friendly"
  | "hostile";

export interface PanelProps {
  title: string;

  children: ReactNode;

  icon?: ReactNode;

  headerActions?: ReactNode;

  accent?: PanelAccent;

  className?: string;

  contentClassName?: string;
}

const ACCENTS: Record<PanelAccent, string> = {
  default: "text-fnf-muted",

  primary: "text-fnf-primary",

  friendly: "text-fnf-friendly",

  hostile: "text-fnf-hostile",
};

export function Panel({
  title,

  children,

  icon,

  headerActions,

  accent = "primary",

  className = "",

  contentClassName = "",
}: PanelProps) {
  const titleId = useId();

  return (
    <section
      aria-labelledby={titleId}
      className={[
        "flex min-h-0 min-w-0 flex-col",

        "overflow-hidden rounded-panel",

        "border border-fnf-border",

        "bg-fnf-surface",

        className,
      ].join(" ")}
    >
      <header
        className={[
          "flex min-h-9 shrink-0",

          "items-center justify-between gap-2",

          "border-b border-fnf-border",

          "bg-fnf-elevated/50 px-3",
        ].join(" ")}
      >
        <div
          className={[
            "flex min-w-0 items-center gap-2",

            ACCENTS[accent],
          ].join(" ")}
        >
          {icon && (
            <span
              className="shrink-0"
              aria-hidden="true"
            >
              {icon}
            </span>
          )}

          <h2
            id={titleId}
            className={[
              "truncate font-tactical",

              "text-sm font-bold",

              "uppercase tracking-widest",
            ].join(" ")}
          >
            {title}
          </h2>
        </div>

        {headerActions && (
          <div className="flex shrink-0 items-center gap-1">
            {headerActions}
          </div>
        )}
      </header>

      <div
        className={[
          "min-h-0 min-w-0 flex-1",

          "overflow-auto p-3",

          contentClassName,
        ].join(" ")}
      >
        {children}
      </div>
    </section>
  );
}
