import { ArrowUpRightIcon } from "@heroicons/react/20/solid";
import Image from "next/image";

export function Profile({
  src,
  imageTransform,
  href,
  children,
}: {
  src: string;
  imageTransform?: string;
  href: string;
  children: React.ReactNode;
}) {
  return (
    <a
      href={href}
      title="View LinkedIn profile"
      className="group flex items-center gap-4 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-600 sm:flex-col sm:text-center"
    >
      <div className="relative shrink-0">
        <div className="size-20 overflow-hidden rounded-full sm:size-28">
          <Image
            src={src}
            alt=""
            width={imageTransform ? 300 : 112}
            height={imageTransform ? 300 : 112}
            className="size-full object-cover"
            style={{ transform: imageTransform }}
          />
        </div>
        <ArrowUpRightIcon className="absolute right-0 bottom-0 size-6 rounded-full bg-sky-700 p-1 text-white ring-2 ring-white transition-colors group-hover:bg-sky-900" />
      </div>
      <div className="text-sm leading-5 text-slate-600 [&_strong]:font-display [&_strong]:text-base [&_strong]:font-normal [&_strong]:text-slate-900 group-hover:[&_strong]:text-sky-700">
        {children}
        <span className="sr-only">LinkedIn profile</span>
      </div>
    </a>
  );
}
