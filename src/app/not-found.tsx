import Link from "next/link";
import { VehicleArt } from "@/components/vehicle/vehicle-art";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center px-5 text-center">
      <div className="max-w-lg">
        <VehicleArt bodyStyle="classic" paint="#4a4f57" className="mx-auto aspect-[16/9] w-full max-w-md opacity-80" idPrefix="nf" />
        <h1 className="mt-6 font-display text-4xl font-semibold">Wrong turn.</h1>
        <p className="mt-3 text-titanium">This page doesn’t exist, or it isn’t shared with you.</p>
        <Link href="/" className="mt-8 inline-flex h-11 items-center rounded-full bg-champagne px-6 text-sm font-medium text-midnight">Back to VIRTURO</Link>
      </div>
    </main>
  );
}
