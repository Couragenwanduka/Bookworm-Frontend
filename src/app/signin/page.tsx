import type { Metadata } from "next";
import AuthForm from "@/components/auth-form";
import TopBar from "@/components/top-bar";

export const metadata: Metadata = { title: "Sign in" };

const Page = () => (
  <>
    <TopBar hideAccount />
    <main className="flex-1 grid place-items-center px-4 py-10">
      <div className="w-full max-w-md">
        <AuthForm mode="signin" />
      </div>
    </main>
  </>
);

export default Page;
