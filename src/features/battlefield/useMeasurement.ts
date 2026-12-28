
import {
  useEffect,
  useMemo,
  useState,
} from "react";

import type {
  Encounter,
  GridPosition,
} from "../../domain/models";

import {
  createSpatialIndex,
} from "../../domain/geometry";

import type {
  SpatialCatalog,
} from "../../domain/geometry";

import type {
  ViewportTool,
} from "./BattlefieldToolbar";

import {
  calculateMeasurement,
  createEmptyMeasurement,
  getMeasurementDestination,
  isMeasurementTool,
  selectMeasurementCell,
} from "./measurement";

import type {
  MeasurementResult,
  MeasurementState,
} from "./measurement";

interface MeasurementSession {
  encounterId: string;
  tool: ViewportTool;
  state: MeasurementState;
}

export function useMeasurement(
  encounter: Encounter,
  catalog: SpatialCatalog,
  tool: ViewportTool,
  hoveredCell: GridPosition | null,
) {
  const enabled = isMeasurementTool(tool);

  const [session, setSession] =
    useState<MeasurementSession>(() => ({
      encounterId: encounter.id,
      tool,
      state: createEmptyMeasurement(),
    }));

  const state =
    session.encounterId === encounter.id &&
    session.tool === tool
      ? session.state
      : createEmptyMeasurement();

  const origin = enabled
    ? state.origin
    : null;

  const destination = enabled
    ? getMeasurementDestination(
        state,
        hoveredCell,
      )
    : null;

  const locked =
    enabled && state.destination !== null;

  function clear() {
    setSession({
      encounterId: encounter.id,
      tool,
      state: createEmptyMeasurement(),
    });
  }

  function selectCell(
    cell: GridPosition | null,
  ): boolean {
    if (!enabled) {
      return false;
    }

    if (cell !== null) {
      setSession({
        encounterId: encounter.id,
        tool,
        state: selectMeasurementCell(
          state,
          cell,
        ),
      });
    }

    return true;
  }

  useEffect(() => {
    if (!enabled) {
      return;
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") {
        return;
      }

      setSession({
        encounterId: encounter.id,
        tool,
        state: createEmptyMeasurement(),
      });
    }

    window.addEventListener(
      "keydown",
      handleKeyDown,
    );

    return () => {
      window.removeEventListener(
        "keydown",
        handleKeyDown,
      );
    };
  }, [enabled, encounter.id, tool]);

  const spatial = useMemo(() => {
    if (!enabled) {
      return {
        index: null,
        error: null,
      };
    }

    try {
      return {
        index: createSpatialIndex(
          encounter,
          catalog,
        ),
        error: null,
      };
    } catch (error) {
      return {
        index: null,
        error:
          error instanceof Error
            ? error.message
            : "Unable to build spatial index.",
      };
    }
  }, [enabled, encounter, catalog]);

  const evaluation = useMemo<{
    result: MeasurementResult | null;
    error: string | null;
  }>(() => {
    if (spatial.error !== null) {
      return {
        result: null,
        error: spatial.error,
      };
    }

    if (
      !isMeasurementTool(tool) ||
      !spatial.index ||
      !origin ||
      !destination
    ) {
      return {
        result: null,
        error: null,
      };
    }

    try {
      return {
        result: calculateMeasurement(
          tool,
          spatial.index,
          origin,
          destination,
        ),
        error: null,
      };
    } catch (error) {
      return {
        result: null,
        error:
          error instanceof Error
            ? error.message
            : "Unable to calculate measurement.",
      };
    }
  }, [
    tool,
    spatial,
    origin,
    destination,
  ]);

  return {
    enabled,
    origin,
    destination,
    locked,
    result: evaluation.result,
    error: evaluation.error,
    selectCell,
    clear,
  };
}
