import type { Metadata } from "next";
import Notebook, { NotebookFootnote } from "@/components/notebook";

export const metadata: Metadata = { title: "My notebook" };

const NotebookPage = () => (
  <>
    <Notebook />
    <NotebookFootnote />
  </>
);

export default NotebookPage;
