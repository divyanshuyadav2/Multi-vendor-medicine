import { describe, expect, it } from "vitest";
import {
  MAX_ZOOM,
  START,
  VIEW,
  baseScale,
  clampPlacement,
  outputSize,
  sourceSquare,
  zoomTo,
} from "./avatarCrop";

describe("profile picture adjuster maths", () => {
  it("starts with the middle of the picture filling the window", () => {
    // a wide picture: its short side (800) fills the window, so the window shows an 800 pixel square
    const square = sourceSquare(START, 1600, 800);
    expect(square.size).toBeCloseTo(800);
    expect(square.sx).toBeCloseTo(400);
    expect(square.sy).toBeCloseTo(0);
    expect(baseScale(1600, 800)).toBeCloseTo(VIEW / 800);
  });

  it("zooming in shows a smaller part of the picture, around the same middle", () => {
    const zoomed = zoomTo(START, 2, 1000, 1000);
    const square = sourceSquare(zoomed, 1000, 1000);
    expect(square.size).toBeCloseTo(500);
    expect(square.sx + square.size / 2).toBeCloseTo(500); // still centred
  });

  it("never lets the picture leave an empty corner in the window", () => {
    // not zoomed: a square picture exactly fills the window, so it cannot move at all
    expect(clampPlacement({ zoom: 1, x: 90, y: -90 }, 1000, 1000)).toEqual({ zoom: 1, x: 0, y: 0 });
    // zoomed to 2x it may move half a window each way
    const moved = clampPlacement({ zoom: 2, x: 9999, y: -9999 }, 1000, 1000);
    expect(moved.x).toBeCloseTo(VIEW / 2);
    expect(moved.y).toBeCloseTo(-VIEW / 2);
    const square = sourceSquare(moved, 1000, 1000);
    expect(square.sx).toBeGreaterThanOrEqual(-1e-9);
    expect(square.sy).toBeGreaterThanOrEqual(-1e-9);
    expect(square.sx + square.size).toBeLessThanOrEqual(1000 + 1e-9);
    expect(square.sy + square.size).toBeLessThanOrEqual(1000 + 1e-9);
  });

  it("keeps the zoom between 1 and the maximum", () => {
    expect(clampPlacement({ zoom: 0.2, x: 0, y: 0 }, 500, 500).zoom).toBe(1);
    expect(clampPlacement({ zoom: 99, x: 0, y: 0 }, 500, 500).zoom).toBe(MAX_ZOOM);
    expect(zoomTo(START, 99, 500, 500).zoom).toBe(MAX_ZOOM);
  });

  it("keeps the spot in the middle when zooming a moved picture", () => {
    const first = clampPlacement({ zoom: 2, x: 100, y: 0 }, 1000, 1000);
    const before = sourceSquare(first, 1000, 1000);
    const after = sourceSquare(zoomTo(first, 3, 1000, 1000), 1000, 1000);
    expect(after.sx + after.size / 2).toBeCloseTo(before.sx + before.size / 2);
  });

  it("saves at most 512 pixels, and at least 64", () => {
    expect(outputSize({ size: 3000 })).toBe(512);
    expect(outputSize({ size: 300 })).toBe(300);
    expect(outputSize({ size: 10 })).toBe(64);
  });
});
