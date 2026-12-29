
import type {
  BaseEntity,
  ContentSource,
  EntityId,
  CombatantId,
} from "./common";

import type { HitLocation } from "./armor";
import type { SkillId } from "./skills";

export type InjuryDefinitionId = EntityId;
export type InjuryInstanceId = EntityId;

export type InjuryTreatmentState =
  | "untreated"
  | "quick-fixed"
  | "treated";

export type InjurySide =
  | "left"
  | "right"
  | "unspecified";

export interface TreatmentOption {
  skillId: SkillId;
  dv: number;

  durationSeconds?: number;

  notes?: string;
}

export interface InjuryTreatmentDefinition {
  quickFixOptions: TreatmentOption[];
  treatmentOptions: TreatmentOption[];

  quickFixIsPermanent: boolean;
}

// Critical injury catalog

export interface CriticalInjuryDefinition
  extends BaseEntity {
  source: ContentSource;

  location: HitLocation;
  tableRoll: number;

  bonusDamage: number;
  baseDeathSavePenalty: number;

  effectDescription: string;

  ruleHandlerId?: string;

  treatment: InjuryTreatmentDefinition;
}

// Individual injury state

export interface CriticalInjuryInstance {
  id: InjuryInstanceId;
  definitionId: InjuryDefinitionId;

  location: HitLocation;
  side?: InjurySide;

  treatmentState: InjuryTreatmentState;

  inflictedByCombatantId?: CombatantId;

  interruptedActorId?: CombatantId;
  inflictedAtRound?: number;
  inflictedAtElapsedSeconds?: number;

  quickFixExpiresAtElapsedSeconds?: number;

  notes?: string;
}
