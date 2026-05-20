"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function DashboardPage() {
  const router = useRouter();

  useEffect(() => {
    if (typeof window !== "undefined" && !localStorage.getItem("accessToken")) {
      router.push("/login");
    }
  }, [router]);

  return (
    <div className="flex h-full items-center justify-center text-gray-400">
      Select a workspace and project from the sidebar to get started.
    </div>
  );
}
