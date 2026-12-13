import { useState } from 'react';
import { Layers } from 'lucide-react';

interface ProductImageProps {
  src?: string | null;
  alt: string;
  aspectClass?: string;
  className?: string;
  priority?: boolean;
}

function isSafeImageSrc(value?: string | null): value is string {
  if (!value) return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function ProductImage({
  src,
  alt,
  aspectClass = 'aspect-[4/3]',
  className = '',
  priority = false,
}: ProductImageProps) {
  const [failed, setFailed] = useState(false);

  const hasValidSrc = isSafeImageSrc(src) && !failed;

  return (
    <div
      className={`relative overflow-hidden bg-[#101524] ${aspectClass} ${className}`}
    >
      {hasValidSrc ? (
        <img
          src={src!}
          alt={alt}
          loading={priority ? 'eager' : 'lazy'}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#141B30] via-[#101524] to-[#1A1333] px-4 text-center">
          <Layers className="h-8 w-8 text-indigo-400/70" aria-hidden="true" />
          <span className="max-w-[180px] truncate text-xs font-medium text-slate-400">
            {alt}
          </span>
        </div>
      )}
    </div>
  );
}
