"use client";
import { useState } from "react";
import { Flag } from "lucide-react";
import { getBrowserClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";

export function ReportButton({ projectId }: { projectId: string }) {
  const [done, setDone] = useState(false);
  const report = async () => {
    const reason = prompt("Why are you reporting this design? (e.g. offensive, infringes my work)");
    if (!reason || reason.trim().length < 3) return;
    const supabase = getBrowserClient();
    const { data } = await supabase.auth.getUser();
    const { error } = await supabase.from("content_reports").insert({ project_id: projectId, reason: reason.trim().slice(0, 1000), reporter_id: data.user?.id });
    if (!error) setDone(true);
  };
  return <Button variant="ghost" onClick={report} disabled={done}><Flag className="size-4" />{done ? "Reported" : "Report"}</Button>;
}
