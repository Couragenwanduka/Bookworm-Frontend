"use client";

import type { ReactNode } from "react";
import { useReaderPrefs } from "@/lib/reading-size";
import Pager from "./pager";

/** Shows the chapter as turnable pages or one long scroll, as the reader chose. */
const ReaderBody = ({ children, prevHref, nextHref }: { children: ReactNode; prevHref: string | null; nextHref: string | null }) => {
  const { layout } = useReaderPrefs();
  if (layout === "scroll") return <>{children}</>;
  return (
    <Pager prevHref={prevHref} nextHref={nextHref}>
      {children}
    </Pager>
  );
};

export default ReaderBody;
