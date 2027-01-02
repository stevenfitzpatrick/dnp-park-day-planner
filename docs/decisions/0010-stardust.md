# 10. Stardust explains, the planner decides

**Decision.** Stardust is a chat that opens from a button on every page: a column beside the page on a
desktop, the whole screen on a phone. It answers by asking the same planner as "What's next".

- **Only people signed in see it.** Anyone else has the + in its place on a phone.
- **The tools run in the browser.** The live feeds, the trip and the day are already there, so the
  answer matches the screen behind it and trip details never need to travel. The cost is one more round
  trip for each lookup.
- **Cards come from the planner.** The model names an idea by its id, and the app draws the card from the
  planner's facts. A made-up id shows nothing.
- **Every number and ride is checked.** If the planner or the person didn't say it, the whole answer is
  swapped for the planner's own. The same happens with no key, past a limit or after an error. This check
  can reject a good answer, which is better than sending a family to a closed ride. It can't catch a false
  claim that has no number or ride name in it.
- **Nothing changes without a tap.** A card adds to the day, with Undo.
- **The model is chosen outside the code.** The app asks Vercel's AI Gateway for the virtual model
  `vmc/stardust`. The owner decides what that is, and the budget, in Vercel.
- **Models are compared by the same questions.** `pnpm test:stardust` holds real chats about a made-up day
  through the same code as the live app. It costs money, so it never runs by itself.
- **Langfuse records how, never what.** Without the words we can't read back a bad answer, so those have to
  be turned into a test question by hand.
- **The chat is not saved.** It survives moving between pages, not a reload.

## The states of an answer

`apps/web/src/features/stardust/state/answer.ts` is the one place that decides which state an answer is
in. The chat library already holds the facts, so the state is worked out from them and never stored a
second time, where it could disagree.

```mermaid
stateDiagram-v2
  [*] --> thinking: question sent
  thinking --> writing: words arrive
  writing --> answered: finished
  thinking --> stopped: Stop
  writing --> stopped: Stop
  thinking --> failed: error
  writing --> failed: error, cut off, or a number or ride the planner didn't give
  stopped --> thinking: Try again
  failed --> thinking: Try again
```
