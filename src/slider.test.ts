import assert from "node:assert/strict";
import { test } from "node:test";
import {
  MIN_WIDTH,
  blockCells,
  buildStops,
  indexAtX,
  normalizeCurrentVariant,
  resolveActiveIndex,
  shouldShow,
} from "./slider.ts";

const stopsOf = (...variants: string[]) => buildStops(variants);

test("buildStops: empty variants only has default", () => {
  assert.deepEqual(buildStops([]), [{ label: "default", value: undefined }]);
});

test("buildStops: prepends default and keeps server order", () => {
  assert.deepEqual(
    buildStops(["low", "high"]).map((stop) => stop.label),
    ["default", "low", "high"],
  );
});

test("buildStops: drops default, blanks and duplicates", () => {
  assert.deepEqual(
    buildStops(["default", "low", "low", "", "high", "default"]).map((stop) => stop.label),
    ["default", "low", "high"],
  );
});

test("normalizeCurrentVariant: default literal becomes undefined", () => {
  assert.equal(normalizeCurrentVariant("default"), undefined);
});

test("resolveActiveIndex: undefined current selects default", () => {
  assert.equal(resolveActiveIndex(stopsOf("low", "high"), undefined, undefined), 0);
});

test("resolveActiveIndex: known current selects its stop", () => {
  assert.equal(resolveActiveIndex(stopsOf("low", "high"), "high", undefined), 2);
});

test("resolveActiveIndex: preview wins over current", () => {
  assert.equal(resolveActiveIndex(stopsOf("low", "high"), "high", 1), 1);
});

test("resolveActiveIndex: out-of-range preview is ignored", () => {
  assert.equal(resolveActiveIndex(stopsOf("low", "high"), "high", 99), 2);
});

test("resolveActiveIndex: unknown current is not representable", () => {
  assert.equal(resolveActiveIndex(stopsOf("low", "high"), "unknown", undefined), null);
});

test("indexAtX: first column maps to first stop", () => {
  assert.equal(indexAtX(100, 100, 6, 6), 0);
});

test("indexAtX: last column maps to last stop", () => {
  assert.equal(indexAtX(105, 100, 6, 6), 5);
});

test("indexAtX: clamps below the track", () => {
  assert.equal(indexAtX(99, 100, 6, 6), 0);
});

test("indexAtX: clamps above the track", () => {
  assert.equal(indexAtX(200, 100, 6, 6), 5);
});

test("indexAtX: maps proportionally across the track width", () => {
  assert.equal(indexAtX(103, 100, 12, 6), 1);
});

test("shouldShow: hidden just below the minimum width", () => {
  const visible = shouldShow({
    width: MIN_WIDTH,
    mode: "normal",
    hasModel: true,
    variants: ["low"],
    currentVariant: undefined,
  });
  const hidden = shouldShow({
    width: MIN_WIDTH - 1,
    mode: "normal",
    hasModel: true,
    variants: ["low"],
    currentVariant: undefined,
  });
  assert.equal(visible, true);
  assert.equal(hidden, false);
});

test("shouldShow: hidden in shell mode", () => {
  assert.equal(
    shouldShow({ width: 120, mode: "shell", hasModel: true, variants: ["low"], currentVariant: undefined }),
    false,
  );
});

test("shouldShow: hidden without a model", () => {
  assert.equal(
    shouldShow({ width: 120, mode: "normal", hasModel: false, variants: ["low"], currentVariant: undefined }),
    false,
  );
});

test("shouldShow: hidden without variants", () => {
  assert.equal(
    shouldShow({ width: 120, mode: "normal", hasModel: true, variants: [], currentVariant: undefined }),
    false,
  );
});

test("shouldShow: visible with a single variant", () => {
  assert.equal(
    shouldShow({ width: 120, mode: "normal", hasModel: true, variants: ["low"], currentVariant: undefined }),
    true,
  );
});

test("shouldShow: hidden when the current variant is unknown", () => {
  assert.equal(
    shouldShow({ width: 120, mode: "normal", hasModel: true, variants: ["low"], currentVariant: "nope" }),
    false,
  );
});

test("blockCells: fills stops up to and including the active one", () => {
  assert.deepEqual(
    blockCells(5, 0).map((cell) => cell.filled),
    [true, false, false, false, false],
  );
});

test("blockCells: fills every stop at the last index", () => {
  assert.deepEqual(
    blockCells(5, 4).map((cell) => cell.filled),
    [true, true, true, true, true],
  );
});
