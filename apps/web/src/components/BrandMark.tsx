export function BrandMark({ size = 32 }: { size?: number }) {
  return (
    <svg className="brand-svg" width={size} height={size} viewBox="0 0 256 256" aria-hidden>
      <rect width="256" height="256" rx="56" fill="#4FC3DA" />
      <g transform="translate(27 24) scale(.79)">
        <path d="M128 30H202C214 30 222 38 222 50V112C222 168 190 214 128 236C66 214 34 168 34 112V50C34 38 42 30 54 30Z" fill="#06222A" />
        <rect x="78" y="78" width="76" height="22" rx="5" fill="#CFEFF6" />
        <rect x="70" y="116" width="116" height="22" rx="5" fill="#F0654F" />
        <rect x="78" y="154" width="60" height="22" rx="5" fill="#CFEFF6" />
      </g>
    </svg>
  );
}
