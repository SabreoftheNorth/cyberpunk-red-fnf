
import type {
  EntityId,
  FactionId,
  GridPosition,
} from "./common";

export type DeploymentZoneId = EntityId;
export type SpawnPointId = EntityId;

export type DeploymentZoneType =
  | "starting-position"
  | "reinforcement"
  | "reserve"
  | "objective"
  | "extraction"
  | "custom";

export interface DeploymentZone {
  id: DeploymentZoneId;

  name: string;

  type: DeploymentZoneType;

  cells: GridPosition[];

  allowedFactionIds: FactionId[];

  maximumCombatants?: number;

  color: string;

  visible: boolean;

  notes?: string;
}

export interface SpawnPoint {
  id: SpawnPointId;

  name: string;

  position: GridPosition;

  allowedFactionIds: FactionId[];

  deploymentZoneId?: DeploymentZoneId;

  enabled: boolean;

  notes?: string;
}

export interface DeploymentLayer {
  zones: DeploymentZone[];

  spawnPoints: SpawnPoint[];
}
