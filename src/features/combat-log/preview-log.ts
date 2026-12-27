
import type {
  Encounter,
  CombatLogEntry,
  CombatLogState,
} from "../../domain/models";

export function createPreviewLog(
  encounter: Encounter,
): CombatLogState {
  const messages: Pick<
    CombatLogEntry,
    "category" | "severity" | "message" | "details"
  >[] = [
    {
      category: "system",
      severity: "success",
      message: "Tactical workspace initialized.",
    },
    {
      category: "system",
      severity: "success",
      message: "Development encounter loaded.",
      details: [
        encounter.name,
        `${encounter.combatants.length} combatants recorded.`,
      ],
    },
    {
      category: "initiative",
      severity: "info",
      message: "Development initiative state loaded.",
      details: [
        "Fixture values only; no initiative roll executed.",
      ],
    },
    {
      category: "system",
      severity: "success",
      message: "Battlefield viewport initialized for preview.",
    },
    {
      category: "system",
      severity: "success",
      message: "Combatant inspector available.",
    },
    {
      category: "warning",
      severity: "warning",
      message: "Combat execution is disabled.",
      details: [
        "Read-only development preview.",
        "No combat resources will be consumed.",
      ],
    },
  ];

  return {
    encounterId: encounter.id,

    entries: messages.map(
      (message, index): CombatLogEntry => ({
        id: `preview-log-${encounter.id}-${index + 1}`,

        encounterId: encounter.id,

        sequence: index + 1,

        roundNumber:
          encounter.combat.clock.roundNumber,

        turnId: null,

        targetIds: [],

        createdAt: encounter.metadata.createdAt,

        ...message,
      }),
    ),
  };
}
