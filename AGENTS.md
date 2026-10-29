<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Architecture
- App state (items, bookings, chats, requests, notifications) lives in `src/lib/store.ts`, a tiny external store persisted to localStorage — prototype has no backend yet; swap actions for server calls later.
- Pricing, date and overlap rules are pure functions in `src/lib/logic.ts` with tests in `src/test/logic.test.ts` — keep business rules testable and out of components.
- Owner approval is always required; "Demo: owner accepts" buttons simulate the other party since there is only one signed-in user.
