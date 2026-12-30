import { finishSignIn } from "../state/account.ts";
import { notify } from "../ui/controls.tsx";

export async function welcomeBack() {
  const result = await finishSignIn();
  if (!result) return;
  if (result.answer === "signed-in" && result.account)
    notify("success", "You're signed in", result.account.name);
  else
    notify("error", "We couldn't check your sign-in", "Check your signal, then reload the page.");
}
