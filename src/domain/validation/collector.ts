
import type {
  ValidationIssue,
  ValidationResult,
  ValidationOptions,
} from "./types";

export class ValidationCollector {
  private readonly issues: ValidationIssue[] = [];

  private readonly includeWarnings: boolean;

  constructor(options: ValidationOptions = {}) {
    this.includeWarnings =
      options.includeWarnings ?? true;
  }

  error(
    code: string,
    path: string,
    message: string,
  ): void {
    this.issues.push({
      code,
      severity: "error",
      path,
      message,
    });
  }

  warning(
    code: string,
    path: string,
    message: string,
  ): void {
    if (!this.includeWarnings) {
      return;
    }

    this.issues.push({
      code,
      severity: "warning",
      path,
      message,
    });
  }

  merge(result: ValidationResult): void {
    for (const issue of result.issues) {
      if (
        issue.severity === "warning" &&
        !this.includeWarnings
      ) {
        continue;
      }

      this.issues.push({ ...issue });
    }
  }

  result(): ValidationResult {
    const issues = this.issues.map(
      (issue) => ({ ...issue }),
    );

    const errorCount = issues.filter(
      (issue) => issue.severity === "error",
    ).length;

    const warningCount = issues.filter(
      (issue) => issue.severity === "warning",
    ).length;

    return {
      valid: errorCount === 0,

      issues,

      errorCount,

      warningCount,
    };
  }
}
