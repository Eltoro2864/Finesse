import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { ArrowRight, CalendarDays, LineChart, Timer } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Wordmark } from "@/components/finesse/Logo";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "FINESSE — Train with intention" },
      { name: "description", content: "Private fitness: build plans, follow guided workouts, schedule flexibly and track progress." },
      { property: "og:title", content: "FINESSE — Train with intention" },
      { property: "og:description", content: "Build plans, follow guided workouts, schedule flexibly and track progress." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Welcome,
});

function Welcome() {
  const navigate = useNavigate();
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/home", replace: true });
    });
  }, [navigate]);

  const features = [
    { icon: CalendarDays, t: "Plans that fit your life", d: "Build programs and move sessions around school, sport and work." },
    { icon: Timer, t: "Guided sessions", d: "Sets, holds and rest timers in one focused player." },
    { icon: LineChart, t: "Private progress", d: "Consistency, milestones and records — visible only to you." },
  ];

  return (
    <div className="min-h-screen bg-ink text-ink-foreground">
      <div className="mx-auto flex min-h-screen max-w-6xl flex-col px-6 py-6 md:px-10">
        <header className="flex items-center justify-between">
          <Wordmark inverted />
          <Button variant="ink-ghost" size="sm" asChild>
            <Link to="/auth">Sign in</Link>
          </Button>
        </header>
        <main className="flex flex-1 flex-col justify-center py-16">
          <p className="eyebrow mb-5 text-ink-muted">Your private training space</p>
          <h1 className="max-w-3xl text-4xl font-semibold leading-[1.05] md:text-6xl">
            Train with intention.<br />
            <span className="text-ink-muted">Progress with </span>
            <span className="text-accent">finesse.</span>
          </h1>
          <p className="mt-6 max-w-lg text-base text-ink-muted">
            Structured programs, a focused workout player, flexible scheduling and honest progress tracking — in one calm, private space.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Button variant="accent" size="lg" asChild>
              <Link to="/auth" search={{ mode: "signup" }}>Create account <ArrowRight /></Link>
            </Button>
            <Button variant="ink-ghost" size="lg" asChild>
              <Link to="/auth">I have an account</Link>
            </Button>
          </div>
          <div className="mt-20 grid gap-px overflow-hidden rounded-2xl border border-sidebar-border bg-sidebar-border md:grid-cols-3">
            {features.map((f) => (
              <div key={f.t} className="bg-ink p-6">
                <f.icon className="size-5 text-accent" />
                <p className="mt-4 font-display font-semibold">{f.t}</p>
                <p className="mt-1.5 text-sm text-ink-muted">{f.d}</p>
              </div>
            ))}
          </div>
        </main>
        <footer className="text-xs text-ink-muted">© FINESSE</footer>
      </div>
    </div>
  );
}
