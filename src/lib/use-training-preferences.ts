import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { trainingPreferencesSchema } from "./training-preferences";

export function useTrainingPreferences(userId: string | undefined) {
  return useQuery({ queryKey: ["training-preferences", userId], enabled: Boolean(userId), queryFn: async () => {
    if (!userId) return null;
    const result = await supabase.from("training_preferences").select("*").eq("user_id", userId).maybeSingle();
    if (result.error) throw new Error(result.error.message);
    return result.data ? trainingPreferencesSchema.parse(result.data) : null;
  } });
}