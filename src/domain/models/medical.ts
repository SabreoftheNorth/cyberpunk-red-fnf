import type { HealthState } from "./health";
import type { WeaponState } from "./weapons";

export type MedicalStep =
  | { kind: "injury-roll"; mode: "automatic" | "manual"; dice: number[] }
  | { kind: "apply-injury"; side?: "left" | "right" }
  | { kind: "mortality" }
  | { kind: "death-save"; mode: "automatic" | "manual"; face: number }
  | { kind: "stabilize"; checkId: string; success: boolean; dv: number }
  | { kind: "wake" }
  | { kind: "overexertion"; squares: number };

export interface MedicalRecord {
  before: HealthState;
  step: MedicalStep;
  after: HealthState;
  message: string;
  grip?: WeaponState;
  declarationId?: string;
}
