import { Suspense, type ReactNode } from "react";
import TopNav from "./top-nav";

/** The signed-in library: a slim bar of rooms across the top, warm paper for the page. */
const AppShell = ({ children }: { children: ReactNode }) => (
  <div className="shell grain">
    {/* The bar reads the URL to mark the current room, so it streams in on dynamic pages. */}
    <Suspense fallback={<div className="topnav wall" aria-hidden />}>
      <TopNav />
    </Suspense>
    <main className="shell-main">{children}</main>
  </div>
);

export default AppShell;
