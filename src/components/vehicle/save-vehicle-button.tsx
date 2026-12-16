"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Bookmark, BookmarkCheck } from "lucide-react";
import { Button } from "@/components/ui/button";

export function SaveVehicleButton({ slug, initialSaved, signedIn }: { slug: string; initialSaved: boolean; signedIn: boolean }) {
  const [saved, setSaved] = useState(initialSaved);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  const toggle = async () => {
    if (!signedIn) return router.push(`/login?next=/vehicles/${slug}`);
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/v1/me/saved-vehicles`, { method: saved ? "DELETE" : "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ slug }) });
    setBusy(false);
    if (res.ok) setSaved(!saved);
    else setError("Couldn't update. Try again.");
  };
  return (
    <div>
      <Button variant="outline" size="lg" onClick={toggle} disabled={busy} aria-pressed={saved}>
        {saved ? <BookmarkCheck className="size-5 text-champagne" /> : <Bookmark className="size-5" />}{saved ? "Saved to Garage" : "Save"}
      </Button>
      {error && <p className="mt-2 text-xs text-danger" role="alert">{error}</p>}
    </div>
  );
}
