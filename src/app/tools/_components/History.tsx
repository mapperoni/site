"use client";

import { BookmarkIcon, CheckIcon, ClockIcon } from "@heroicons/react/20/solid";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
} from "react";
import { historyKey, updateHistory } from "../_lib/device-history";
import {
  createHistory,
  type HistorySnapshot,
  type SavedResult,
} from "../_lib/history";

const HistoryDialog = dynamic(() => import("./HistoryDialog"), { ssr: false });

type ResultInfo = Pick<SavedResult, "example" | "polygons">;

type HistoryContext = HistorySnapshot & {
  show: () => void;
  save: (body: BlobPart, filename: string, info?: ResultInfo) => SavedResult;
  restore: (entry: SavedResult) => void;
};

const Context = createContext<HistoryContext | null>(null);

export function useHistory() {
  const context = useContext(Context);
  if (!context) throw new Error("History requires the tools layout.");
  return context;
}

export function HistoryProvider({
  children,
  names,
}: {
  children: ReactNode;
  names: Record<string, string>;
}) {
  const [store] = useState(() => createHistory(updateHistory));
  const state = useSyncExternalStore(store.subscribe, store.read, store.read);
  const [opened, setOpened] = useState(false);
  const pathname = usePathname();
  const slug = pathname.split("/")[2] ?? "tools";

  useEffect(() => {
    function refresh(event?: StorageEvent) {
      if (!event || event.key === null || event.key === historyKey)
        void store.dispatch({ kind: "refresh" });
    }
    refresh();
    window.addEventListener("storage", refresh);
    return () => window.removeEventListener("storage", refresh);
  }, [store]);

  function restore(item: SavedResult) {
    void store.dispatch({ kind: "save", item });
  }

  function save(body: BlobPart, filename: string, info?: ResultInfo) {
    const item = {
      tool: names[slug] ?? "Mapperoni tools",
      id: crypto.getRandomValues(new Uint32Array(4)).join("-"),
      file: new File([body], filename, {
        type: body instanceof Blob ? body.type : "application/octet-stream",
      }),
      ...info,
    };
    restore(item);
    return item;
  }

  return (
    <Context.Provider
      value={{ ...state, show: () => setOpened(true), save, restore }}
    >
      {children}
      {opened && (
        <HistoryDialog
          state={state}
          dispatch={store.dispatch}
          close={() => setOpened(false)}
        />
      )}
    </Context.Provider>
  );
}

export function HistoryButton() {
  const { show, items, error } = useHistory();
  return (
    <button
      type="button"
      className="btn btn-ghost btn-sm gap-1.5 px-2 text-slate-700"
      onClick={show}
      aria-haspopup="dialog"
    >
      <ClockIcon className="hidden size-4 min-[375px]:block" />
      History
      {items.length > 0 && (
        <span className="rounded-full bg-emerald-100 px-1.5 text-xs text-emerald-900 tabular-nums">
          {items.length}
        </span>
      )}
      {error && (
        <span
          role="img"
          aria-label="Storage warning"
          className="text-amber-900"
        >
          !
        </span>
      )}
    </button>
  );
}

export function HistoryAction({
  item,
  save,
}: {
  item?: SavedResult;
  save: () => void;
}) {
  const history = useHistory();
  const saved = !!item && history.items.some((row) => row.id === item.id);
  return (
    <div className="flex flex-wrap items-center gap-x-2 text-xs">
      <button
        type="button"
        className="btn btn-ghost btn-sm gap-1.5 px-2 text-emerald-800"
        onClick={saved ? history.show : save}
      >
        {saved ? (
          <CheckIcon className="size-4" />
        ) : (
          <BookmarkIcon className="size-4" />
        )}
        {saved
          ? history.enabled && !history.error
            ? "In device history"
            : "In tab history"
          : "Save to history"}
      </button>
      {history.error && (
        <span className="max-w-xs text-amber-900" role="status">
          {history.error}
        </span>
      )}
    </div>
  );
}

// Calculators update while typing. Save on a deliberate action only.
export function useSaveCalculation(
  text: string,
  filename?: string,
  info?: ResultInfo,
) {
  const history = useHistory();
  const slug = usePathname().split("/")[2];
  const name = filename ?? `${slug}.txt`;
  const [last, setLast] = useState<{ text: string; entry: SavedResult }>();
  const item =
    last?.text === text && last.entry.file.name === name
      ? last.entry
      : undefined;
  function save() {
    if (item) {
      if (!history.items.some((i) => i.id === item.id)) history.restore(item);
    } else setLast({ text, entry: history.save(text, name, info) });
  }
  return { save, control: <HistoryAction item={item} save={save} /> };
}
