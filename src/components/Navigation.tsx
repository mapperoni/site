import Link from "next/link";

import clsx from "@/lib/clsx";
import { navigation } from "@/lib/navigation";

export function Navigation({
  className,
  onLinkClick,
  activePath,
}: {
  className?: string;
  onLinkClick?: React.MouseEventHandler<HTMLAnchorElement>;
  activePath?: string;
}) {
  return (
    <nav className={clsx("text-base lg:text-sm", className)}>
      <ul className="space-y-9">
        {navigation.map((section) => (
          <li key={section.title}>
            <h2 className="font-display font-medium text-slate-900 dark:text-white">
              {section.title}
            </h2>
            <ul className="mt-2 space-y-2 border-l-2 border-slate-100 lg:mt-4 lg:space-y-4 lg:border-slate-200 dark:border-slate-800">
              {section.links.map((link) => (
                <li key={link.href} className="relative">
                  <Link
                    href={link.href}
                    onClick={onLinkClick}
                    className={clsx(
                      "block w-full pl-3.5 before:pointer-events-none before:absolute before:top-1/2 before:-left-1 before:h-1.5 before:w-1.5 before:-translate-y-1/2 before:rounded-full",
                      link.href === activePath
                        ? "font-semibold text-sky-700 before:bg-sky-700"
                        : "text-slate-500 before:hidden before:bg-slate-300 hover:text-slate-600 hover:before:block dark:text-slate-400 dark:before:bg-slate-700 dark:hover:text-slate-300",
                    )}
                  >
                    {link.title}
                  </Link>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
      {/* A new document keeps analytics from the last page out of the tools. */}
      <a
        href="/tools"
        onClick={onLinkClick}
        className="mt-9 block font-display font-medium text-emerald-800 hover:underline lg:hidden"
      >
        Free GIS &amp; survey tools
      </a>
      <p className="mt-9 text-xs text-slate-400 dark:text-slate-500">
        &copy; {new Date().getFullYear()} Canvis Software LLC
      </p>
    </nav>
  );
}
