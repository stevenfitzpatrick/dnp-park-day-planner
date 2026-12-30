const isCancelled = (error: unknown) => error instanceof Error && error.name === "AbortError";

export const canSend = () => "share" in navigator;

export async function sendLink(message: {
  title: string;
  text: string;
  url: string;
}): Promise<"sent" | "copied" | "cancelled" | "failed"> {
  try {
    if (canSend()) {
      await navigator.share(message);
      return "sent";
    }
    await navigator.clipboard.writeText(message.url);
    return "copied";
  } catch (error) {
    return isCancelled(error) ? "cancelled" : "failed";
  }
}
