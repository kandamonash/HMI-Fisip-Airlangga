import { OFFICIAL_LOGO_URL, OFFICIAL_ORG_NAME } from '@/src/constants/branding';

interface OfficialLogoProps {
  src?: string | null;
  size?: number;
  className?: string;
  decorative?: boolean;
}

export function OfficialLogo({
  src,
  size = 44,
  className = '',
  decorative = false,
}: OfficialLogoProps) {
  const logoSrc = src || OFFICIAL_LOGO_URL;

  return (
    <img
      src={logoSrc}
      alt={decorative ? '' : `Lambang resmi ${OFFICIAL_ORG_NAME}`}
      aria-hidden={decorative ? 'true' : undefined}
      width={size}
      height={size}
      className={`object-contain shrink-0 select-none ${className}`}
      style={{ width: size, height: size }}
    />
  );
}
