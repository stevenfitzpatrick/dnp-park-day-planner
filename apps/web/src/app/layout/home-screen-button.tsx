import { useState } from "react";
import { Button } from "@/shared/components/ui/button.tsx";
import { GuideDialog } from "@/shared/components/ui/dialog.tsx";
import { homeScreen } from "../state/home-screen.ts";

const appAddress = () => new URL("/app", location.origin).href;

export function HomeScreenButton() {
  const [copied, setCopied] = useState<"yes" | "failed" | null>(null);
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(appAddress());
      setCopied("yes");
    } catch {
      setCopied("failed");
    }
  };
  return (
    <div className="desk:hidden [@media(display-mode:standalone)]:hidden">
      <GuideDialog
        title="Add to home screen"
        description="This window can't add it with one tap right now, but you can do it from Chrome."
        insteadOfOpening={homeScreen.askBrowserToAdd}
        action={
          <Button variant="primary" onClick={copyLink}>
            Copy link
          </Button>
        }
      >
        <ol className="list-decimal space-y-2 pl-5">
          <li>Copy the link, then open Chrome and paste it into the address bar.</li>
          <li>Tap the three dots at the top right.</li>
          <li>Tap "Add to home screen", then "Install".</li>
        </ol>
        <p className="text-muted text-sm">
          On an iPhone, open the link in Safari, tap Share, then "Add to Home Screen".
        </p>
        <p role="status" className="min-h-6 text-sm">
          {copied === "yes" && "Link copied"}
          {copied === "failed" && `Couldn't copy. The address is ${appAddress()}`}
        </p>
      </GuideDialog>
    </div>
  );
}
