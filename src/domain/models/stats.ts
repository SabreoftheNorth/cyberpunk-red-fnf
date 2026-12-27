
export const STAT_KEYS = [
  "INT",
  "REF",
  "DEX",
  "TECH",
  "COOL",
  "WILL",
  "LUCK",
  "MOVE",
  "BODY",
  "EMP",
] as const;

export type StatKey = (typeof STAT_KEYS)[number];

export type StatBlock = Record<StatKey, number>;

export const STAT_LABELS: Record<StatKey, string> = {
  INT: "Intelligence",
  REF: "Reflexes",
  DEX: "Dexterity",
  TECH: "Technique",
  COOL: "Cool",
  WILL: "Willpower",
  LUCK: "Luck",
  MOVE: "Movement",
  BODY: "Body",
  EMP: "Empathy",
};

export interface StatModifier {
  id: string;
  stat: StatKey;
  value: number;
  source: string;
  description?: string;
}

export interface StatState {
  base: StatBlock;
  modifiers: StatModifier[];
}

export interface LuckState {
  available: boolean;
  maximum: number;
  remaining: number;
}

export interface HumanityState {
  maximum: number;
  current: number;
}
