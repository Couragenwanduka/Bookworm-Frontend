import type { Metadata } from "next";
import { Suspense } from "react";
import AuthForm from "@/components/auth-form";
import TopBar from "@/components/top-bar";

export const metadata: Metadata = { title: "Create an account" };

const Page = () => (
  <>
    <TopBar hideAccount />
    <main className="flex-1 grid place-items-center px-4 py-10">
      <div className="w-full max-w-md">
        <Suspense fallback={null}>
          <AuthForm mode="signup" />
        </Suspense>
      </div>
    </main>
  </>
);

export default Page;
