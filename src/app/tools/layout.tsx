import "./tools.css";
import { ArrowUpRightIcon } from "@heroicons/react/20/solid";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import { HistoryButton, HistoryProvider } from "./_components/History";
import { TransferProvider } from "./_components/Transfer";
import { catalog, slugs } from "./_lib/catalog";

export default function ToolsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div
      data-theme="emerald"
      className="tools min-h-dvh w-full min-w-0 bg-slate-50/75 font-sans text-slate-800"
    >
      <TransferProvider>
        <HistoryProvider
          names={Object.fromEntries(
            slugs.map((slug) => [slug, catalog[slug].name]),
          )}
        >
          <header className="border-b border-slate-200 bg-white">
            <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-4 sm:h-20 sm:px-6 lg:px-8">
              <div className="flex items-center gap-2 sm:gap-4">
                <a
                  href="/"
                  aria-label="Mapperoni home"
                  className="flex min-h-11 items-center"
                >
                  <Logo className="h-5 w-auto min-[360px]:h-6 sm:h-8" />
                </a>
                <Link
                  href="/tools"
                  className="border-l border-slate-300 pl-2 font-display text-sm font-medium whitespace-nowrap text-emerald-800 hover:underline sm:pl-4 sm:text-base"
                >
                  Free tools
                </Link>
              </div>
              <div className="flex items-center gap-3 sm:gap-6">
                <HistoryButton />
                <a
                  href="/"
                  className="hidden sm:flex items-center gap-1 text-sm font-medium text-slate-600 hover:text-emerald-800"
                >
                  Mapperoni Surveys
                  <ArrowUpRightIcon className="size-4" />
                </a>
              </div>
            </div>
          </header>
          <main>{children}</main>
        </HistoryProvider>
      </TransferProvider>
    </div>
  );
}
