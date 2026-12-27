
export type ValidationSeverity =
  | "error"
  | "warning";

export interface ValidationIssue {
  code: string;

  severity: ValidationSeverity;

  path: string;

  message: string;
}

export interface ValidationResult {
  valid: boolean;

  issues: ValidationIssue[];

  errorCount: number;

  warningCount: number;
}

export interface ValidationOptions {
  includeWarnings?: boolean;
}
