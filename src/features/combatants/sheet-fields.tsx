import type { CombatantInstance } from "../../domain/models";
import type { resolveSheet } from "../../domain/rules";

export interface SheetProps {
  actor: CombatantInstance;
  change: (update: (draft: CombatantInstance) => void) => void;
  sheet: ReturnType<typeof resolveSheet> | null;
}

export function NumberField({label, value, onChange, min, max, disabled}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  disabled?: boolean;
}) {
  return (
    <label>
      {label}
      <input type="number" step={1} required disabled={disabled}
        min={min} max={max} value={Number.isFinite(value) ? value : ""}
        onFocus={(event) => event.target.select()}
        onChange={(event) => onChange(event.target.valueAsNumber)} />
    </label>
  );
}
