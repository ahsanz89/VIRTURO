"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/field";

export function ProfileForm({ displayName }: { displayName: string }) {
  const [name, setName] = useState(displayName);
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const router = useRouter();
  return (
    <form className="flex items-end gap-3" onSubmit={async (e) => {
      e.preventDefault(); setState("saving");
      const res = await fetch("/api/v1/me", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ displayName: name }) });
      setState(res.ok ? "saved" : "error"); if (res.ok) router.refresh();
    }}>
      <div className="flex-1"><Label htmlFor="dn">Display name</Label><Input id="dn" value={name} onChange={(e) => { setName(e.target.value); setState("idle"); }} maxLength={60} required /></div>
      <Button type="submit" disabled={state === "saving"}>{state === "saved" ? "Saved" : "Save"}</Button>
      {state === "error" && <p role="alert" className="text-sm text-danger">Couldn’t save.</p>}
    </form>
  );
}
