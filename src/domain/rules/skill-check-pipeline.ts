
import type {
  LuckState,
} from "../models";

import type {
  SkillBaseResult,
} from "./skill-base";

import type {
  CheckModifierResult,
} from "./check-modifiers";

import {
  executeLuckyDifficultyCheck,
  executeLuckyOpposedCheck,
  type LuckyCheckInput,
} from "./lucky-check";

import type {
  LuckExpenditureSuccess,
  LuckExpenditureFailure,
} from "./luck";

import type {
  DifficultyCheckResult,
  OpposedCheckResult,
} from "./check-resolution";

import {
  evaluateRuleEnforcement,
  authorizeRuleOverride,
} from "./rule-enforcement";

import type {
  RuleViolation,
  RuleEnforcementContext,
  RuleEnforcementDecision,
  RuleOverrideRequest,
  RuleOverrideFailure,
} from "./enforcement-types";

import {
  validateCheckDiceRecord,
  type CheckDiceProvider,
  type CheckDiceRecord,
} from "./check-dice";

// ==================================================
// PREPARED PARTICIPANT
// ==================================================

export interface PreparedSkillCheck {
  skillBase: SkillBaseResult;

  modifiers: CheckModifierResult;

  luck: LuckState;

  pointsToSpend: number;
}

// ==================================================
// ENFORCEMENT INPUT
// ==================================================

export interface SkillCheckAuthorization {
  context: RuleEnforcementContext;

  violations: readonly RuleViolation[];

  override?: RuleOverrideRequest;
}

// ==================================================
// EXECUTION INPUTS
// ==================================================

export interface DifficultySkillCheckInput {
  authorization: SkillCheckAuthorization;

  participant: PreparedSkillCheck;

  dv: number;

  dice: CheckDiceProvider;
}

export interface OpposedSkillCheckInput {
  authorization: SkillCheckAuthorization;

  attacker: PreparedSkillCheck;

  defender: PreparedSkillCheck;

  attackerDice: CheckDiceProvider;

  defenderDice: CheckDiceProvider;
}

// ==================================================
// FAILURE RESULTS
// ==================================================

export interface SkillCheckEnforcementFailure {
  executed: false;

  stage: "enforcement";

  decision: RuleEnforcementDecision;

  overrideFailure?: RuleOverrideFailure;
}

export interface SkillCheckLuckFailure {
  executed: false;

  stage: "luck";

  participant:
    | "actor"
    | "attacker"
    | "defender";

  failure: LuckExpenditureFailure;

  decision: RuleEnforcementDecision;
}

export type SkillCheckExecutionFailure =
  | SkillCheckEnforcementFailure
  | SkillCheckLuckFailure;

// ==================================================
// SUCCESS RESULTS
// ==================================================

export interface DifficultySkillCheckExecution {
  executed: true;

  kind: "difficulty";

  decision: RuleEnforcementDecision;

  dice: CheckDiceRecord;

  expenditure: LuckExpenditureSuccess;

  resolution: DifficultyCheckResult;
}

export interface OpposedSkillCheckExecution {
  executed: true;

  kind: "opposed";

  decision: RuleEnforcementDecision;

  attackerDice: CheckDiceRecord;

  defenderDice: CheckDiceRecord;

  attackerExpenditure:
    LuckExpenditureSuccess;

  defenderExpenditure:
    LuckExpenditureSuccess;

  resolution: OpposedCheckResult;
}

export type DifficultySkillCheckExecutionResult =
  | DifficultySkillCheckExecution
  | SkillCheckExecutionFailure;

export type OpposedSkillCheckExecutionResult =
  | OpposedSkillCheckExecution
  | SkillCheckExecutionFailure;

// ==================================================
// AUTHORIZATION
// ==================================================

type AuthorizationResult =
  | {
      authorized: true;

      decision: RuleEnforcementDecision;
    }
  | {
      authorized: false;

      failure: SkillCheckEnforcementFailure;
    };

