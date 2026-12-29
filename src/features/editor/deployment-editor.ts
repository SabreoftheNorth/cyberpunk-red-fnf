
import type {
  Encounter,
  GridPosition,
  CombatantInstance,
  CombatantTemplate,
} from "../../domain/models";

import {
  createCombatantInstance,
} from "../../domain/factories";
import { evaluateContentPermission } from "../../domain/rules/enforcement-adapters";

import { samePosition, validateDeploymentPosition, type DeploymentCatalog } from "../../domain/validation/deployment";
export { validateDeploymentPosition, type DeploymentCatalog, type DeploymentValidation } from "../../domain/validation/deployment";

function requirePreparation(
  encounter: Encounter,
): void {
  if (encounter.status !== "preparation") {
    throw new Error(
      "Deployment editing requires a preparation encounter.",
    );
  }
}

function replaceCombatant(
  encounter: Encounter,
  combatant: CombatantInstance,
): Encounter {
  return {
    ...encounter,

    combatants: encounter.combatants.map(
      (item) =>
        item.id === combatant.id
          ? combatant
          : item,
    ),
  };
}

export function addReserveCombatant(
  encounter: Encounter,
  template: CombatantTemplate,
  factionId: string | null = null,
): Encounter {
  requirePreparation(encounter);
  const [blocked] = evaluateContentPermission(encounter.settings, template.source, template.id);
  if (blocked) throw new Error(blocked.message);

  if (
    factionId !== null &&
    !encounter.factions.factions.some(
      (faction) => faction.id === factionId,
    )
  ) {
    throw new Error("Unknown faction.");
  }

  const combatant = createCombatantInstance(
    template,
    {
      encounterId: encounter.id,
      factionId,
      position: null,
      controlMode: "manual",
    },
  );

  return {
    ...encounter,

    combatants: [
      ...encounter.combatants,
      combatant,
    ],
  };
}

export function deployCombatantAtCell(
  encounter: Encounter,
  combatantId: string,
  position: GridPosition,
  catalog: DeploymentCatalog,
): Encounter {
  requirePreparation(encounter);

  const combatant = encounter.combatants.find(
    (item) => item.id === combatantId,
  );

  if (!combatant) {
    throw new Error("Unknown combatant.");
  }

  if (combatant.participation === "removed") {
    throw new Error(
      "Removed combatants cannot be deployed.",
    );
  }

  const validation =
    validateDeploymentPosition(
      encounter,
      position,
      catalog,
      combatantId,
    );

  if (!validation.valid) {
    throw new Error(validation.reason);
  }

  if (
    combatant.participation === "deployed" &&
    combatant.position !== null &&
    samePosition(combatant.position, position)
  ) {
    return encounter;
  }

  return replaceCombatant(
    encounter,
    {
      ...combatant,
      position: { ...position },
      participation: "deployed",
    },
  );
}

export function returnCombatantToReserve(
  encounter: Encounter,
  combatantId: string,
): Encounter {
  requirePreparation(encounter);

  const combatant = encounter.combatants.find(
    (item) => item.id === combatantId,
  );

  if (!combatant) {
    throw new Error("Unknown combatant.");
  }

  if (combatant.participation === "removed") {
    throw new Error(
      "Removed combatants cannot enter reserve.",
    );
  }

  if (combatant.participation === "reserve") {
    return encounter;
  }

  return replaceCombatant(
    encounter,
    {
      ...combatant,
      position: null,
      participation: "reserve",
    },
  );
}
