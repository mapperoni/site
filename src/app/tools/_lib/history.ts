// A result owns the downloadable bytes. Source files, map overlays, form
// settings and navigation state are deliberately absent from this record.
export type SavedResult = {
  id: string;
  tool: string;
  file: File;
  example?: boolean;
  polygons?: boolean;
};

export const maxResults = 20;
export const maxHistoryBytes = 48 * 1024 * 1024;

export type Change =
  | { kind: "save"; item: SavedResult }
  | { kind: "remove"; id: string }
  | { kind: "clear" }
  | { kind: "enable" }
  | { kind: "disable" }
  | { kind: "refresh" };

export function recent(items: SavedResult[]) {
  const ids = new Set<string>();
  const results: SavedResult[] = [];
  let bytes = 0;
  for (const item of items) {
    if (ids.has(item.id)) continue;
    bytes += item.file.size;
    if (bytes > maxHistoryBytes || results.length === maxResults) break;
    ids.add(item.id);
    results.push(item);
  }
  return results;
}

export function changeHistory(items: SavedResult[], action: Change) {
  switch (action.kind) {
    case "save":
      return recent([action.item, ...items]);
    case "remove":
      return items.filter((item) => item.id !== action.id);
    case "clear":
    case "disable":
      return [];
    default:
      return items;
  }
}

export type HistorySnapshot = {
  items: SavedResult[];
  enabled: boolean;
  error?: string;
};

// Preference changes and writes are serialized, including while opening an
// existing history on a slow device. No data is written before opt-in.
export function createHistory(
  sync: (action: Change, state: HistorySnapshot) => Promise<HistorySnapshot>,
) {
  const listeners = new Set<() => void>();
  let value: HistorySnapshot = { items: [], enabled: false };
  let pending = Promise.resolve();
  return {
    read: () => value,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    dispatch(action: Change) {
      pending = pending.then(async () => {
        if (action.kind === "save" && action.item.file.size > maxHistoryBytes) {
          value = {
            ...value,
            error:
              "This result is too large for history. Download a copy to keep it.",
          };
        } else {
          try {
            value = await sync(action, value);
          } catch {
            if (action.kind === "save") {
              // Keep the new result available even if the browser runs out of storage.
              value = {
                ...value,
                items: changeHistory(value.items, action),
                error:
                  "Couldn’t save to this device. Download the result before leaving this tab.",
              };
            } else {
              value = {
                ...value,
                error:
                  action.kind === "disable" ||
                  action.kind === "remove" ||
                  action.kind === "clear"
                    ? "The browser could not remove saved data. Try again or clear site data in your browser."
                    : "Browser storage is unavailable. Download your results to keep them.",
              };
            }
          }
        }
        for (const listener of listeners) listener();
      });
      return pending;
    },
  };
}