function authorizeCheck(
  input: SkillCheckAuthorization,
): AuthorizationResult {
  const decision = evaluateRuleEnforcement(
    input.context,
    input.violations,
  );

  if (input.override !== undefined) {
    const approval = authorizeRuleOverride(
      input.context,
      input.violations,
      input.override,
    );

    if (!approval.success) {
      return {
        authorized: false,

        failure: {
          executed: false,

          stage: "enforcement",

          decision,

          overrideFailure: approval,
        },
      };
    }

    return {
      authorized: true,

      decision: approval.decision,
    };
  }

  if (!decision.allowed) {
    return {
      authorized: false,

      failure: {
        executed: false,

        stage: "enforcement",

        decision,
      },
    };
  }

  return {
    authorized: true,

    decision,
  };
}

// ==================================================
// PREPARED INPUT ADAPTER
// ==================================================

function createLuckyInput(
  participant: PreparedSkillCheck,
): LuckyCheckInput {
  return {
    base: participant.skillBase.finalBase,

    modifierTotal:
      participant.modifiers.total,

    luck: {
      ...participant.luck,
    },

    pointsToSpend:
      participant.pointsToSpend,
  };
}

// ==================================================
// DICE CAPTURE
// ==================================================

function createDiceCapture(
  provider: CheckDiceProvider,
) {
  let record: CheckDiceRecord | null = null;

  return {
    roll(): number {
      if (record !== null) {
        throw new Error(
          "Dice provider already invoked.",
        );
      }

      record = validateCheckDiceRecord(
        provider(),
      );

      return record.roll.total;
    },

    getRecord(): CheckDiceRecord {
      if (record === null) {
        throw new Error(
          "No dice record available.",
        );
      }

      return structuredClone(record);
    },
  };
}

// ==================================================
// FIXED DV PIPELINE
// ==================================================

export function executeDifficultySkillCheck(
  input: DifficultySkillCheckInput,
): DifficultySkillCheckExecutionResult {
  const authorization = authorizeCheck(
    input.authorization,
  );

  if (!authorization.authorized) {
    return authorization.failure;
  }

  const capture = createDiceCapture(
    input.dice,
  );

  const result =
    executeLuckyDifficultyCheck(
      createLuckyInput(input.participant),

      input.dv,

      capture.roll,
    );

  if (!result.success) {
    return {
      executed: false,

      stage: "luck",

      participant: "actor",

      failure: result,

      decision: authorization.decision,
    };
  }

  return {
    executed: true,

    kind: "difficulty",

    decision: authorization.decision,

    dice: capture.getRecord(),

    expenditure: result.expenditure,

    resolution: result.resolution,
  };
}

// ==================================================
// OPPOSED PIPELINE
// ==================================================

export function executeOpposedSkillCheck(
  input: OpposedSkillCheckInput,
): OpposedSkillCheckExecutionResult {
  const authorization = authorizeCheck(
    input.authorization,
  );

  if (!authorization.authorized) {
    return authorization.failure;
  }

  const attackerCapture =
    createDiceCapture(input.attackerDice);

  const defenderCapture =
    createDiceCapture(input.defenderDice);

  const result = executeLuckyOpposedCheck(
    createLuckyInput(input.attacker),

    createLuckyInput(input.defender),

    attackerCapture.roll,

    defenderCapture.roll,
  );

  if (!result.success) {
    return {
      executed: false,

      stage: "luck",

      participant: result.participant,

      failure: result.failure,

      decision: authorization.decision,
    };
  }

  return {
    executed: true,

    kind: "opposed",

    decision: authorization.decision,

    attackerDice:
      attackerCapture.getRecord(),

    defenderDice:
      defenderCapture.getRecord(),

    attackerExpenditure:
      result.attackerExpenditure,

    defenderExpenditure:
      result.defenderExpenditure,

    resolution: result.resolution,
  };
}
