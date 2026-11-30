import { createFileRoute, Link, Outlet, redirect, useLocation, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Bot, CalendarDays, Dumbbell, Home, LibraryBig, LineChart, LogOut, Shield, Trophy, UserRound, Layers } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useMe } from "@/lib/data";
import { Wordmark, LogoMark } from "@/components/finesse/Logo";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/finesse/ThemeToggle";
import { ReminderWatcher } from "@/components/finesse/ReminderWatcher";
import { TrainingWelcome } from "@/components/finesse/TrainingWelcome";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
  },
  component: Shell,
});

const NAV = [
  { to: "/home", label: "Home", icon: Home },
  { to: "/workouts", label: "Workouts", icon: Dumbbell },
  { to: "/plans", label: "Plans", icon: Layers },
  { to: "/calendar", label: "Calendar", icon: CalendarDays },
  { to: "/progress", label: "Progress", icon: LineChart },
  { to: "/library", label: "Library", icon: LibraryBig },
  { to: "/challenges", label: "Challenges", icon: Trophy },
  { to: "/coach", label: "FINESSE Bot", icon: Bot },
] as const;
const MOBILE = ["/home", "/workouts", "/plans", "/calendar", "/progress"];

export function useSignOut() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  return async () => {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  };
}

function Shell() {
  const me = useMe();
  const loc = useLocation();
  const signOut = useSignOut();
  const fullscreen = loc.pathname.startsWith("/play");

  if (me.isLoading) return <div className="flex min-h-screen items-center justify-center"><LogoMark className="size-10 animate-pulse" /></div>;
  const status = me.data?.profile?.status;
  if (status !== "active") {
    return (
      <div className="flex min-h-screen items-center justify-center px-6">
        <div className="max-w-sm text-center">
          <LogoMark className="mx-auto size-12" />
          <h1 className="mt-6 text-2xl font-semibold">{status === "deactivated" ? "Account deactivated" : "Account unavailable"}</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {status === "deactivated"
              ? "Your access to FINESSE has been paused by the owner."
              : "Your account couldn't be loaded. Please sign out and try again."}
          </p>
          <Button variant="outline" className="mt-6" onClick={signOut}>Sign out</Button>
        </div>
      </div>
    );
  }
  if (fullscreen) return <Outlet />;
  const isOwner = me.data?.isOwner;
  const active = (to: string) => loc.pathname === to || loc.pathname.startsWith(to + "/");

  return (
    <div className="min-h-screen md:pl-64">
      <ReminderWatcher />
      {me.data?.user.id && <TrainingWelcome key={me.data.user.id} userId={me.data.user.id} />}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-sidebar p-5 text-sidebar-foreground md:flex">
        <Link to="/home" className="px-2 py-1"><Wordmark inverted /></Link>
        <nav className="mt-10 flex flex-1 flex-col gap-1">
          {NAV.map((n) => (
            <Link key={n.to} to={n.to} className={cn("flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors", active(n.to) ? "bg-sidebar-accent text-sidebar-accent-foreground" : "text-ink-muted hover:text-sidebar-foreground")}>
              <n.icon className={cn("size-[18px]", active(n.to) && "text-sidebar-primary")} />{n.label}
            </Link>
          ))}
          {isOwner && (
            <Link to="/admin" className={cn("mt-4 flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium", active("/admin") ? "bg-sidebar-accent text-sidebar-accent-foreground" : "text-ink-muted hover:text-sidebar-foreground")}>
              <Shield className="size-[18px]" />Owner dashboard
            </Link>
          )}
        </nav>
        <div className="border-t border-sidebar-border pt-4">
          <Link to="/profile" className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm hover:bg-sidebar-accent">
            <span className="flex size-8 items-center justify-center rounded-full bg-sidebar-accent font-semibold">{(me.data?.profile?.display_name ?? "?").slice(0, 1).toUpperCase()}</span>
            <span className="min-w-0 flex-1 truncate">{me.data?.profile?.display_name}</span>
          </Link>
          <ThemeToggle label className="mt-1 flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm text-ink-muted hover:text-sidebar-foreground" />
          <button onClick={signOut} className="mt-1 flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm text-ink-muted hover:text-sidebar-foreground"><LogOut className="size-4" />Sign out</button>
        </div>
      </aside>

      <header className="sticky top-0 z-20 flex items-center justify-between border-b bg-background/85 px-5 py-3 backdrop-blur md:hidden">
        <Link to="/home"><Wordmark /></Link>
        <div className="flex items-center gap-1">
          <Link to="/library" aria-label="Library" className="flex size-10 items-center justify-center rounded-full hover:bg-muted"><LibraryBig className="size-5" /></Link>
          <Link to="/coach" aria-label="FINESSE Bot" className="flex size-10 items-center justify-center rounded-full hover:bg-muted"><Bot className="size-5" /></Link>
          <Link to="/challenges" aria-label="Challenges" className="flex size-10 items-center justify-center rounded-full hover:bg-muted"><Trophy className="size-5" /></Link>
          <ThemeToggle />
          <Link to="/profile" aria-label="Profile" className="flex size-10 items-center justify-center rounded-full hover:bg-muted"><UserRound className="size-5" /></Link>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-5 pb-28 pt-6 md:px-10 md:pb-12 md:pt-10">
        <Outlet />
      </main>

      <nav className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t bg-card/95 backdrop-blur md:hidden">
        <div className="grid grid-cols-5">
          {NAV.filter((n) => MOBILE.includes(n.to)).map((n) => (
            <Link key={n.to} to={n.to} className={cn("flex flex-col items-center gap-1 py-2.5 text-[10.5px] font-semibold", active(n.to) ? "text-foreground" : "text-muted-foreground")}>
              <n.icon className={cn("size-[21px]", active(n.to) && "text-accent")} />{n.label}
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}
