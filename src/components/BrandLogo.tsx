import type { CSSProperties } from 'react';

export interface BrandLogoProps {
  className?: string;
  style?: CSSProperties;
  alt?: string;
  loading?: 'eager' | 'lazy';
}

export function BrandLogo({
  className,
  style,
  alt = 'Hikki Pikki Adiwasi Hair Oil official logo',
  loading = 'lazy',
}: BrandLogoProps) {
  return (
    <img
      src="/assets/logo.jpg"
      alt={alt}
      loading={loading}
      decoding="async"
      className={className}
      style={{
        display: 'block',
        aspectRatio: '1 / 1',
        objectFit: 'contain',
        ...style,
      }}
    />
  );
}
