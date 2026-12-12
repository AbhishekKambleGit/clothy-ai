import React from 'react';

export interface GarmentIllustrationProps {
  silhouette: 'formal-shirt' | 'linen-shirt' | 'tailored-trouser' | 'bandhgala-jacket' | 'silk-kurta';
  colorHex: string;
  secondaryHex?: string;
  label?: string;
  className?: string;
}

/**
 * Generates an inline SVG data URL for 2D editorial garment silhouettes and try-on composite previews.
 * Ensures 3:4 aspect ratio, crisp tailoring lines, and zero external watermarks.
 */
export function createGarmentSvgDataUrl(
  silhouette: GarmentIllustrationProps['silhouette'],
  colorHex: string,
  title: string,
  sku: string
): string {
  const strokeColor = colorHex.toLowerCase() === '#181615' || colorHex.toLowerCase() === '#1e2631' ? '#D6CFC2' : '#2C2623';
  let pathMarkup = '';

  if (silhouette === 'formal-shirt' || silhouette === 'linen-shirt') {
    pathMarkup = `
      <path d="M140 95 L185 75 L215 75 L260 95 L315 145 L285 265 L255 250 L255 410 L145 410 L145 250 L115 265 L85 145 Z" fill="${colorHex}" stroke="${strokeColor}" stroke-width="2.5"/>
      <path d="M170 75 L200 118 L230 75" fill="none" stroke="${strokeColor}" stroke-width="2"/>
      <path d="M162 78 L182 128 L200 112 L218 128 L238 78" fill="${colorHex}" stroke="${strokeColor}" stroke-width="2"/>
      <line x1="200" y1="118" x2="200" y2="410" stroke="${strokeColor}" stroke-width="1.5" stroke-dasharray="${silhouette === 'linen-shirt' ? '4 2' : 'none'}"/>
      <circle cx="200" cy="155" r="2.5" fill="${strokeColor}"/>
      <circle cx="200" cy="195" r="2.5" fill="${strokeColor}"/>
      <circle cx="200" cy="235" r="2.5" fill="${strokeColor}"/>
      <circle cx="200" cy="275" r="2.5" fill="${strokeColor}"/>
      <circle cx="200" cy="315" r="2.5" fill="${strokeColor}"/>
      <rect x="215" y="165" width="26" height="30" fill="none" stroke="${strokeColor}" stroke-width="1.4"/>
    `;
  } else if (silhouette === 'tailored-trouser') {
    pathMarkup = `
      <path d="M145 85 L255 85 L268 415 L212 415 L200 195 L188 415 L132 415 Z" fill="${colorHex}" stroke="${strokeColor}" stroke-width="2.5"/>
      <line x1="145" y1="105" x2="255" y2="105" stroke="${strokeColor}" stroke-width="2"/>
      <line x1="172" y1="105" x2="165" y2="395" stroke="${strokeColor}" stroke-width="1" stroke-dasharray="3 3"/>
      <line x1="228" y1="105" x2="235" y2="395" stroke="${strokeColor}" stroke-width="1" stroke-dasharray="3 3"/>
      <line x1="200" y1="85" x2="200" y2="165" stroke="${strokeColor}" stroke-width="1.5"/>
    `;
  } else if (silhouette === 'bandhgala-jacket') {
    pathMarkup = `
      <path d="M135 90 L178 72 L222 72 L265 90 L318 155 L290 305 L262 295 L262 415 L138 415 L138 295 L110 305 L82 155 Z" fill="${colorHex}" stroke="${strokeColor}" stroke-width="2.5"/>
      <path d="M175 72 Q200 84 225 72 L228 96 Q200 106 172 96 Z" fill="${colorHex}" stroke="${strokeColor}" stroke-width="2"/>
      <line x1="200" y1="100" x2="200" y2="415" stroke="${strokeColor}" stroke-width="2"/>
      <circle cx="200" cy="135" r="3.5" fill="#C9A96E"/>
      <circle cx="200" cy="175" r="3.5" fill="#C9A96E"/>
      <circle cx="200" cy="215" r="3.5" fill="#C9A96E"/>
      <circle cx="200" cy="255" r="3.5" fill="#C9A96E"/>
      <line x1="218" y1="150" x2="246" y2="150" stroke="#C9A96E" stroke-width="2.5"/>
    `;
  } else {
    // silk-kurta
    pathMarkup = `
      <path d="M138 88 L180 74 L220 74 L262 88 L312 148 L286 280 L258 270 L258 435 L142 435 L142 270 L114 280 L88 148 Z" fill="${colorHex}" stroke="${strokeColor}" stroke-width="2.5"/>
      <path d="M178 74 Q200 88 222 74" fill="none" stroke="#C9A96E" stroke-width="2.5"/>
      <rect x="193" y="84" width="14" height="105" fill="none" stroke="#C9A96E" stroke-width="1.8"/>
    `;
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 520" width="400" height="520">
    <rect width="400" height="520" fill="#F4EFE6"/>
    <rect x="16" y="16" width="368" height="488" fill="none" stroke="#E0D8C8" stroke-width="1"/>
    <text x="32" y="42" font-family="Georgia, serif" font-size="11" fill="#78716A" letter-spacing="2">CLOTHY STUDIO ARCHIVE</text>
    <text x="368" y="42" text-anchor="end" font-family="monospace" font-size="10" fill="#78716A">${sku}</text>
    ${pathMarkup}
    <text x="200" y="468" text-anchor="middle" font-family="Georgia, serif" font-size="15" fill="#181615">${title}</text>
    <text x="200" y="488" text-anchor="middle" font-family="sans-serif" font-size="10" fill="#78716A" letter-spacing="1.5">2D STUDIO SILHOUETTE • 3:4 RATIO</text>
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function createPersonPortraitSvgDataUrl(mode: 'source' | 'tryon-result', garmentColorHex = '#6E2638', garmentName = 'Tailored Formal Shirt'): string {
  const torsoFill = mode === 'tryon-result' ? garmentColorHex : '#D8D0C5';
  const strokeColor = '#2C2623';
  const badgeText = mode === 'tryon-result' ? `AI TRY-ON PREVIEW: ${garmentName.toUpperCase()}` : 'CUSTOMER SOURCE PHOTOGRAPH';

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 520" width="400" height="520">
    <rect width="400" height="520" fill="#EFEAE1"/>
    <rect x="14" y="14" width="372" height="492" fill="none" stroke="#D5CBB8" stroke-width="1"/>
    <circle cx="200" cy="118" r="42" fill="#E2C4A8" stroke="${strokeColor}" stroke-width="2"/>
    <path d="M168 102 Q200 72 232 102" fill="#2A2421"/>
    <rect x="184" y="156" width="32" height="26" fill="#E2C4A8"/>
    <path d="M115 205 L168 176 L232 176 L285 205 L312 375 L268 382 L255 265 L255 445 L145 445 L145 265 L132 382 L88 375 Z" fill="${torsoFill}" stroke="${strokeColor}" stroke-width="2.5"/>
    <path d="M168 176 L200 222 L232 176" fill="none" stroke="#FAF7F2" stroke-width="2"/>
    <line x1="200" y1="222" x2="200" y2="445" stroke="#FAF7F2" stroke-width="1.5" opacity="0.75"/>
    <rect x="24" y="460" width="352" height="32" rx="4" fill="#181615"/>
    <text x="200" y="480" text-anchor="middle" font-family="monospace" font-size="10" fill="#FAF7F2" letter-spacing="1.2">${badgeText}</text>
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const GarmentIllustration: React.FC<GarmentIllustrationProps> = ({
  silhouette,
  colorHex,
  label = 'Studio Garment',
  className = '',
}) => {
  const dataUrl = createGarmentSvgDataUrl(silhouette, colorHex, label, 'STUDIO-2D');
  return (
    <img
      src={dataUrl}
      alt={label}
      className={`aspect-garment w-full object-cover select-none ${className}`}
      loading="lazy"
    />
  );
};
