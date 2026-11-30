import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, Check, Dumbbell } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { trainingPreferencesSchema, type TrainingPreferences } from "@/lib/training-preferences";

const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export function Onboarding({ open, onOpenChange, initial }: { open: boolean; onOpenChange: (open: boolean) => void; initial?: TrainingPreferences | null }) {
  const qc = useQueryClient();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<TrainingPreferences>(initial ?? { goal: "Strength", experience: "Beginner", workout_days: [1, 3, 5], equipment: ["Bodyweight"] });
  const [busy, setBusy] = useState(false);
  const titles = ["What are you training for?", "Where are you starting?", "Which days suit you?", "What equipment do you have?"];
  async function save() {
    const parsed = trainingPreferencesSchema.safeParse(form);
    if (!parsed.success) return toast.error("Choose at least one training day and equipment option.");
    setBusy(true);
    try {
      const result = await supabase.rpc("save_training_preferences", { _goal: form.goal, _experience: form.experience, _days: form.workout_days, _equipment: form.equipment });
      if (result.error) throw result.error;
      await Promise.all([qc.invalidateQueries({ queryKey: ["training-preferences"] }), qc.invalidateQueries({ queryKey: ["me"] })]);
      toast.success("Training preferences saved"); onOpenChange(false);
    } catch { toast.error("Couldn't save your answers. Please try again."); } finally { setBusy(false); }
  }
  return <Dialog open={open} onOpenChange={value => !busy && onOpenChange(value)}><DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-md"><DialogHeader>
    <Dumbbell className="mb-2 size-8 text-accent" /><DialogTitle>{titles[step]}</DialogTitle><DialogDescription>Welcome to FINESSE · {step + 1} of 4</DialogDescription>
  </DialogHeader>
    <div className="grid gap-2 py-3">
      {step === 0 && trainingPreferencesSchema.shape.goal.options.map(goal => <Button key={goal} variant={form.goal === goal ? "default" : "outline"} className="justify-between" onClick={() => setForm({ ...form, goal })}>{goal}{form.goal === goal && <Check />}</Button>)}
      {step === 1 && trainingPreferencesSchema.shape.experience.options.map(experience => <Button key={experience} variant={form.experience === experience ? "default" : "outline"} className="justify-between" onClick={() => setForm({ ...form, experience })}>{experience}{form.experience === experience && <Check />}</Button>)}
      {step === 2 && days.map((day, d) => <label key={day} className="flex items-center gap-3 rounded-lg border p-3 text-sm"><input type="checkbox" checked={form.workout_days.includes(d)} onChange={e => setForm({ ...form, workout_days: e.target.checked ? [...form.workout_days, d].sort() : form.workout_days.filter(v => v !== d) })} />{day}</label>)}
      {step === 3 && trainingPreferencesSchema.shape.equipment.element.options.map(item => <label key={item} className="flex items-center gap-3 rounded-lg border p-3 text-sm"><input type="checkbox" checked={form.equipment.includes(item)} onChange={e => setForm({ ...form, equipment: e.target.checked ? [...form.equipment, item] : form.equipment.filter(v => v !== item) })} />{item}</label>)}
    </div>
    <div className="flex items-center justify-between gap-2"><Button variant="ghost" disabled={busy} onClick={() => step ? setStep(step - 1) : onOpenChange(false)}>{step ? <><ArrowLeft />Back</> : "Later"}</Button>
      <Button disabled={busy || (step === 2 && form.workout_days.length === 0) || (step === 3 && form.equipment.length === 0)} onClick={() => step < 3 ? setStep(step + 1) : save()}>{busy ? "Saving…" : step === 3 ? "Save preferences" : "Continue"}{step < 3 && <ArrowRight />}</Button></div>
  </DialogContent></Dialog>;
}