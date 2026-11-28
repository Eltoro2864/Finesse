import { createFileRoute, redirect } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { removeMember } from "@/lib/admin.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, Loading, PageHeader, Pill } from "@/components/finesse/ui";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { OwnerContent, OwnerSettings } from "@/components/finesse/OwnerContent";
import { useMe } from "@/lib/data";

export const Route = createFileRoute("/_authenticated/admin")({
  beforeLoad: async () => {
    const { data } = await supabase.rpc("is_owner");
    if (!data) throw redirect({ to: "/home" });
  },
  head: () => ({ meta: [{ title: "Owner dashboard — FINESSE" }, { name: "description", content: "Manage members and invitations." }, { property: "og:title", content: "Owner dashboard — FINESSE" }, { property: "og:description", content: "Manage members and invitations." }] }),
  component: Admin,
});

function Admin() {
  const users = useQuery({ queryKey: ["admin-users"], queryFn: async () => (await supabase.from("profiles").select("*").order("created_at")).data ?? [] });
  const invites = useQuery({ queryKey: ["admin-invites"], queryFn: async () => (await supabase.from("invitations").select("*").order("created_at", { ascending: false })).data ?? [] });
  const remove = useServerFn(removeMember);
  const [email, setEmail] = useState("");
  const [search, setSearch] = useState("");
  const me = useMe();
  const refresh = () => { users.refetch(); invites.refetch(); };
  if (users.isLoading) return <Loading />;

  async function invite(e: React.FormEvent) {
    e.preventDefault();
    const { error } = await supabase.from("invitations").insert({ email: email.trim().toLowerCase() });
    if (error) return toast.error(error.message);
    const link = `${window.location.origin}/auth?mode=signup&email=${encodeURIComponent(email.trim())}`;
    navigator.clipboard?.writeText(link).catch(() => {});
    toast.success("Invitation created — sign-up link copied to share");
    setEmail(""); refresh();
  }
  async function setStatus(id: string, status: "active" | "deactivated") {
    const { error } = await supabase.from("profiles").update({ status }).eq("id", id);
    if (error) return toast.error(error.message);
    refresh();
  }

  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Owner only" title="Owner dashboard" />
      <Tabs defaultValue="members"><TabsList className="mb-5 w-full"><TabsTrigger value="members" className="flex-1">Members</TabsTrigger><TabsTrigger value="content" className="flex-1">Content</TabsTrigger><TabsTrigger value="settings" className="flex-1">Settings</TabsTrigger></TabsList>
      <TabsContent value="members" className="space-y-5">
      <Card>
        <h3 className="font-semibold">Invite someone</h3>
        <form onSubmit={invite} className="mt-3 flex gap-2"><Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" /><Button type="submit">Invite</Button></form>
        <ul className="mt-4 divide-y">{(invites.data ?? []).map((i) => (
          <li key={i.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm"><span className="break-all">{i.email}</span><span className="flex items-center gap-2"><Pill tone={i.status === "accepted" ? "success" : "muted"}>{i.status}</Pill>{i.status === "pending" && <Button size="sm" variant="ghost" onClick={async () => { const result = await supabase.from("invitations").update({ status: "revoked" }).eq("id", i.id); if (result.error) return toast.error(result.error.message); refresh(); }}>Revoke</Button>}</span></li>
        ))}</ul>
      </Card>
      <Card>
        <h3 className="font-semibold">Members</h3>
        <Input aria-label="Search members" placeholder="Search members" className="mt-3" value={search} onChange={(e) => setSearch(e.target.value)} />
        <ul className="mt-3 divide-y">{(users.data ?? []).filter((u) => `${u.display_name ?? ""} ${u.email}`.toLowerCase().includes(search.toLowerCase())).map((u) => (
          <li key={u.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
            <span className="min-w-0 break-all"><span className="block text-sm font-medium">{u.display_name}</span><span className="text-xs text-muted-foreground">{u.email}</span></span>
            <span className="flex items-center gap-2">
              <Pill tone={u.status === "active" ? "success" : "muted"}>{u.status}</Pill>
              {u.id !== me.data?.user.id && <>{u.status !== "active" && <Button size="sm" onClick={() => setStatus(u.id, "active")}>Approve</Button>}
              {u.status === "active" && <Button size="sm" variant="ghost" onClick={() => setStatus(u.id, "deactivated")}>Deactivate</Button>}
              <Button size="sm" variant="ghost" className="text-destructive" onClick={async () => { if (!confirm(`Remove ${u.email} permanently?`)) return; try { await remove({ data: { userId: u.id } }); toast.success("Removed"); refresh(); } catch (e) { toast.error(e instanceof Error ? e.message : "Failed"); } }}>Remove</Button></>}
            </span>
          </li>
        ))}</ul>
      </Card>
      </TabsContent><TabsContent value="content"><OwnerContent /></TabsContent><TabsContent value="settings"><OwnerSettings /></TabsContent></Tabs>
    </div>
  );
}
