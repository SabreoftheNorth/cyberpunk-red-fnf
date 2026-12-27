
import type {
  GridDimensions,
  GridPosition,
} from "../../domain/models";

export const BASE_CELL_PIXELS = 40;

export const MIN_ZOOM = 0.1;
export const MAX_ZOOM = 4;

export const ZOOM_FACTOR = 1.15;
export const DEFAULT_FIT_PADDING = 32;

export interface Point {
  x: number;
  y: number;
}

export interface ViewportSize {
  width: number;
  height: number;
}

export interface CameraState {
  x: number;
  y: number;
  zoom: number;
}

export const DEFAULT_CAMERA: CameraState = {
  x: 0,
  y: 0,
  zoom: 1,
};

export function clampZoom(
  zoom: number,
): number {
  if (!Number.isFinite(zoom)) {
    throw new RangeError(
      "Camera zoom must be finite.",
    );
  }

  return Math.min(
    MAX_ZOOM,
    Math.max(MIN_ZOOM, zoom),
  );
}

export function getBattlefieldPixelSize(
  dimensions: GridDimensions,
): ViewportSize {
  return {
    width:
      dimensions.columns * BASE_CELL_PIXELS,

    height:
      dimensions.rows * BASE_CELL_PIXELS,
  };
}

export function worldToScreen(
  point: Point,
  camera: CameraState,
): Point {
  return {
    x: point.x * camera.zoom + camera.x,
    y: point.y * camera.zoom + camera.y,
  };
}

export function screenToWorld(
  point: Point,
  camera: CameraState,
): Point {
  return {
    x: (point.x - camera.x) / camera.zoom,
    y: (point.y - camera.y) / camera.zoom,
  };
}

export function gridToWorld(
  position: GridPosition,
): Point {
  return {
    x: position.x * BASE_CELL_PIXELS,
    y: position.y * BASE_CELL_PIXELS,
  };
}

export function gridToWorldCenter(
  position: GridPosition,
): Point {
  const origin = gridToWorld(position);

  return {
    x: origin.x + BASE_CELL_PIXELS / 2,
    y: origin.y + BASE_CELL_PIXELS / 2,
  };
}

export function worldToGrid(
  point: Point,
  dimensions: GridDimensions,
): GridPosition | null {
  if (
    !Number.isFinite(point.x) ||
    !Number.isFinite(point.y)
  ) {
    return null;
  }

  const x = Math.floor(
    point.x / BASE_CELL_PIXELS,
  );

  const y = Math.floor(
    point.y / BASE_CELL_PIXELS,
  );

  if (
    x < 0 ||
    y < 0 ||
    x >= dimensions.columns ||
    y >= dimensions.rows
  ) {
    return null;
  }

  return { x, y };
}

export function screenToGrid(
  point: Point,
  camera: CameraState,
  dimensions: GridDimensions,
): GridPosition | null {
  return worldToGrid(
    screenToWorld(point, camera),
    dimensions,
  );
}

export function panCamera(
  camera: CameraState,
  delta: Point,
): CameraState {
  return {
    x: camera.x + delta.x,
    y: camera.y + delta.y,
    zoom: camera.zoom,
  };
}

export function zoomCameraAt(
  camera: CameraState,
  anchor: Point,
  requestedZoom: number,
): CameraState {
  const zoom = clampZoom(requestedZoom);

  const worldAnchor = screenToWorld(
    anchor,
    camera,
  );

  return {
    zoom,

    x: anchor.x - worldAnchor.x * zoom,

    y: anchor.y - worldAnchor.y * zoom,
  };
}

export function getViewportCenter(
  viewport: ViewportSize,
): Point {
  return {
    x: viewport.width / 2,
    y: viewport.height / 2,
  };
}

export function fitCameraToBattlefield(
  viewport: ViewportSize,
  dimensions: GridDimensions,
  padding = DEFAULT_FIT_PADDING,
): CameraState {
  const battlefield =
    getBattlefieldPixelSize(dimensions);

  if (
    viewport.width <= 0 ||
    viewport.height <= 0 ||
    battlefield.width <= 0 ||
    battlefield.height <= 0
  ) {
    return { ...DEFAULT_CAMERA };
  }

  const safePadding = Math.max(0, padding);

  const availableWidth = Math.max(
    1,
    viewport.width - safePadding * 2,
  );

  const availableHeight = Math.max(
    1,
    viewport.height - safePadding * 2,
  );

  const zoom = clampZoom(
    Math.min(
      availableWidth / battlefield.width,
      availableHeight / battlefield.height,
    ),
  );

  return {
    zoom,

    x:
      (viewport.width -
        battlefield.width * zoom) /
      2,

    y:
      (viewport.height -
        battlefield.height * zoom) /
      2,
  };
}
