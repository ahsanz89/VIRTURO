import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthForm } from "@/components/auth/auth-form";
import { VehicleArt } from "@/components/vehicle/vehicle-art";

export const metadata: Metadata = { title: "Create account" };

export default function Page() {
  return (
    <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-16 lg:grid-cols-2">
      <Suspense><AuthForm mode="register" /></Suspense>
      <div className="hidden overflow-hidden rounded-[28px] border border-white/8 lg:block">
        <VehicleArt bodyStyle="supercar" paint="#1d4e89" className="aspect-[4/3]" idPrefix="auth" />
      </div>
    </div>
  );
}
