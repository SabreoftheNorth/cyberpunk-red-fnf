
import type { ReactNode } from "react";

import { ChevronDown } from "lucide-react";

export interface InspectorSectionProps {
  title: string;
  icon?: ReactNode;
  count?: number;
  defaultOpen?: boolean;
  children: ReactNode;
}

export function InspectorSection({
  title,
  icon,
  count,
  defaultOpen = false,
  children,
}: InspectorSectionProps) {
  return (
    <details
      open={defaultOpen || undefined}
      className="group rounded-tactical border border-fnf-border bg-fnf-inset"
    >
      <summary
        className={[
          "flex cursor-pointer list-none",

          "items-center gap-2 px-2 py-2",

          "select-none",

          "font-tactical text-sm font-bold",

          "uppercase tracking-wider",

          "text-fnf-primary",

          "hover:bg-fnf-hover",

          "[&::-webkit-details-marker]:hidden",
        ].join(" ")}
      >
        {icon}

        <span className="flex-1">
          {title}
        </span>

        {count !== undefined && (
          <span className="font-data text-[10px] text-fnf-muted">
            {count}
          </span>
        )}

        <ChevronDown
          size={14}
          className="transition-transform group-open:rotate-180"
          aria-hidden="true"
        />
      </summary>

      <div className="flex flex-col gap-2 border-t border-fnf-border p-2">
        {children}
      </div>
    </details>
  );
}
