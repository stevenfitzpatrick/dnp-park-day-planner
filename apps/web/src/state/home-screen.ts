type InstallOffer = Event & { prompt: () => Promise<unknown> };

const isInstallOffer = (event: Event): event is InstallOffer =>
  "prompt" in event && typeof event.prompt === "function";

let offer: InstallOffer | null = null;

const keepOffer = (event: Event) => {
  if (!isInstallOffer(event)) return;
  event.preventDefault();
  offer = event;
};

const forgetOffer = () => {
  offer = null;
};

export const homeScreen = {
  listen: () => {
    window.addEventListener("beforeinstallprompt", keepOffer);
    window.addEventListener("appinstalled", forgetOffer);
  },
  askBrowserToAdd: (): boolean => {
    if (!offer) return false;
    offer.prompt().catch(() => undefined);
    forgetOffer();
    return true;
  },
};
