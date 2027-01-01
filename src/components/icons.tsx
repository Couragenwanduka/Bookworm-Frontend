// Bookworm's icon pack: library line icons on a 24px grid, drawn for this
// app. One stroke weight, round ends, currentColor, so they sit with the
// text around them. See them all at /icons.

import type { ReactNode, SVGProps } from "react";

const PATHS = {
  // Rooms of the app
  armchair: (
    <>
      <path d="M6 11V7.5A3.5 3.5 0 0 1 9.5 4h5A3.5 3.5 0 0 1 18 7.5V11" />
      <path d="M4 11a2 2 0 0 1 2 2v2h12v-2a2 2 0 1 1 4 0v3.5a2.5 2.5 0 0 1-2.5 2.5h-15A2.5 2.5 0 0 1 2 16.5V13a2 2 0 0 1 2-2Z" />
      <path d="M5.5 19v1.5M18.5 19v1.5" />
    </>
  ),
  stacks: (
    <>
      <path d="M3 9 12 4l9 5" />
      <path d="M3 9h18M5.5 9v8.5M10 9v8.5M14 9v8.5M18.5 9v8.5" />
      <path d="M3.5 17.5h17M2 20.5h20" />
    </>
  ),
  books: (
    <>
      <rect x="3.5" y="4" width="4.5" height="16" rx="1" />
      <rect x="8" y="6.5" width="4.5" height="13.5" rx="1" />
      <path d="m13.6 6.9 3.9-1 3.2 13.2-3.9 1Z" />
      <path d="M3.5 8h4.5M8 10h4.5M14.5 10.4l3.9-1" />
    </>
  ),
  bookcase: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <path d="M3 12h18" />
      <path d="M6.5 12V6.5M9 12V7.5M11.5 12V6M15 12l2.2-5.3" />
      <path d="M6.5 21v-5.5M9 21v-4.5M14.5 21v-6M17 21v-5" />
    </>
  ),
  notebook: (
    <>
      <rect x="5.5" y="3" width="14" height="18" rx="2" />
      <path d="M3.5 7.5h3.5M3.5 12h3.5M3.5 16.5h3.5" />
      <path d="M10.5 8h5.5M10.5 11.5h5.5M10.5 15h3" />
    </>
  ),
  upload: (
    <>
      <path d="M4 15.5V18a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2.5" />
      <path d="M12 15.5V4M7.5 8.5 12 4l4.5 4.5" />
    </>
  ),
  download: (
    <>
      <path d="M4 15.5V18a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2.5" />
      <path d="M12 4v11.5M7.5 11 12 15.5l4.5-4.5" />
    </>
  ),
  settings: (
    <>
      <path d="M4 6.5h9M17 6.5h3M4 12h3M11 12h9M4 17.5h11M19 17.5h1" />
      <circle cx="15" cy="6.5" r="2" />
      <circle cx="9" cy="12" r="2" />
      <circle cx="17" cy="17.5" r="2" />
    </>
  ),

  // Books and reading
  book: (
    <>
      <path d="M5 19.5v-15A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5Zm0 0A1.5 1.5 0 0 0 6.5 21H19" />
      <path d="M9 7h6" />
    </>
  ),
  "book-open": (
    <>
      <path d="M12 6.5C10 5 7 4.5 3.5 5v13.5C7 18 10 18.5 12 20c2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5Z" />
      <path d="M12 6.5V20" />
    </>
  ),
  bookmark: <path d="M6.5 3.5h11v17L12 16.8l-5.5 3.7Z" />,
  contents: (
    <>
      <path d="M9.5 6.5H20M9.5 12H20M9.5 17.5H20" />
      <path d="M4.5 6.5h.01M4.5 12h.01M4.5 17.5h.01" strokeWidth="2.6" />
    </>
  ),
  type: (
    <>
      <path d="m3 19 5-13 5 13M4.9 14.5h6.2" />
      <path d="M15.5 11.5h2.3a2.2 2.2 0 0 1 2.2 2.2V19M20 15.2h-2.8a1.9 1.9 0 0 0 0 3.8H20" />
    </>
  ),
  hourglass: (
    <>
      <path d="M6.5 3h11M6.5 21h11" />
      <path d="M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9s8 4 8 9" />
    </>
  ),
  spectacles: (
    <>
      <circle cx="6.5" cy="15" r="3.5" />
      <circle cx="17.5" cy="15" r="3.5" />
      <path d="M10 14.3c1.3-.9 2.7-.9 4 0M3.3 13.5 5 7.5M20.7 13.5 19 7.5" />
    </>
  ),

  // Notes and the companion
  highlighter: (
    <>
      <path d="m14 4.5 5.5 5.5-7.5 7.5L6.5 12Z" />
      <path d="m6.5 12-2 5.5 2 2 5.5-2" />
      <path d="M3 21h6" />
    </>
  ),
  quill: (
    <>
      <path d="M20 4c-6.5 0-11.5 4-13 10.5L6.5 17.5 9.5 17c6.5-1.5 10.5-6.5 10.5-13Z" />
      <path d="M4 20l5.5-5.5M11.5 12.5l3-3" />
    </>
  ),
  inkwell: (
    <>
      <path d="M5.5 13.5h13v5a2.5 2.5 0 0 1-2.5 2.5H8a2.5 2.5 0 0 1-2.5-2.5Z" />
      <path d="M9 13.5v-2h6v2M14 11.5 19.5 3" />
    </>
  ),
  tag: (
    <>
      <path d="M3.5 12V4.5a1 1 0 0 1 1-1H12l8.5 8.5-8.5 8.5Z" />
      <circle cx="8" cy="8" r="1.5" />
    </>
  ),
  sparkles: (
    <>
      <path d="M10.5 3c.5 4 2.2 5.7 6.2 6.2-4 .5-5.7 2.2-6.2 6.2-.5-4-2.2-5.7-6.2-6.2 4-.5 5.7-2.2 6.2-6.2Z" />
      <path d="M18 14.5c.2 1.6 1 2.4 2.5 2.5-1.5.2-2.3 1-2.5 2.5-.2-1.5-1-2.3-2.5-2.5 1.5-.1 2.3-.9 2.5-2.5Z" />
    </>
  ),
  ask: (
    <>
      <path d="M4 5h16v11H9.5L4 20Z" />
      <path d="M10 9.2a2 2 0 1 1 2.6 1.9c-.4.1-.6.5-.6.9v.4M12 14.3h.01" />
    </>
  ),

  // The library itself
  "library-card": (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M7 9.5h5.5M7 12.5h10M7 15.5h4" />
      <circle cx="16.5" cy="9.5" r="1.4" />
    </>
  ),
  catalogue: (
    <>
      <rect x="3" y="3.5" width="18" height="17" rx="2" />
      <path d="M3 12h18M10 7.5h4M10 16h4" />
    </>
  ),
  lamp: (
    <>
      <path d="M8 3.5h8l3 7H5Z" />
      <path d="M12 10.5V18M8 20.5h8M12 18v2.5" />
    </>
  ),
  candle: (
    <>
      <rect x="9" y="10.5" width="6" height="10.5" rx="1" />
      <path d="M12 3c1.6 1.9 2.2 3.1 2.2 4.2a2.2 2.2 0 0 1-4.4 0C9.8 6.1 10.4 4.9 12 3ZM12 9.4v1.1" />
    </>
  ),
  ladder: <path d="M7 3v18M17 3v18M7 7h10M7 11h10M7 15h10M7 19h10" />,
  plant: (
    <>
      <path d="M8 15h8l-1.2 6H9.2Z" />
      <path d="M12 15V9.5M12 11.5c-3 0-5-2-5-5 3 0 5 2 5 5ZM12 9.5c0-3 2-5 5-5 0 3-2 5-5 5Z" />
    </>
  ),
  calendar: (
    <>
      <rect x="3.5" y="5" width="17" height="15.5" rx="2" />
      <path d="M3.5 10h17M8 3v4M16 3v4" />
      <path d="M8 14h.01M12 14h.01M16 14h.01M8 17h.01M12 17h.01" strokeWidth="2.4" />
    </>
  ),

  // Everyday controls
  search: (
    <>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="m20 20-4.8-4.8" />
    </>
  ),
  moon: <path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a6.8 6.8 0 0 0 10.5 10.5Z" />,
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  "arrow-right": <path d="M5 12h14M13 6l6 6-6 6" />,
  "arrow-left": <path d="M19 12H5M11 6l-6 6 6 6" />,
  "chevron-right": <path d="m9.5 6 6 6-6 6" />,
  "chevron-left": <path d="m14.5 6-6 6 6 6" />,
  copy: (
    <>
      <rect x="8.5" y="8.5" width="12" height="12" rx="2" />
      <path d="M15.5 8.5V5.5a2 2 0 0 0-2-2h-8a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h3" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5.5M12 7.8h.01" />
    </>
  ),
  // Listening and sharing
  listen: (
    <>
      <path d="M4 9.5h3l4.5-4v13L7 14.5H4a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1Z" />
      <path d="M15.5 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11" />
    </>
  ),
  play: <path d="M8 5.5v13a.8.8 0 0 0 1.2.7l10.3-6.5a.8.8 0 0 0 0-1.4L9.2 4.8A.8.8 0 0 0 8 5.5Z" />,
  pause: <path d="M8.5 5v14M15.5 5v14" />,
  stop: <rect x="6" y="6" width="12" height="12" rx="2" />,
  share: (
    <>
      <path d="M12 15V3.5M7.5 8 12 3.5 16.5 8" />
      <path d="M8 11H6.5a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-6a2 2 0 0 0-2-2H16" />
    </>
  ),
  link: (
    <>
      <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" />
      <path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />
    </>
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3Z" />
    </>
  ),
  music: (
    <>
      <path d="M9 18V6l11-2v12" />
      <circle cx="6.5" cy="18" r="2.5" />
      <circle cx="17.5" cy="16" r="2.5" />
    </>
  ),
  rain: (
    <>
      <path d="M7 15a4 4 0 0 1-.6-7.96A5.5 5.5 0 0 1 17 8a3.5 3.5 0 0 1 .5 7H7Z" />
      <path d="M8 18l-1 2.5M12 18l-1 2.5M16 18l-1 2.5" />
    </>
  ),
  flame: <path d="M12 21c-3.9 0-6.5-2.6-6.5-6.2 0-3.3 2.4-5.4 3.6-8 .4 1.9 1.4 3 2.6 3.6C12 7.5 13 5 15.2 3c.3 3.6 3.3 5.9 3.3 10.4 0 4.6-2.7 7.6-6.5 7.6Z" />,
  cricket: (
    <>
      <path d="M12 21a9 9 0 1 1 0-18 7 7 0 0 0 0 18Z" />
      <path d="M17 6.5l.5-1.5M19.5 9.5l1.5-.5" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  target: (
    <>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="5" />
      <circle cx="12" cy="12" r="1.2" />
    </>
  ),
  expand: <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />,
  "sign-out": (
    <>
      <path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4" />
      <path d="M10 16l4-4-4-4M14 12H4" />
    </>
  ),
} satisfies Record<string, ReactNode>;

export type IconName = keyof typeof PATHS;

export const ICON_NAMES = Object.keys(PATHS) as IconName[];

type Props = Omit<SVGProps<SVGSVGElement>, "name"> & {
  name: IconName;
  size?: number;
  /** A label makes the icon meaningful to screen readers; without one it is decorative. */
  label?: string;
};

const Icon = ({ name, size = 20, label, strokeWidth = 1.75, ...rest }: Props) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={strokeWidth}
    strokeLinecap="round"
    strokeLinejoin="round"
    role={label ? "img" : undefined}
    aria-label={label}
    aria-hidden={label ? undefined : true}
    focusable="false"
    {...rest}
  >
    {PATHS[name]}
  </svg>
);

export default Icon;
