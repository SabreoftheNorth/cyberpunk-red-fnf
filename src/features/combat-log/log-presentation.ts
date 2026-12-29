
import type {
  CombatLogCategory,
  CombatLogSeverity,
  CombatLogEntry,
  CombatLogFilter,
} from "../../domain/models";

export const LOG_CATEGORIES = [
  "system",
  "initiative",
  "turn",
  "movement",
  "action",
  "dice",
  "attack",
  "damage",
  "armor",
  "health",
  "equipment",
  "injury",
  "status",
  "environment",
  "grappling",
  "warning",
  "narrative",
] as const satisfies readonly CombatLogCategory[];

export const LOG_SEVERITIES = [
  "info",
  "success",
  "warning",
  "danger",
] as const satisfies readonly CombatLogSeverity[];

export const LOG_SEVERITY_CLASSES:
  Record<CombatLogSeverity, string> = {
    info: "text-fnf-text",
    success: "text-fnf-success",
    warning: "text-fnf-warning",
    danger: "text-fnf-danger",
  };

export function createEmptyLogFilter():
  CombatLogFilter {
  return {
    categories: [],
    severities: [],
    combatantIds: [],
  };
}

export function filterCombatLog(
  entries: readonly CombatLogEntry[],
  filter: CombatLogFilter,
): CombatLogEntry[] {
  const query =
    filter.searchQuery?.trim().toLowerCase() ??
    "";

  return entries
    .filter((entry) => {
      if (
        filter.categories.length > 0 &&
        !filter.categories.includes(entry.category)
      ) {
        return false;
      }

      if (
        filter.severities.length > 0 &&
        !filter.severities.includes(entry.severity)
      ) {
        return false;
      }

      if (
        filter.roundNumber !== undefined &&
        entry.roundNumber !== filter.roundNumber
      ) {
        return false;
      }

      if (filter.combatantIds.length > 0) {
        const involved =
          filter.combatantIds.some(
            (id) =>
              id === entry.actorId ||
              entry.targetIds.includes(id),
          );

        if (!involved) {
          return false;
        }
      }

      if (query) {
        const searchable = [
          entry.category,
          entry.severity,
          entry.message,
          entry.transactionId, entry.eventId, entry.turnId, entry.eventType,
          ...(entry.audit ?? []),
          ...(entry.details ?? []),
        ]
          .join(" ")
          .toLowerCase();

        if (!searchable.includes(query)) {
          return false;
        }
      }

      return true;
    })
    .sort(
      (first, second) =>
        first.sequence - second.sequence,
    );
}
