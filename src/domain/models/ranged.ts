import type { WeaponState } from "./weapons";

export interface ShotCheck {
  actorId: string;
  skill: string;
  base: number;
  modifiers: { source: string; value: number }[];
  luckBefore: number;
  luckSpent: number;
  mode: "manual" | "automatic";
  initialRoll: number;
  additionalRoll: number | null;
  total: number;
}

export interface RangedShot {
  declarationId: string;
  targetId: string;
  weaponId: string;
  name: string;
  initial?: WeaponState;
  attack: ShotCheck;
  evasion: ShotCheck | null;
  dv: number;
  hit: boolean;
  loadedBefore: number;
  malfunction: boolean;
  rof: 1 | 2;
  number: number;
  damageDice: number;
  melee?: true;
  sectionId?: string;
}

export interface BodyDamage {
  declarationId: string;
  targetId: string;
  mode: "manual" | "automatic";
  dice: number[];
  total: number;
  sp: number;
  layers: { id: string; before: number; after: number }[];
  hpBefore: number;
  hpAfter: number;
  priorStabilization?: import("./health").StabilizationState;
  critical: boolean;
  mortal: boolean;
}

export type RangedPending =
  | { type: "damage"; declarationId: string; targetId: string; count: number; melee?: true; sectionId?: string }
  | { type: "consequences"; declarationId: string; targetId: string; critical: boolean; mortal: boolean; extra?: true; rolled?: number };

export interface SectionDamage {
  declarationId: string;
  targetId: string;
  sectionId: string;
  mode: BodyDamage["mode"];
  dice: number[];
  total: number;
  hpBefore: number;
  hpAfter: number;
  excess: number;
}
