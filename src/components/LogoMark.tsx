/** Mesmo desenho do src/app/icon.svg. */
export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <rect width="48" height="48" rx="9" fill="#171717" />
      {[
        [6, 6],
        [28, 6],
        [6, 28],
      ].map(([x, y]) => (
        <g key={`${x}-${y}`}>
          <rect x={x} y={y} width="14" height="14" fill="#fff" />
          <rect x={x + 2} y={y + 2} width="10" height="10" fill="#171717" />
          <rect x={x + 4} y={y + 4} width="6" height="6" fill="#fff" />
        </g>
      ))}
      <rect x="30" y="30" width="6" height="6" fill="#fff" />
    </svg>
  );
}
