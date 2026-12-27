
export type WoundState =
  | "unwounded"
  | "lightly-wounded"
  | "seriously-wounded"
  | "mortally-wounded"
  | "dead";

export type LifeState =
  | "alive"
  | "dead";

export type ConsciousnessState =
  | "conscious"
  | "unconscious";

export type MaximumHPMode =
  | "derived"
  | "manual";

// Hit Point state

export interface HitPointState {
  maximum: number;
  current: number;

  maximumMode: MaximumHPMode;
}

// Death Save state

export interface DeathSaveState {
  basePenalty: number;
  accumulatedPenalty: number;

  successfulSaves: number;
  failedSaves: number;

  lastRoll: number | null;
  lastResult: "success" | "failure" | null;
}

// Stabilization and healing

export interface StabilizationState {
  stabilized: boolean;
  stabilizedAt?: string;

  unconsciousUntilElapsedSeconds?: number;
}

// Complete health state

export interface HealthState {
  hitPoints: HitPointState;

  lifeState: LifeState;
  consciousness: ConsciousnessState;

  deathSave: DeathSaveState;
  stabilization: StabilizationState;
}
