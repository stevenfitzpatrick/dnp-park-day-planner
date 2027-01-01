export async function saveAppOnDevice(): Promise<"saved" | "unavailable"> {
  if (!("serviceWorker" in navigator)) return "unavailable";
  try {
    await navigator.serviceWorker.register("/service-worker.js");
    return "saved";
  } catch {
    return "unavailable";
  }
}
