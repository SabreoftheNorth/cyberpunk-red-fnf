
import type { ContentSource } from "./common";

export const CORE_ROLES = [
  "rockerboy",
  "solo",
  "netrunner",
  "tech",
  "medtech",
  "media",
  "exec",
  "lawman",
  "fixer",
  "nomad",
] as const;

export type CoreRole = (typeof CORE_ROLES)[number];

export type RoleId = string;

export interface RoleDefinition {
  id: RoleId;
  name: string;
  abilityName: string;
  source: ContentSource;
}

export interface RoleRank {
  roleId: RoleId;
  rank: number;
}

export interface RoleAbilityResource {
  id: string;
  roleId: RoleId;
  name: string;
  current: number;
  maximum?: number;
}

export interface RoleAbilityAllocation {
  id: string;
  roleId: RoleId;
  abilityId: string;
  points: number;
}

export interface RoleState {
  roles: RoleRank[];
  resources: RoleAbilityResource[];
  allocations: RoleAbilityAllocation[];
}
