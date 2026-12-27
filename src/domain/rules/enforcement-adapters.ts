
import type {
  EncounterSettings,
  ContentSource,
} from "../models";

import type {
  ValidationResult,
} from "../validation";

import type {
  RuleViolation,
} from "./enforcement-types";

// ==================================================
// STRUCTURAL VALIDATION ADAPTER
// ==================================================

export function createIntegrityViolations(
  result: ValidationResult,
): RuleViolation[] {
  return result.issues.map(
    (issue, index): RuleViolation => ({
      id:
        `validation:${index}:${issue.code}`,

      code: issue.code,

      category:
        issue.severity === "error"
          ? "integrity"
          : "advisory",

      message: issue.message,

      path: issue.path,

      overrideable: false,
    }),
  );
}

// ==================================================
// CONTENT CONFIGURATION
// ==================================================

export function evaluateContentPermission(
  settings: Pick<
    EncounterSettings,
    "allowHomebrew"
  >,

  source: ContentSource,

  contentId: string,
): RuleViolation[] {
  if (!contentId.trim()) {
    throw new Error(
      "Content ID cannot be empty.",
    );
  }

  if (
    source.origin !== "official" &&
    source.origin !== "homebrew" &&
    source.origin !== "custom"
  ) {
    throw new Error(
      "Unknown content origin.",
    );
  }

  if (
    source.origin !== "homebrew" ||
    settings.allowHomebrew
  ) {
    return [];
  }

  return [
    {
      id:
        `content:homebrew-disabled:${contentId}`,

      code: "HOMEBREW_DISABLED",

      category: "configuration",

      message:
        "This content requires homebrew to be enabled.",

      overrideable: false,
    },
  ];
}
