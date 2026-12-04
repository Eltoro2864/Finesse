import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Check, Download, MessageSquarePlus, UserPlus, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { CATEGORY_LABELS } from "@/lib/data";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Card, Pill } from "./ui";

function useRequests() {
  return useQuery({ queryKey: ["exercise-requests"], queryFn: async () => {
    const r = await supabase.from("exercise_requests").select("*").order("created_at", { ascending: false });
    if (r.error) throw new Error(r.error.message);
    return r.data;
  } });
}

export function ExerciseRequestButton() {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", category: "full_body", notes: "" });
  const qc = useQueryClient();
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const { data: u } = await supabase.auth.getUser();
    const r = await supabase.from("exercise_requests").insert({ ...form, name: form.name.trim(), user_id: u.user?.id });
    if (r.error) return toast.error(r.error.message);
    toast.success("Request sent to the owner");
    setForm({ name: "", category: "full_body", notes: "" }); setOpen(false);
    qc.invalidateQueries({ queryKey: ["exercise-requests"] });
  }
  return <>
    <Button variant="outline" onClick={() => setOpen(true)}><MessageSquarePlus />Request exercise</Button>
    <Dialog open={open} onOpenChange={setOpen}><DialogContent><DialogHeader><DialogTitle>Request an exercise</DialogTitle></DialogHeader>
      <p className="text-sm text-muted-foreground">Ask the owner to add an exercise to the FINESSE library for everyone.</p>
      <form onSubmit={submit} className="space-y-4">
        <label className="block space-y-1.5"><Label>Exercise name</Label><Input required minLength={2} maxLength={80} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
        <div className="space-y-1.5"><Label>Body area</Label><Select value={form.category} onValueChange={(category) => setForm({ ...form, category })}><SelectTrigger aria-label="Body area"><SelectValue /></SelectTrigger><SelectContent>{Object.entries(CATEGORY_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}</SelectContent></Select></div>
        <label className="block space-y-1.5"><Label>Notes (optional)</Label><Textarea maxLength={500} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="How it's done, or where you saw it" /></label>
        <Button type="submit" className="w-full">Send request</Button>
      </form>
      <MyRequests />
    </DialogContent></Dialog>
  </>;
}

function MyRequests() {
  const reqs = useRequests();
  if (!reqs.data?.length) return null;
  return <div><h3 className="text-sm font-semibold">Your requests</h3><ul className="mt-2 divide-y text-sm">{reqs.data.map((r) => <li key={r.id} className="flex items-center justify-between gap-2 py-2"><span className="min-w-0 truncate">{r.name}</span><Pill tone={r.status === "approved" ? "success" : "muted"}>{r.status}</Pill></li>)}</ul></div>;
}

export function OwnerRequests() {
  const reqs = useRequests();
  const qc = useQueryClient();
  const pending = (reqs.data ?? []).filter((r) => r.status === "pending");
  async function review(id: string, approve: boolean) {
    const r = await supabase.rpc("review_exercise_request", { _id: id, _approve: approve });
    if (r.error) return toast.error(r.error.message);
    toast.success(approve ? "Added to the library" : "Request declined");
    qc.invalidateQueries({ queryKey: ["exercise-requests"] }); qc.invalidateQueries({ queryKey: ["exercises"] });
  }
  return <section><h2 className="text-lg font-semibold">Exercise requests</h2>
    {pending.length === 0 ? <p className="mt-3 text-sm text-muted-foreground">No requests waiting.</p> : <ul className="mt-3 divide-y">{pending.map((r) => <li key={r.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3">
      <div className="min-w-0"><p className="font-medium">{r.name}</p><p className="text-xs text-muted-foreground">{CATEGORY_LABELS[r.category] ?? r.category}{r.notes ? ` · ${r.notes}` : ""}</p></div>
      <div className="flex gap-1"><Button size="sm" onClick={() => review(r.id, true)}><Check />Approve</Button><Button size="sm" variant="ghost" aria-label={`Decline ${r.name}`} onClick={() => review(r.id, false)}><X /></Button></div>
    </li>)}</ul>}
  </section>;
}

export function BuddiesCard() {
  const qc = useQueryClient();
  const [email, setEmail] = useState("");
  const buddies = useQuery({ queryKey: ["buddies"], queryFn: async () => {
    const r = await supabase.rpc("my_buddies");
    if (r.error) throw new Error(r.error.message);
    return r.data;
  } });
  const refresh = () => qc.invalidateQueries({ queryKey: ["buddies"] });
  async function send(e: React.FormEvent) {
    e.preventDefault();
    const r = await supabase.rpc("send_buddy_request", { _email: email });
    if (r.error) return toast.error(r.error.message);
    toast.success("If that person is a FINESSE member, they'll see your request.");
    setEmail(""); refresh();
  }
  async function act(id: string, accept: boolean) {
    const r = accept ? await supabase.rpc("accept_buddy_request", { _id: id }) : await supabase.from("buddies").delete().eq("id", id);
    if (r.error) return toast.error(r.error.message);
    refresh();
  }
  return <Card>
    <h3 className="flex items-center gap-2 font-semibold"><UserPlus className="size-4" />Workout buddies</h3>
    <p className="mt-1 text-sm text-muted-foreground">Optional. Buddies see only your name and how many workouts you did this week — nothing else.</p>
    <form onSubmit={send} className="mt-3 flex gap-2"><Input type="email" required aria-label="Buddy email" placeholder="friend@example.com" value={email} onChange={(e) => setEmail(e.target.value)} /><Button type="submit">Invite</Button></form>
    <ul className="mt-3 divide-y">{(buddies.data ?? []).map((b) => <li key={b.link_id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-2.5 text-sm">
      <span className="min-w-0 truncate">{b.display_name}{b.status === "accepted" ? <span className="text-muted-foreground"> · {b.workouts_this_week} this week</span> : <span className="text-muted-foreground"> · {b.incoming ? "wants to be buddies" : "invite sent"}</span>}</span>
      <span className="flex gap-1">{b.status === "pending" && b.incoming && <Button size="sm" onClick={() => act(b.link_id, true)}>Accept</Button>}<Button size="sm" variant="ghost" onClick={() => act(b.link_id, false)}>{b.status === "accepted" ? "Remove" : b.incoming ? "Decline" : "Cancel"}</Button></span>
    </li>)}</ul>
  </Card>;
}

type InstallEvent = Event & { prompt: () => Promise<void> };
export function InstallCard() {
  const [evt, setEvt] = useState<InstallEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [ios, setIos] = useState(false);
  useEffect(() => {
    setInstalled(window.matchMedia("(display-mode: standalone)").matches);
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent));
    const h = (e: Event) => { e.preventDefault(); setEvt(e as InstallEvent); };
    window.addEventListener("beforeinstallprompt", h);
    return () => window.removeEventListener("beforeinstallprompt", h);
  }, []);
  if (installed) return null;
  return <Card>
    <h3 className="flex items-center gap-2 font-semibold"><Download className="size-4" />Install FINESSE</h3>
    <p className="mt-1 text-sm text-muted-foreground">{ios ? "On iPhone: tap Share, then “Add to Home Screen”." : "Add FINESSE to your home screen for a full-screen app."}</p>
    {evt && <Button className="mt-3" onClick={async () => { await evt.prompt(); setEvt(null); }}>Install app</Button>}
  </Card>;
}
