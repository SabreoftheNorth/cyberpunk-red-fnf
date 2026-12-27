
import type {
  CombatantInstance,
  FactionId,
} from "../../domain/models";

export type FactionTone =
  | "friendly"
  | "hostile"
  | "neutral";

export interface FactionPresentation {
  name: string;
  tone: FactionTone;
}

export type FactionPresentationMap =
  Readonly<Record<FactionId, FactionPresentation>>;

export const FACTION_TEXT_CLASSES:
  Record<FactionTone, string> = {
    friendly: "text-fnf-friendly",
    hostile: "text-fnf-hostile",
    neutral: "text-fnf-neutral",
  };

export const FACTION_BACKGROUND_CLASSES:
  Record<FactionTone, string> = {
    friendly: "bg-fnf-friendly-dim",
    hostile: "bg-fnf-hostile-dim",
    neutral: "bg-fnf-elevated",
  };

export function resolveFactionPresentation(
  factionId: FactionId | null,
  factions: FactionPresentationMap,
): FactionPresentation {
  if (factionId === null) {
    return {
      name: "Unaffiliated",
      tone: "neutral",
    };
  }

  if (Object.hasOwn(factions, factionId)) {
    return factions[factionId]!;
  }

  return {
    name: "Unknown faction",
    tone: "neutral",
  };
}

export function getCombatantInitials(
  name: string,
): string {
  const words = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (words.length === 0) {
    return "?";
  }

  if (words.length === 1) {
    return Array.from(words[0]!)
      .slice(0, 2)
      .join("")
      .toUpperCase();
  }

  return (
    Array.from(words[0]!)[0]! +
    Array.from(words[words.length - 1]!)[0]!
  ).toUpperCase();
}

export function formatStateLabel(
  value: string,
): string {
  return value
    .split("-")
    .filter(Boolean)
    .map(
      (word) =>
        word.charAt(0).toUpperCase() +
        word.slice(1),
    )
    .join(" ");
}

export function getCombatantHealthTone(
  combatant: CombatantInstance,
): "success" | "warning" | "danger" {
  const { health } = combatant;
  const { current, maximum } = health.hitPoints;

  if (
    health.lifeState === "dead" ||
    current <= 0
  ) {
    return "danger";
  }

  if (current < maximum) {
    return "warning";
  }

  return "success";
}
