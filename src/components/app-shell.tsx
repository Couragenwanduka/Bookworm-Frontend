import type { ReactNode } from "react";
import TopNav from "./top-nav";

/** The signed-in library: a slim bar of rooms across the top, warm paper for the page. */
const AppShell = ({ children }: { children: ReactNode }) => (
  <div className="shell grain">
    <TopNav />
    <main className="shell-main">{children}</main>
  </div>
);

export default AppShell;
