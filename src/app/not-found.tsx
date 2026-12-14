import { Logo } from "@/components/Logo";

export default function NotFound() {
  return (
    <main className="flex-auto px-4 py-16">
      <div className="flex h-full flex-col items-center justify-center text-center">
        <Logo className="mb-8 h-8 w-auto" />
        <p className="font-display text-sm font-medium text-slate-900 dark:text-white">
          404
        </p>
        <h1 className="mt-3 font-display text-3xl tracking-tight text-slate-900 dark:text-white">
          Page not found
        </h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          Sorry, we couldn’t find the page you’re looking for.
        </p>
        <a
          href="/"
          className="mt-8 text-sm font-medium text-slate-900 dark:text-white"
        >
          Go back home
        </a>
      </div>
    </main>
  );
}
