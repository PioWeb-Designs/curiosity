import { Suspense } from "react";
import CallProvider from "@/components/CallProvider";
import Sidebar from "@/components/Sidebar";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <CallProvider>
      <div className="min-h-screen bg-slate-50 text-slate-900 md:flex">
        <Suspense>
          <Sidebar />
        </Suspense>
        <main className="flex-1 p-4 pb-24 md:p-6">{children}</main>
      </div>
    </CallProvider>
  );
}