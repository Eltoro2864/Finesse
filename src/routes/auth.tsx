import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Wordmark } from "@/components/finesse/Logo";

type Search = { mode?: "signin" | "signup" | "forgot"; email?: string };

export const Route = createFileRoute("/auth")({
  validateSearch: (s: Record<string, unknown>): Search => ({
    mode: s["mode"] === "signup" || s["mode"] === "forgot" ? s["mode"] : undefined,
    email: typeof s["email"] === "string" ? s["email"] : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Sign in — FINESSE" },
      { name: "description", content: "Sign in to FINESSE or accept your invitation." },
      { property: "og:title", content: "Sign in — FINESSE" },
      { property: "og:description", content: "Sign in to FINESSE or accept your invitation." },
    ],
  }),
  component: AuthPage,
});

function GoogleG() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true" className="size-[18px]"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
  );
}

function AuthPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const mode = search.mode ?? "signin";
  const [email, setEmail] = useState(search.email ?? "");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/home", replace: true });
    });
  }, [navigate]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        navigate({ to: "/home", replace: true });
      } else if (mode === "signup") {
        const { data: ok } = await supabase.rpc("can_register", { _email: email });
        if (!ok) throw new Error("FINESSE is invite-only. Ask the owner to invite this email address.");
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin + "/home", data: { display_name: name } },
        });
        if (error) throw error;
        setSent("Check your inbox to confirm your email, then sign in.");
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin + "/reset-password" });
        if (error) throw error;
        setSent("If an account exists, a reset link is on its way.");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  async function google() {
    const r = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin });
    if (r.error) return toast.error("Google sign-in failed");
    if (r.redirected) return;
    navigate({ to: "/home", replace: true });
  }

  const title = mode === "signup" ? "Accept your invitation" : mode === "forgot" ? "Reset password" : "Welcome back";

  return (
    <div className="grid min-h-screen md:grid-cols-2">
      <aside className="hidden flex-col justify-between bg-ink p-10 text-ink-foreground md:flex">
        <Link to="/"><Wordmark inverted /></Link>
        <div>
          <p className="font-display text-3xl font-semibold leading-tight">Consistency is the quiet<br />form of strength.</p>
          <p className="mt-3 text-sm text-ink-muted">Private by default. Invite-only by design.</p>
        </div>
        <p className="text-xs text-ink-muted">© FINESSE</p>
      </aside>
      <main className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm animate-rise">
          <Link to="/" className="md:hidden"><Wordmark /></Link>
          <h1 className="mt-10 text-2xl font-semibold md:mt-0">{title}</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            {mode === "signup" ? "Use the email address your invitation was sent to." : mode === "forgot" ? "We'll email you a secure link." : "Sign in to continue your training."}
          </p>
          {sent ? (
            <div className="card-surface mt-8 p-5 text-sm">{sent}</div>
          ) : (
            <>
              <form onSubmit={submit} className="mt-8 space-y-4">
                {mode === "signup" && (
                  <div className="space-y-1.5"><Label htmlFor="name">Name</Label><Input id="name" value={name} onChange={(e) => setName(e.target.value)} required className="h-11 rounded-xl" /></div>
                )}
                <div className="space-y-1.5"><Label htmlFor="email">Email</Label><Input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="h-11 rounded-xl" /></div>
                {mode !== "forgot" && (
                  <div className="space-y-1.5">
                    <div className="flex justify-between"><Label htmlFor="pw">Password</Label>
                      {mode === "signin" && <Link to="/auth" search={{ mode: "forgot" }} className="text-xs text-muted-foreground hover:text-foreground">Forgot?</Link>}
                    </div>
                    <Input id="pw" type="password" minLength={8} autoComplete={mode === "signup" ? "new-password" : "current-password"} value={password} onChange={(e) => setPassword(e.target.value)} required className="h-11 rounded-xl" />
                  </div>
                )}
                <Button type="submit" size="lg" className="w-full" disabled={busy}>
                  {busy ? "Please wait…" : mode === "signup" ? "Create account" : mode === "forgot" ? "Send reset link" : "Sign in"}
                </Button>
              </form>
              {mode !== "forgot" && (
                <>
                  <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground"><div className="h-px flex-1 bg-border" />or<div className="h-px flex-1 bg-border" /></div>
                  <button type="button" onClick={google} className="flex h-12 w-full items-center justify-center gap-[10px] rounded-full border border-[#747775] bg-[#FFFFFF] px-3 text-sm font-medium text-[#1F1F1F]">
                    <GoogleG /> Continue with Google
                  </button>
                </>
              )}
            </>
          )}
          <p className="mt-8 text-center text-sm text-muted-foreground">
            {mode === "signin" ? (
              <>Invited? <Link to="/auth" search={{ mode: "signup" }} className="font-semibold text-foreground">Create your account</Link></>
            ) : (
              <>Have an account? <Link to="/auth" search={{ mode: undefined }} className="font-semibold text-foreground">Sign in</Link></>
            )}
          </p>
        </div>
      </main>
    </div>
  );
}
