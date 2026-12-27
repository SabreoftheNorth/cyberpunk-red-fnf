
import type {
  RuleMode,
  RuleReference,
} from "../models";

// ==================================================
// RULE VIOLATIONS
// ==================================================

export type RuleViolationCategory =
  | "advisory"
  | "gameplay"
  | "integrity"
  | "configuration";

export interface RuleViolation {
  id: string;

  code: string;

  category: RuleViolationCategory;

  message: string;

  overrideable: boolean;

  path?: string;

  ruleReference?: RuleReference;
}

// ==================================================
// ENFORCEMENT CONTEXT
// ==================================================

export interface RuleEnforcementContext {
  mode: RuleMode;

  actionId: string;

  stateRevision: number;
}

// ==================================================
// MANUAL OVERRIDE
// ==================================================

export interface RuleOverrideRequest {
  actionId: string;

  stateRevision: number;

  violationIds: readonly string[];

  reason: string;
}

export interface RuleOverrideRecord {
  actionId: string;

  stateRevision: number;

  mode: RuleMode;

  authorization:
    | "explicit-override"
    | "sandbox-policy";

  reason: string;

  violations: RuleViolation[];
}

// ==================================================
// ENFORCEMENT DECISIONS
// ==================================================

export type RuleEnforcementStatus =
  | "allowed"
  | "blocked"
  | "requires-override";

export interface RuleEnforcementDecision {
  status: RuleEnforcementStatus;

  allowed: boolean;

  mode: RuleMode;

  actionId: string;

  stateRevision: number;

  violations: RuleViolation[];

  warnings: RuleViolation[];

  blockingViolations: RuleViolation[];

  overrideCandidates: RuleViolation[];

  overrideRecord: RuleOverrideRecord | null;
}

// ==================================================
// OVERRIDE AUTHORIZATION RESULTS
// ==================================================

export type RuleOverrideFailureReason =
  | "strict-mode"
  | "action-mismatch"
  | "stale-revision"
  | "hard-block"
  | "override-not-required"
  | "missing-reason"
  | "invalid-violation-selection";

export interface RuleOverrideSuccess {
  success: true;

  decision: RuleEnforcementDecision;
}

export interface RuleOverrideFailure {
  success: false;

  reason: RuleOverrideFailureReason;

  message: string;
}

export type RuleOverrideResult =
  | RuleOverrideSuccess
  | RuleOverrideFailure;
