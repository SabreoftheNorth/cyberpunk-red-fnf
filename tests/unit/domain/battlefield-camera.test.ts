
import {
  describe,
  expect,
  it,
} from "vitest";

import {
  BASE_CELL_PIXELS,
  DEFAULT_CAMERA,
  MIN_ZOOM,
  MAX_ZOOM,
  clampZoom,
  getBattlefieldPixelSize,
  worldToScreen,
  screenToWorld,
  gridToWorld,
  gridToWorldCenter,
  worldToGrid,
  screenToGrid,
  panCamera,
  zoomCameraAt,
  getViewportCenter,
  fitCameraToBattlefield,
} from "../../../src/features/battlefield/camera";

const dimensions = {
  columns: 15,
  rows: 12,
};

describe("Camera zoom limits", () => {
  it("preserves ordinary zoom values", () => {
    expect(clampZoom(1.5)).toBe(1.5);
  });

  it("enforces minimum zoom", () => {
    expect(clampZoom(0)).toBe(MIN_ZOOM);
  });

  it("enforces maximum zoom", () => {
    expect(clampZoom(100)).toBe(MAX_ZOOM);
  });

  it.each([
    NaN,
    Infinity,
    -Infinity,
  ])("rejects invalid zoom %s", (value) => {
    expect(() =>
      clampZoom(value),
    ).toThrow(RangeError);
  });
});

describe("Battlefield pixel dimensions", () => {
  it("calculates warehouse dimensions", () => {
    expect(
      getBattlefieldPixelSize(dimensions),
    ).toEqual({
      width: 600,
      height: 480,
    });
  });

  it("supports a single-cell battlefield", () => {
    expect(
      getBattlefieldPixelSize({
        columns: 1,
        rows: 1,
      }),
    ).toEqual({
      width: BASE_CELL_PIXELS,
      height: BASE_CELL_PIXELS,
    });
  });
});

describe("Camera coordinate conversion", () => {
  const camera = {
    x: 100,
    y: 50,
    zoom: 2,
  };

  it("supports the default camera", () => {
    expect(
      worldToScreen(
        { x: 40, y: 80 },
        DEFAULT_CAMERA,
      ),
    ).toEqual({ x: 40, y: 80 });
  });

  it("converts world to screen", () => {
    expect(
      worldToScreen(
        { x: 40, y: 80 },
        camera,
      ),
    ).toEqual({
      x: 180,
      y: 210,
    });
  });

  it("converts screen to world", () => {
    expect(
      screenToWorld(
        { x: 180, y: 210 },
        camera,
      ),
    ).toEqual({
      x: 40,
      y: 80,
    });
  });

  it("preserves coordinates in a round trip", () => {
    const point = { x: 120, y: 75 };

    expect(
      screenToWorld(
        worldToScreen(point, camera),
        camera,
      ),
    ).toEqual(point);
  });

  it("supports negative camera offsets", () => {
    expect(
      worldToScreen(
        { x: 20, y: 30 },
        {
          x: -100,
          y: -50,
          zoom: 1,
        },
      ),
    ).toEqual({
      x: -80,
      y: -20,
    });
  });

  it("converts grid position to world origin", () => {
    expect(
      gridToWorld({ x: 2, y: 3 }),
    ).toEqual({
      x: 80,
      y: 120,
    });
  });

  it("converts grid position to world center", () => {
    expect(
      gridToWorldCenter({ x: 2, y: 3 }),
    ).toEqual({
      x: 100,
      y: 140,
    });
  });
});

describe("Grid hit testing", () => {
  it("recognizes the origin cell", () => {
    expect(
      worldToGrid(
        { x: 0, y: 0 },
        dimensions,
      ),
    ).toEqual({ x: 0, y: 0 });
  });

  it("recognizes interior coordinates", () => {
    expect(
      worldToGrid(
        { x: 79, y: 125 },
        dimensions,
      ),
    ).toEqual({ x: 1, y: 3 });
  });

  it("recognizes exact cell boundaries", () => {
    expect(
      worldToGrid(
        { x: 40, y: 80 },
        dimensions,
      ),
    ).toEqual({ x: 1, y: 2 });
  });

  it("recognizes the final valid cell", () => {
    expect(
      worldToGrid(
        { x: 599, y: 479 },
        dimensions,
      ),
    ).toEqual({ x: 14, y: 11 });
  });

  it.each([
    { x: -1, y: 0 },
    { x: 0, y: -1 },
    { x: 600, y: 0 },
    { x: 0, y: 480 },
    { x: NaN, y: 0 },
    { x: 0, y: Infinity },
  ])("rejects out-of-bounds point %j", (point) => {
    expect(
      worldToGrid(point, dimensions),
    ).toBeNull();
  });

  it("detects a cell under a zoomed camera", () => {
    expect(
      screenToGrid(
        { x: 300, y: 330 },
        {
          x: 100,
          y: 50,
          zoom: 2,
        },
        dimensions,
      ),
    ).toEqual({
      x: 2,
      y: 3,
    });
  });
});

