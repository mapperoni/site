import {
  type Change,
  changeHistory,
  type HistorySnapshot,
  recent,
  type SavedResult,
} from "./history.ts";

// Only a change token goes into localStorage. It lets other tabs refresh
// and keeps IndexedDB completely untouched until someone chooses to opt in.
export const historyKey = "mapperoni.tools.history.v1";
const storeName = "results";

function openDatabase() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(historyKey, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(storeName);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () =>
      reject(
        new Error(
          "Another tab is blocking History. Close other Mapperoni tools tabs and try again.",
        ),
      );
  });
}

// A missing row means saving has been disabled. Check it inside the same
// transaction as the write so a stale tab cannot re-enable saving.
function transact(db: IDBDatabase, action: Change, state: HistorySnapshot) {
  return new Promise<HistorySnapshot>((resolve, reject) => {
    const tx = db.transaction(
      storeName,
      action.kind === "refresh" ? "readonly" : "readwrite",
    );
    const store = tx.objectStore(storeName);
    const request = store.get("recent");
    let next: HistorySnapshot;
    tx.oncomplete = () => resolve(next);
    tx.onabort = () => reject(tx.error);
    request.onsuccess = () => {
      const existing: SavedResult[] | undefined = request.result;
      if (action.kind === "disable") {
        store.delete("recent");
        next = { items: [], enabled: false };
      } else if (!existing && action.kind !== "enable") {
        next = {
          items: changeHistory(state.enabled ? [] : state.items, action),
          enabled: false,
        };
      } else {
        const items =
          action.kind === "enable"
            ? recent([...state.items, ...(existing ?? [])])
            : changeHistory(existing ?? [], action);
        if (action.kind !== "refresh") store.put(items, "recent");
        next = { items, enabled: true };
      }
    };
  });
}

export async function updateHistory(
  action: Change,
  state: HistorySnapshot,
): Promise<HistorySnapshot> {
  if (!state.enabled && action.kind !== "enable" && action.kind !== "refresh") {
    return { items: changeHistory(state.items, action), enabled: false };
  }
  if (action.kind === "refresh" && !localStorage.getItem(historyKey)) {
    return { items: state.enabled ? [] : state.items, enabled: false };
  }
  // Check that the preference can be read before writing any content.
  if (action.kind === "enable") localStorage.getItem(historyKey);
  const db = await openDatabase();
  try {
    const next = await transact(db, action, state);
    if (action.kind !== "refresh") {
      if (next.enabled) {
        try {
          localStorage.setItem(
            historyKey,
            crypto.getRandomValues(new Uint32Array(2)).join("-"),
          );
        } catch (error) {
          // Don't leave an inaccessible copy behind if the first opt-in failed.
          if (action.kind === "enable")
            await transact(db, { kind: "disable" }, next);
          throw error;
        }
      } else localStorage.removeItem(historyKey);
    }
    return next;
  } finally {
    db.close();
  }
}
