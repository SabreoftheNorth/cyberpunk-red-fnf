
import {
  useEffect,
  useRef,
  useState,
} from "react";

import type {
  ViewportSize,
} from "./camera";

export function useViewportSize() {
  const containerRef =
    useRef<HTMLDivElement>(null);

  const [size, setSize] =
    useState<ViewportSize>({
      width: 0,
      height: 0,
    });

  useEffect(() => {
    const element = containerRef.current;

    if (!element) {
      return;
    }

    function updateSize(
      width: number,
      height: number,
    ) {
      const nextWidth = Math.max(
        0,
        Math.floor(width),
      );

      const nextHeight = Math.max(
        0,
        Math.floor(height),
      );

      setSize((previous) => {
        if (
          previous.width === nextWidth &&
          previous.height === nextHeight
        ) {
          return previous;
        }

        return {
          width: nextWidth,
          height: nextHeight,
        };
      });
    }

    updateSize(
      element.clientWidth,
      element.clientHeight,
    );

    const observer = new ResizeObserver(
      (entries) => {
        const entry = entries[0];

        if (!entry) {
          return;
        }

        updateSize(
          entry.contentRect.width,
          entry.contentRect.height,
        );
      },
    );

    observer.observe(element);

    return () => {
      observer.disconnect();
    };
  }, []);

  return {
    containerRef,
    size,
  };
}
