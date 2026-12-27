
export type MeterTone =
  | "primary"
  | "friendly"
  | "success"
  | "warning"
  | "danger"
  | "neutral";

export interface MeterProps {
  label: string;

  value: number;

  maximum: number;

  tone?: MeterTone;

  showNumbers?: boolean;

  className?: string;
}

const TONES: Record<MeterTone, string> = {
  primary: "bg-fnf-primary",

  friendly: "bg-fnf-friendly",

  success: "bg-fnf-success",

  warning: "bg-fnf-warning",

  danger: "bg-fnf-danger",

  neutral: "bg-fnf-neutral",
};

export function Meter({
  label,

  value,

  maximum,

  tone = "primary",

  showNumbers = true,

  className = "",
}: MeterProps) {
  if (
    !Number.isFinite(value) ||
    !Number.isFinite(maximum) ||
    maximum < 0
  ) {
    throw new RangeError(
      "Invalid meter values.",
    );
  }

  const clampedValue = Math.min(
    maximum,
    Math.max(0, value),
  );

  const percentage =
    maximum > 0
      ? (clampedValue / maximum) * 100
      : 0;

  return (
    <div
      className={[
        "flex flex-col gap-1.5",

        className,
      ].join(" ")}
    >
      <div className="flex items-center justify-between gap-2">
        <span
          className={[
            "font-tactical text-xs font-semibold",

            "uppercase tracking-wider text-fnf-muted",
          ].join(" ")}
        >
          {label}
        </span>

        {showNumbers && (
          <span className="font-data text-xs text-fnf-text">
            {value} / {maximum}
          </span>
        )}
      </div>

      <div
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={maximum}
        aria-valuenow={clampedValue}
        aria-valuetext={`${value} of ${maximum}`}
        className={[
          "h-1.5 overflow-hidden",

          "rounded-tactical bg-fnf-inset",

          "border border-fnf-border",
        ].join(" ")}
      >
        <div
          className={[
            "h-full",

            "transition-[width] duration-150",

            TONES[tone],
          ].join(" ")}
          style={{
            width: `${percentage}%`,
          }}
        />
      </div>
    </div>
  );
}
