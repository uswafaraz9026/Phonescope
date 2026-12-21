import { useState } from 'react';
import { Smartphone } from 'lucide-react';
import { safeImageUrl } from '../lib/format';

interface PhoneImageProps {
  src: string | null | undefined;
  alt: string;
  className?: string;
}

export function PhoneImage({ src, alt, className = 'h-full w-full object-cover' }: PhoneImageProps) {
  const [failed, setFailed] = useState(false);
  const valid = safeImageUrl(src);

  if (!valid || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 text-slate-400 ${className}`}
        role="img"
        aria-label={alt}
      >
        <Smartphone className="h-8 w-8 stroke-[1.5]" />
      </div>
    );
  }

  return (
    <img
      src={valid}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
      loading="lazy"
    />
  );
}
