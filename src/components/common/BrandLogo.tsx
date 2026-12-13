interface BrandLogoProps {
  compact?: boolean;
}

export function BrandLogo({ compact = false }: BrandLogoProps) {
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none">
      <svg
        width="28"
        height="28"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <defs>
          <linearGradient id="buraqflow-mark" x1="3" y1="3" x2="29" y2="29" gradientUnits="userSpaceOnUse">
            <stop stopColor="#4F46E5" />
            <stop offset="1" stopColor="#7C3AED" />
          </linearGradient>
        </defs>
        <rect width="32" height="32" rx="8" fill="url(#buraqflow-mark)" />
        <path
          d="M9 11.5L17.5 8L15.2 14.5H23L14.5 24L16.8 17.5H9V11.5Z"
          fill="#FFFFFF"
          fillOpacity="0.96"
        />
      </svg>
      {!compact && (
        <span className="text-[18px] font-bold tracking-tight text-white font-[var(--font-display)]">
          Buraq<span className="text-indigo-400">Flow</span>
        </span>
      )}
    </span>
  );
}
