import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Bell } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useInvalidate, useMe } from "@/lib/data";
import { WEEKDAYS } from "@/lib/dates";
import { askPermission, notify, permissionState } from "@/lib/notifications";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Card, Loading, PageHeader } from "@/components/finesse/ui";
import { cn } from "@/lib/utils";
import { BuddiesCard, InstallCard } from "@/components/finesse/Community";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({ meta: [{ title: "Settings — FINESSE" }, { name: "description", content: "Preferences, reminders and account." }, { property: "og:title", content: "Settings — FINESSE" }, { property: "og:description", content: "Preferences, reminders and account." }] }),
  component: SettingsPage,
});

function SettingsPage() {
  const me = useMe();
  const invalidate = useInvalidate();
  const p = me.data?.profile;
  const [perm, setPerm] = useState<string>("default");
  const [pw, setPw] = useState({ current: "", next: "" });
  useEffect(() => setPerm(permissionState()), []);
  if (!p) return <Loading />;

  async function save(patch: any) {
    const { error } = await supabase.from("profiles").update(patch).eq("id", p!.id);
    if (error) return toast.error(error.message);
    await invalidate("me");
    toast.success("Saved");
  }
  async function toggleNotifications(on: boolean) {
    if (on) {
      const r = await askPermission();
      setPerm(r);
      if (r !== "granted") {
        toast.message(r === "unsupported" ? "This browser doesn't support notifications." : "Notifications are blocked. You can allow them later in your browser settings.");
        return;
      }
      notify("Reminders on", "FINESSE will remind you on training days.");
    }
    save({ notifications_enabled: on });
  }
  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    const { error } = await supabase.auth.updateUser({ password: pw.next, current_password: pw.current } as { password: string });
    if (error) return toast.error(error.message);
    setPw({ current: "", next: "" });
    toast.success("Password changed");
  }

  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Account" title="Settings" />
      <Card>
        <h3 className="font-semibold">Profile</h3>
        <div className="mt-4 space-y-1.5"><Label>Display name</Label><Input defaultValue={p.display_name ?? ""} onBlur={(e) => e.target.value !== p.display_name && save({ display_name: e.target.value })} /></div>
        <p className="mt-3 text-xs text-muted-foreground">Email: {p.email}</p>
      </Card>
      <Card>
        <h3 className="font-semibold">Schedule preferences</h3>
        <p className="mt-1 text-sm text-muted-foreground">Default training days used when you activate a plan or re-plan.</p>
        <div className="mt-4 flex flex-wrap gap-1.5">
          {WEEKDAYS.map((d, i) => {
            const on = p.workout_days.includes(i);
            return <button key={d} onClick={() => save({ workout_days: on ? p.workout_days.filter((x) => x !== i) : [...p.workout_days, i].sort() })} className={cn("h-10 w-12 rounded-full border text-sm font-medium", on ? "border-primary bg-primary text-primary-foreground" : "hover:bg-muted")}>{d}</button>;
          })}
        </div>
      </Card>
      <Card>
        <div className="flex items-center justify-between gap-4">
          <div><h3 className="flex items-center gap-2 font-semibold"><Bell className="size-4" />Workout reminders</h3><p className="mt-1 text-sm text-muted-foreground">Optional. Your browser will ask once — we won't ask again if you decline.</p></div>
          <Switch checked={p.notifications_enabled && perm === "granted"} onCheckedChange={toggleNotifications} />
        </div>
        {perm === "denied" && <p className="mt-3 text-xs text-muted-foreground">Notifications are blocked in this browser. Allow them in your browser's site settings if you change your mind.</p>}
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div className="space-y-1.5"><Label>Reminder time</Label><Input type="time" defaultValue={p.reminder_time.slice(0, 5)} onBlur={(e) => e.target.value && save({ reminder_time: e.target.value })} /></div>
          <label className="flex items-center justify-between rounded-xl border p-3 text-sm"><span>Challenge reminders</span><Switch checked={p.challenge_reminders} onCheckedChange={(v) => save({ challenge_reminders: v })} /></label>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">Reminders appear while FINESSE is open in a tab or installed app.</p>
      </Card>
      <Card>
        <label className="flex items-center justify-between gap-4">
          <span className="min-w-0"><span className="block font-semibold">Quiet Mode</span><span className="mt-1 block text-sm text-muted-foreground">Hide levels, XP, streak and badges for a simple, distraction-free log.</span></span>
          <Switch aria-label="Quiet Mode" checked={!!p.quiet_mode} onCheckedChange={(v) => save({ quiet_mode: v })} />
        </label>
      </Card>
      <BuddiesCard />
      <InstallCard />
      <Card>
        <h3 className="font-semibold">Change password</h3>
        <form onSubmit={changePassword} className="mt-4 grid gap-3 md:grid-cols-3">
          <Input type="password" placeholder="Current password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} required />
          <Input type="password" placeholder="New password" minLength={8} value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} required />
          <Button type="submit" variant="outline">Update password</Button>
        </form>
      </Card>
    </div>
  );
}
