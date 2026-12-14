"use client";

import { ArrowRightIcon } from "@heroicons/react/20/solid";
import { useRouter } from "next/navigation";
import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useEffectEvent,
  useState,
} from "react";

import { destinations } from "../_lib/handoff";
import type { SavedResult } from "../_lib/history";
import { type FileSlug, maxBytes, type Result } from "../_lib/workspace";

import { useSuggestedTool } from "./useSuggestedTool";

type Transfer = { target: FileSlug; file: File; saved?: SavedResult };
const Context = createContext<{
  current?: Transfer;
  set: (transfer?: Transfer) => void;
} | null>(null);

// Pass a single file in memory across a client-side route change. Its contents
// stay out of URLs, browser navigation state and server components.
export function TransferProvider({ children }: { children: ReactNode }) {
  const [current, set] = useState<Transfer>();
  return (
    <Context.Provider value={{ current, set }}>{children}</Context.Provider>
  );
}

export function useIncomingFile(
  slug: FileSlug,
  receive: (file: File, saved?: SavedResult) => void,
) {
  const transfer = useContext(Context);
  const onFile = useEffectEvent(receive);
  useEffect(() => {
    if (transfer?.current?.target !== slug) return;
    onFile(transfer.current.file, transfer.current.saved);
    transfer.set();
  }, [transfer, slug]);
}

export function useTransfer() {
  const transfer = useContext(Context);
  const router = useRouter();
  return (target: FileSlug, file: File, saved?: SavedResult) => {
    if (!transfer || file.size > maxBytes) return;
    transfer.set({ target, file, saved });
    router.push(`/tools/${target}`);
  };
}

export function ContinueWith({
  result,
  slug,
  saved,
}: {
  result: Result;
  slug: FileSlug;
  saved: SavedResult;
}) {
  const send = useTransfer();
  const [selection, setNext] = useState<string>();
  const choices = destinations(result.extension).filter((s) => s.slug !== slug);
  const suggested = useSuggestedTool(choices);
  const next = selection ?? suggested;
  if (!choices.length || saved.file.size > maxBytes) return null;
  const choice = choices.find((s) => s.slug === next);
  return (
    <div className="flex items-end gap-2 border-t border-slate-200 pt-4">
      <label className="flex min-w-0 grow flex-col gap-1 font-medium text-slate-700">
        Use this result in another tool
        <select
          className="select w-full font-normal"
          value={next}
          onChange={(e) => setNext(e.target.value)}
        >
          <option value="">Choose a tool</option>
          {choices.map((item) => (
            <option key={item.slug} value={item.slug}>
              {item.name}
            </option>
          ))}
        </select>
      </label>
      <button
        type="button"
        className="btn btn-neutral shrink-0"
        disabled={!choice}
        onClick={() => {
          if (!choice) return;
          send(choice.slug, saved.file, saved);
        }}
      >
        Open <ArrowRightIcon className="size-4" />
      </button>
    </div>
  );
}
