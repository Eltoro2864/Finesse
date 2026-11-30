import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Bot, Send, SlidersHorizontal } from "lucide-react";
import { useExercises, useLogs, useMe } from "@/lib/data";
import { useTrainingPreferences } from "@/lib/use-training-preferences";
import { coachReply } from "@/lib/coach";
import { Onboarding } from "@/components/finesse/Onboarding";
import { PageHeader } from "@/components/finesse/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/_authenticated/coach")({
  head: () => ({ meta: [{ title: "FINESSE Bot — Your training guide" }, { name: "description", content: "Personalized built-in guidance for exercises, recovery and training routines." }, { property: "og:title", content: "FINESSE Bot — Your training guide" }, { property: "og:description", content: "Personalized guidance for exercises, recovery and training routines." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Coach,
});
function Coach() {
  const me = useMe();
  const preferences = useTrainingPreferences(me.data?.user.id);
  const exercises = useExercises();
  const logs = useLogs();
  const [editing, setEditing] = useState(false);
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<{ role: "You" | "FINESSE Bot"; text: string }[]>([]);
  function ask(text: string) {
    if (!text.trim()) return;
    setMessages(current => [...current, { role: "You", text }, { role: "FINESSE Bot", text: coachReply(text, preferences.data ?? null, exercises.data ?? [], logs.data?.length ?? 0) }]); setQuestion("");
  }
  return <div className="space-y-5"><PageHeader title="FINESSE Bot" eyebrow="Your training guide" action={<Button size="icon" variant="outline" aria-label="Training preferences" title="Training preferences" onClick={() => setEditing(true)}><SlidersHorizontal /></Button>} />
    <div className="flex items-start gap-4 border-b pb-5"><span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-accent/15 text-accent"><Bot className="size-7" /></span><div><h2 className="font-display text-xl font-semibold">Train with intention.</h2><p className="mt-1 text-sm text-muted-foreground">Built-in guidance · No external AI calls</p><p className="mt-2 text-sm text-muted-foreground">Not medical advice or a visual form assessment.</p></div></div>
    <div className="flex flex-wrap gap-2">{["Suggest a workout", "My training schedule", "Warm-up advice", "Recovery advice", "My progress"].map(prompt => <Button key={prompt} variant="outline" size="sm" disabled={preferences.isLoading || exercises.isLoading || logs.isLoading} onClick={() => ask(prompt)}>{prompt}</Button>)}</div>
    {(exercises.isError || logs.isError || preferences.isError) && <p role="alert" className="text-sm text-destructive">Your training details couldn't load. Refresh before requesting personalized guidance.</p>}
    <div className="space-y-5" role="log" aria-live="polite">{messages.map((message, i) => <div key={i} className={message.role === "You" ? "border-l-2 border-accent pl-4" : "border-l-2 border-border pl-4"}><p className="eyebrow">{message.role}</p><p className="mt-2 whitespace-pre-line text-sm leading-relaxed">{message.text}</p></div>)}</div>
    <form className="flex gap-2 border-t pt-4" onSubmit={e => { e.preventDefault(); ask(question); }}><Input aria-label="Ask FINESSE Bot" placeholder="Ask about your training…" value={question} maxLength={1000} onChange={e => setQuestion(e.target.value)} /><Button type="submit" size="icon" aria-label="Send question" title="Send question" disabled={!question.trim() || exercises.isLoading || logs.isLoading || preferences.isLoading || exercises.isError || logs.isError || preferences.isError}><Send /></Button></form>
    {editing && <Onboarding open onOpenChange={setEditing} initial={preferences.data} />}
  </div>;
}