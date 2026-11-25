import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronRight, LogOut, Settings, Shield, LineChart } from "lucide-react";
import { useLogs, useMe } from "@/lib/data";
import { weekStreak } from "@/lib/achievements";
import { WEEKDAYS } from "@/lib/dates";
import { Button } from "@/components/ui/button";
import { Card, Loading, Pill, Stat } from "@/components/finesse/ui";
import { useSignOut } from "./route";

export const Route = createFileRoute("/_authenticated/profile")({
  head: () => ({ meta: [{ title: "Profile — FINESSE" }, { name: "description", content: "Your FINESSE account." }, { property: "og:title", content: "Profile — FINESSE" }, { property: "og:description", content: "Your FINESSE account." }] }),
  component: Profile,
});

function Profile() {
  const me = useMe();
  const logs = useLogs();
  const signOut = useSignOut();
  if (me.isLoading) return <Loading />;
  const p = me.data?.profile;
  return (
    <div className="space-y-5 animate-rise">
      <div className="flex items-center gap-4">
        <span className="flex size-16 items-center justify-center rounded-full bg-ink font-display text-2xl font-semibold text-ink-foreground">{(p?.display_name ?? "?").slice(0, 1).toUpperCase()}</span>
        <div><h1 className="text-2xl font-semibold">{p?.display_name}</h1><p className="text-sm text-muted-foreground">{p?.email}</p>{me.data?.isOwner && <Pill tone="accent">Owner</Pill>}</div>
      </div>
      <div className="grid grid-cols-3 gap-3">
        <Stat label="Workouts" value={logs.data?.length ?? 0} />
        <Stat label="Streak" value={weekStreak(logs.data ?? [])} sub="weeks" />
        <Stat label="Since" value={<span className="text-base">{p ? new Date(p.created_at).toLocaleDateString(undefined, { month: "short", year: "numeric" }) : ""}</span>} />
      </div>
      <Card>
        <p className="eyebrow">Training days</p>
        <p className="mt-2 text-sm">{(p?.workout_days ?? []).map((d) => WEEKDAYS[d]).join(" · ") || "Not set"}</p>
        <p className="eyebrow mt-4">Reminders</p>
        <p className="mt-2 text-sm">{p?.notifications_enabled ? `On · ${p.reminder_time.slice(0, 5)}` : "Off"}</p>
      </Card>
      <div className="card-surface divide-y overflow-hidden">
        {[
          { to: "/settings" as const, icon: Settings, l: "Settings & preferences" },
          { to: "/progress" as const, icon: LineChart, l: "Progress history" },
          ...(me.data?.isOwner ? [{ to: "/admin" as const, icon: Shield, l: "Owner dashboard" }] : []),
        ].map((i) => (
          <Link key={i.to} to={i.to} className="flex items-center gap-3 p-4 hover:bg-muted"><i.icon className="size-5 text-muted-foreground" /><span className="flex-1 text-sm font-medium">{i.l}</span><ChevronRight className="size-4 text-muted-foreground" /></Link>
        ))}
      </div>
      <Button variant="outline" className="w-full" onClick={signOut}><LogOut />Sign out</Button>
    </div>
  );
}