describe("Camera panning", () => {
  it("applies positive offsets", () => {
    expect(
      panCamera(
        DEFAULT_CAMERA,
        { x: 100, y: 50 },
      ),
    ).toEqual({
      x: 100,
      y: 50,
      zoom: 1,
    });
  });

  it("applies negative offsets", () => {
    expect(
      panCamera(
        DEFAULT_CAMERA,
        { x: -100, y: -50 },
      ),
    ).toEqual({
      x: -100,
      y: -50,
      zoom: 1,
    });
  });

  it("preserves zoom without mutation", () => {
    const camera = {
      x: 20,
      y: 30,
      zoom: 2,
    };

    const result = panCamera(
      camera,
      { x: 10, y: 20 },
    );

    expect(result.zoom).toBe(2);

    expect(camera).toEqual({
      x: 20,
      y: 30,
      zoom: 2,
    });
  });
});

describe("Anchored camera zoom", () => {
  it("preserves the world point under the anchor", () => {
    const anchor = {
      x: 200,
      y: 150,
    };

    const before = screenToWorld(
      anchor,
      DEFAULT_CAMERA,
    );

    const camera = zoomCameraAt(
      DEFAULT_CAMERA,
      anchor,
      2,
    );

    expect(
      screenToWorld(anchor, camera),
    ).toEqual(before);
  });

  it("supports zooming out", () => {
    expect(
      zoomCameraAt(
        DEFAULT_CAMERA,
        { x: 100, y: 100 },
        0.5,
      ),
    ).toEqual({
      x: 50,
      y: 50,
      zoom: 0.5,
    });
  });

  it("clamps anchored zoom", () => {
    expect(
      zoomCameraAt(
        DEFAULT_CAMERA,
        { x: 0, y: 0 },
        100,
      ).zoom,
    ).toBe(MAX_ZOOM);
  });

  it("does not mutate the original camera", () => {
    const camera = {
      ...DEFAULT_CAMERA,
    };

    zoomCameraAt(
      camera,
      { x: 100, y: 100 },
      2,
    );

    expect(camera).toEqual(DEFAULT_CAMERA);
  });
});

describe("Viewport fitting", () => {
  it("calculates the viewport center", () => {
    expect(
      getViewportCenter({
        width: 1000,
        height: 800,
      }),
    ).toEqual({
      x: 500,
      y: 400,
    });
  });

  it("fits a battlefield using width", () => {
    const camera = fitCameraToBattlefield(
      { width: 600, height: 800 },
      dimensions,
      0,
    );

    expect(camera.zoom).toBe(1);
    expect(camera.x).toBe(0);
    expect(camera.y).toBe(160);
  });

  it("fits a battlefield using height", () => {
    const camera = fitCameraToBattlefield(
      { width: 1000, height: 480 },
      dimensions,
      0,
    );

    expect(camera.zoom).toBe(1);
    expect(camera.x).toBe(200);
    expect(camera.y).toBe(0);
  });

  it("accounts for viewport padding", () => {
    const camera = fitCameraToBattlefield(
      { width: 664, height: 544 },
      dimensions,
      32,
    );

    expect(camera).toEqual({
      x: 32,
      y: 32,
      zoom: 1,
    });
  });

  it("handles an uninitialized viewport", () => {
    expect(
      fitCameraToBattlefield(
        { width: 0, height: 0 },
        dimensions,
      ),
    ).toEqual(DEFAULT_CAMERA);
  });

  it("enforces maximum fitting zoom", () => {
    expect(
      fitCameraToBattlefield(
        {
          width: 100000,
          height: 100000,
        },
        dimensions,
      ).zoom,
    ).toBe(MAX_ZOOM);
  });

  it("enforces minimum fitting zoom", () => {
    expect(
      fitCameraToBattlefield(
        { width: 1, height: 1 },
        dimensions,
      ).zoom,
    ).toBe(MIN_ZOOM);
  });

  it("does not mutate dimensions", () => {
    const before = { ...dimensions };

    fitCameraToBattlefield(
      { width: 800, height: 600 },
      dimensions,
    );

    expect(dimensions).toEqual(before);
  });
});
