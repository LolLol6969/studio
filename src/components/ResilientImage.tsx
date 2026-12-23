import { useState } from 'react';
import { Leaf } from 'lucide-react';

interface ResilientImageProps {
  src: string;
  alt: string;
  className?: string;
  accentHex?: string;
}

export function ResilientImage({ src, alt, className = '', accentHex = '#234232' }: ResilientImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#EAE5DA] text-[#5C564C] p-6 text-center ${className}`}
        style={{ backgroundImage: `radial-gradient(circle at 30% 25%, ${accentHex}18, transparent 65%)` }}
      >
        <Leaf className="w-8 h-8 opacity-60 mb-2" strokeWidth={1.3} />
        <span className="font-serif text-lg tracking-wide text-[#1C1B18]">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
