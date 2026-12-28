
import { useStore } from "zustand";
import { createStore } from "zustand/vanilla";

import type {
  CombatantId,
  CombatLogCategory,
  CombatLogSeverity,
} from "../domain/models";

import {
  DEFAULT_CAMERA,
  clampZoom,
  panCamera as calculatePanCamera,
  zoomCameraAt,
} from "../features/battlefield/camera";

import type {
  CameraState,
  Point,
} from "../features/battlefield/camera";

import type {
  ViewportTool,
} from "../features/battlefield/BattlefieldToolbar";

// ========================================
// STATE
// ========================================

export interface SelectionUIState {
  selectedCombatantId: CombatantId | null;
}

export interface BattlefieldUIState {
  camera: CameraState;
  viewportTool: ViewportTool;
  showGrid: boolean;
  showCoordinates: boolean;
}

export interface CombatUIState {
  selectedAttackProfileId: string | null;
}

export interface CombatLogUIState {
  collapsed: boolean;
  category: CombatLogCategory | "all";
  severity: CombatLogSeverity | "all";
  searchQuery: string;
  autoScroll: boolean;
}

export interface UIState {
  selection: SelectionUIState;
  battlefield: BattlefieldUIState;
  combat: CombatUIState;
  log: CombatLogUIState;
}

// ========================================
// ACTIONS
// ========================================

export interface UIActions {
  selectCombatant: (id: CombatantId | null) => void;
  clearSelection: () => void;

  setCamera: (camera: CameraState) => void;
  panCamera: (delta: Point) => void;
  zoomCamera: (anchor: Point, requestedZoom: number) => void;
  resetCamera: () => void;

  setViewportTool: (tool: ViewportTool) => void;
  setGridVisible: (visible: boolean) => void;
  toggleGrid: () => void;
  setCoordinatesVisible: (visible: boolean) => void;
  toggleCoordinates: () => void;

  selectAttackProfile: (id: string | null) => void;

  setLogCollapsed: (collapsed: boolean) => void;
  toggleLogCollapsed: () => void;
  setLogCategory: (category: CombatLogCategory | "all") => void;
  setLogSeverity: (severity: CombatLogSeverity | "all") => void;
  setLogSearchQuery: (query: string) => void;
  setLogAutoScroll: (enabled: boolean) => void;
  resetLogFilters: () => void;

  resetEncounterUI: (activeCombatantId?: CombatantId | null) => void;
  resetUI: () => void;
}

export type UIStore = UIState & UIActions;

// ========================================
// DEFAULT STATE
// ========================================

export function createInitialUIState(): UIState {
  return {
    selection: {
      selectedCombatantId: null,
    },
    battlefield: {
      camera: { ...DEFAULT_CAMERA },
      viewportTool: "inspect",
      showGrid: true,
      showCoordinates: true,
    },
    combat: {
      selectedAttackProfileId: null,
    },
    log: {
      collapsed: false,
      category: "all",
      severity: "all",
      searchQuery: "",
      autoScroll: true,
    },
  };
}

// ========================================
// CAMERA VALIDATION
// ========================================

function validatePoint(point: Point): void {
  if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) {
    throw new RangeError("Point coordinates must be finite.");
  }
}

function normalizeCamera(camera: CameraState): CameraState {
  validatePoint(camera);

  return {
    x: camera.x,
    y: camera.y,
    zoom: clampZoom(camera.zoom),
  };
}

// ========================================
// STORE FACTORY
// ========================================

export function createUIStore() {
  return createStore<UIStore>()((set) => ({
    ...createInitialUIState(),

    // Selection

    selectCombatant: (id) =>
      set({
        selection: {
          selectedCombatantId: id,
        },
      }),

    clearSelection: () =>
      set({
        selection: {
          selectedCombatantId: null,
        },
      }),

    // Camera

    setCamera: (camera) =>
      set((state) => ({
        battlefield: {
          ...state.battlefield,
          camera: normalizeCamera(camera),
        },
      })),

    panCamera: (delta) => {
      validatePoint(delta);

      set((state) => ({
        battlefield: {
          ...state.battlefield,
          camera: normalizeCamera(
            calculatePanCamera(state.battlefield.camera, delta),
          ),
        },
      }));
    },

    zoomCamera: (anchor, requestedZoom) => {
      validatePoint(anchor);

      set((state) => ({
        battlefield: {
          ...state.battlefield,
          camera: normalizeCamera(
            zoomCameraAt(
              state.battlefield.camera,
              anchor,
              requestedZoom,
            ),
          ),
        },
      }));
    },

    resetCamera: () =>
      set((state) => ({
        battlefield: {
          ...state.battlefield,
          camera: { ...DEFAULT_CAMERA },
        },
      })),

    // Battlefield tools

    setViewportTool: (viewportTool) =>
      set((state) => ({
        battlefield: {
          ...state.battlefield,
          viewportTool,
        },
      })),

    setGridVisible: (showGrid) =>
      set((state) => ({
        battlefield: {
          ...state.battlefield,
          showGrid,
        },
      })),

    toggleGrid: () =>
      set((state) => ({
        battlefield: {
          ...state.battlefield,
          showGrid: !state.battlefield.showGrid,
        },
      })),

    setCoordinatesVisible: (showCoordinates) =>
      set((state) => ({
        battlefield: {
          ...state.battlefield,
          showCoordinates,
        },
      })),

    toggleCoordinates: () =>
      set((state) => ({
        battlefield: {
          ...state.battlefield,
          showCoordinates: !state.battlefield.showCoordinates,
        },
      })),

    // Combat interface

    selectAttackProfile: (id) =>
      set({
        combat: {
          selectedAttackProfileId: id,
        },
      }),

    // Combat log

    setLogCollapsed: (collapsed) =>
      set((state) => ({
        log: { ...state.log, collapsed },
      })),

    toggleLogCollapsed: () =>
      set((state) => ({
        log: {
          ...state.log,
          collapsed: !state.log.collapsed,
        },
      })),

    setLogCategory: (category) =>
      set((state) => ({
        log: { ...state.log, category },
      })),

    setLogSeverity: (severity) =>
      set((state) => ({
        log: { ...state.log, severity },
      })),

    setLogSearchQuery: (searchQuery) =>
      set((state) => ({
        log: { ...state.log, searchQuery },
      })),

    setLogAutoScroll: (autoScroll) =>
      set((state) => ({
        log: { ...state.log, autoScroll },
      })),

    resetLogFilters: () =>
      set((state) => ({
        log: {
          ...state.log,
          category: "all",
          severity: "all",
          searchQuery: "",
        },
      })),

    // Reset operations

    resetEncounterUI: (activeCombatantId = null) =>
      set((state) => ({
        selection: {
          selectedCombatantId: activeCombatantId,
        },
        battlefield: {
          ...state.battlefield,
          camera: { ...DEFAULT_CAMERA },
          viewportTool: "inspect",
        },
        combat: {
          selectedAttackProfileId: null,
        },
        log: {
          ...state.log,
          category: "all",
          severity: "all",
          searchQuery: "",
        },
      })),

    resetUI: () => set(createInitialUIState()),
  }));
}

// ========================================
// APPLICATION STORE AND REACT HOOK
// ========================================

export const uiStore = createUIStore();

export function useUIStore<T>(
  selector: (state: UIStore) => T,
): T {
  return useStore(uiStore, selector);
}
