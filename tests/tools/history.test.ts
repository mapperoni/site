import assert from "node:assert/strict";
import { test } from "node:test";
import { updateHistory } from "../../src/app/tools/_lib/device-history.ts";
import { nextTools } from "../../src/app/tools/_lib/handoff.ts";
import {
  changeHistory,
  createHistory,
  maxHistoryBytes,
  maxResults,
  recent,
  type SavedResult,
} from "../../src/app/tools/_lib/history.ts";
import { maxBytes } from "../../src/app/tools/_lib/workspace.ts";

function result(id: string, bytes = 1): SavedResult {
  const file = new File([id], "locations.geojson");
  // Enforce boundaries without allocating tens of megabytes in each test.
  Object.defineProperty(file, "size", { value: bytes });
  return { id, file, tool: "GeoJSON viewer" };
}

test("tab history works without browser storage and keeps distinct runs with the same filename", async () => {
  const store = createHistory(updateHistory);
  const first = result("a"),
    second = result("b");
  const unsubscribe = store.subscribe(() => {
    notices++;
  });
  let notices = 0;
  await store.dispatch({ kind: "save", item: first });
  await store.dispatch({ kind: "save", item: second });
  await store.dispatch({ kind: "save", item: second });
  assert.deepEqual(store.read(), { items: [second, first], enabled: false });
  unsubscribe();
  await store.dispatch({ kind: "remove", id: second.id });
  assert.equal(notices, 3);
  assert.equal(await store.read().items[0].file.text(), "a");
  await store.dispatch({ kind: "clear" });
  assert.deepEqual(store.read(), { items: [], enabled: false });
});

test("history drops oldest results first, up to its item and byte limits", () => {
  const items = Array.from({ length: maxResults + 2 }, (_, i) =>
    result(String(i)),
  );
  assert.deepEqual(recent(items), items.slice(0, maxResults));
  const large = result("large", maxHistoryBytes - 1);
  assert.deepEqual(recent([large, large, ...items]), [large, items[0]]);
  assert.deepEqual(changeHistory(items, { kind: "disable" }), []);
});

test("an oversized result cannot evict the previous results", async () => {
  const store = createHistory(updateHistory);
  const keep = result("keep");
  await store.dispatch({ kind: "save", item: keep });
  await store.dispatch({
    kind: "save",
    item: result("huge", maxHistoryBytes + 1),
  });
  assert.deepEqual(store.read().items, [keep]);
  assert.match(store.read().error ?? "", /too large/);
});

test("storage updates wait for an in-flight load even when a tool finishes immediately", async () => {
  const loaded = result("loaded"),
    converted = result("converted");
  let release = () => {};
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  const order: string[] = [];
  const store = createHistory(async (action, state) => {
    order.push(action.kind);
    if (action.kind === "refresh") {
      await gate;
      return { enabled: true, items: [loaded] };
    }
    return {
      enabled: state.enabled,
      items: changeHistory(state.items, action),
    };
  });
  const refresh = store.dispatch({ kind: "refresh" });
  const save = store.dispatch({ kind: "save", item: converted });
  await Promise.resolve();
  assert.deepEqual(order, ["refresh"]);
  release();
  await Promise.all([refresh, save]);
  assert.deepEqual(store.read(), { enabled: true, items: [converted, loaded] });
});

test("storage failures keep results available and do not report a failed deletion as successful", async () => {
  const store = createHistory(async (action) => {
    if (action.kind === "enable") return { enabled: true, items: [] };
    throw new Error("storage unavailable");
  });
  const item = result("fallback");
  await store.dispatch({ kind: "enable" });
  await store.dispatch({ kind: "save", item });
  assert.deepEqual(store.read().items, [item]);
  assert.match(store.read().error ?? "", /Download/);
  for (const kind of ["clear", "disable"] as const) {
    await store.dispatch({ kind });
    assert.equal(store.read().enabled, true);
    assert.match(store.read().error ?? "", /could not remove/);
    assert.deepEqual(store.read().items, [item]);
  }
});

test("only compatible results can become inputs, with the same size limit as local uploads", () => {
  const choices = (name: string) =>
    nextTools({ id: "xyz", tool: "Test", file: new File([""], name) }).map(
      (step) => step.slug,
    );
  assert.deepEqual(choices("radius.txt"), []);
  assert.deepEqual(choices("map.png"), []);
  assert.deepEqual(choices("geotiff-to-png.zip"), []);
  assert.deepEqual(choices("layer-polyline-encoder-decoder.txt"), [
    "polyline-encoder-decoder",
  ]);
  assert.deepEqual(choices("layer.zip"), ["shapefile-to-geojson"]);
  assert.ok(choices("circle.geojson").includes("count-points-in-polygons"));
  assert.ok(choices("layer.csv").includes("join-csv-files"));
  assert.ok(!choices("layer.json").includes("geojson-viewer"));
  assert.ok(nextTools(result("max", maxBytes)).length);
  assert.deepEqual(nextTools(result("big", maxBytes + 1)), []);
});
