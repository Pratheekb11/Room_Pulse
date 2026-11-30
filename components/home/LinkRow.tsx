import Link from "next/link";
import type { ReactNode } from "react";

/** A link set on a hairline, its words on the left and a thin arrow on the right that steps forward on hover. */
export function LinkRow({ href, children, className = "" }: { href: string; children: ReactNode; className?: string }) {
  return (
    <Link href={href} className={`link-row flex items-center justify-between gap-4 border-t border-line py-4 text-ink transition-colors hover:border-ink-soft ${className}`}>
      <span>{children}</span>
      <svg aria-hidden viewBox="0 0 16 16" className="link-arrow h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round">
        <path d="M3 8h10M9 4l4 4-4 4" />
      </svg>
    </Link>
  );
}
