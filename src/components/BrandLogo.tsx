import React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

interface BrandLogoProps {
  size?: "sm" | "md" | "lg";
  showTagline?: boolean;
  href?: string;
  className?: string;
}

export function BrandLogo({
  size = "md",
  showTagline = false,
  href,
  className,
}: BrandLogoProps) {
  const iconSize = size === "sm" ? 32 : size === "lg" ? 48 : 38;
  const textClass =
    size === "sm" ? "text-lg" : size === "lg" ? "text-2xl" : "text-xl";

  const content = (
    <span className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0 drop-shadow-[0_6px_18px_rgba(236,72,153,0.42)]"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="cc-badge" x1="6" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ec4899" />
            <stop offset="52%" stopColor="#a855f7" />
            <stop offset="100%" stopColor="#6366f1" />
          </linearGradient>
          <linearGradient id="cc-arrow" x1="16" y1="48" x2="50" y2="14" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#fde68a" />
            <stop offset="100%" stopColor="#ffffff" />
          </linearGradient>
        </defs>
        <rect x="2" y="2" width="60" height="60" rx="18" fill="url(#cc-badge)" />
        <rect
          x="3"
          y="3"
          width="58"
          height="58"
          rx="17"
          stroke="white"
          strokeOpacity="0.28"
          strokeWidth="1.5"
        />
        {/* Stylized heart */}
        <path
          d="M32 46.8C32 46.8 16.5 37.6 16.5 26.2C16.5 21 20.5 17 25.3 17C28.4 17 30.8 18.7 32 21.1C33.2 18.7 35.6 17 38.7 17C43.5 17 47.5 21 47.5 26.2C47.5 37.6 32 46.8 32 46.8Z"
          fill="white"
          fillOpacity="0.96"
        />
        {/* Minimalist Cupid arrow piercing heart */}
        <path
          d="M14.5 46L48 16"
          stroke="url(#cc-arrow)"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          d="M41.5 15.2L49.2 14.8L47.5 22.3"
          stroke="url(#cc-arrow)"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Sparkle */}
        <circle cx="49" cy="46" r="2.2" fill="#fde68a" />
        <circle cx="15" cy="17" r="1.8" fill="#fbcfe8" />
      </svg>
      <span className="flex flex-col leading-none">
        <span className={cn("font-display font-extrabold tracking-tight text-white", textClass)}>
          Campus <span className="cupid-gradient-text">Cupid</span>
        </span>
        {showTagline && (
          <span className="mt-1 text-[11px] font-medium tracking-wide text-purple-200/75">
            Find Your Connection.
          </span>
        )}
      </span>
    </span>
  );

  if (href) {
    return (
      <Link href={href} className="inline-flex items-center focus:outline-none">
        {content}
      </Link>
    );
  }
  return content;
}
