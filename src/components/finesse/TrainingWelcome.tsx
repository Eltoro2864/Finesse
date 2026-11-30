import { useState } from "react";
import { useTrainingPreferences } from "@/lib/use-training-preferences";
import { Onboarding } from "./Onboarding";

export function TrainingWelcome({ userId }: { userId: string }) {
  const preferences = useTrainingPreferences(userId);
  const [dismissed, setDismissed] = useState(false);
  if (!preferences.isSuccess || preferences.data || dismissed) return null;
  return <Onboarding open onOpenChange={open => !open && setDismissed(true)} />;
}