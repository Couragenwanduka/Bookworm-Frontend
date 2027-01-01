/** The Bookworm mark: four quarter circles, redrawn from the 2023 logo. */
export const LogoMark = ({ size = 26, className }: { size?: number; className?: string }) => (
  <svg width={size} height={size} viewBox="0 0 40 40" className={className} aria-hidden>
    <g fill="currentColor">
      <path d="M19 19H0A19 19 0 0 1 19 0Z" />
      <path d="M21 0H40A19 19 0 0 1 21 19Z" />
      <path d="M19 21V40A19 19 0 0 1 0 21Z" />
      <path d="M21 40V21A19 19 0 0 1 40 40Z" />
    </g>
  </svg>
);

export default LogoMark;
