<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

- Theme: light/dark via `.dark` class on <html>, set pre-hydration from localStorage key `finesse-theme` (falls back to system) — avoids a flash on load.
- Workout completion uses an authenticated server function calling one security-invoker database transaction with a draft UUID for retry idempotency; partial saves must not create progress.
- Validate workout drafts in the browser-safe workout-state module and scope device storage to account and session; hydrate timers after mount to avoid stale state and hydration mismatches.
- XP/levels/streaks are computed client-side from workout_logs and rest_days (src/lib/xp.ts), no stored XP — why: can't drift from real history and needs no migration.
- Save training preferences and profile training days through one security-invoker transaction; keep preferences account-scoped to prevent cross-account personalization.
- FINESSE Bot uses a browser-safe guidance engine until external inference spending is explicitly approved; label built-in guidance honestly and never simulate model answers.
- Buddies and exercise-request reviews go through security-definer RPCs (my_buddies, send_buddy_request, review_exercise_request) — why: buddies see only name + weekly count, email lookup never reveals whether an account exists.
