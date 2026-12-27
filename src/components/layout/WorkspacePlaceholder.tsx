
import type { ReactNode } from "react";

export interface WorkspacePlaceholderProps {
  title: string;

  description: string;

  icon?: ReactNode;

  className?: string;
}

export function WorkspacePlaceholder({
  title,
  description,
  icon,
  className = "",
}: WorkspacePlaceholderProps) {
  return (
    <div
      className={[
        "flex h-full min-h-0 min-w-0",

        "flex-col items-center justify-center",

        "gap-2 px-4 py-3 text-center",

        className,
      ].join(" ")}
    >
      {icon && (
        <div
          aria-hidden="true"
          className="text-fnf-subtle"
        >
          {icon}
        </div>
      )}

      <h3
        className={[
          "font-tactical text-base font-bold",

          "uppercase tracking-wider",

          "text-fnf-muted",
        ].join(" ")}
      >
        {title}
      </h3>

      <p className="max-w-64 text-xs leading-relaxed text-fnf-muted">
        {description}
      </p>
    </div>
  );
}
