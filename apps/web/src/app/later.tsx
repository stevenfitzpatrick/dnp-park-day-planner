import { type ComponentType, lazy, Suspense, useState } from "react";
import { useLocation, useOutletContext } from "react-router";
import { Button } from "@/shared/components/ui/button.tsx";
import { Section } from "@/shared/components/ui/layout.tsx";
import { focusPageHeading } from "@/shared/utils/focus.ts";
import type { ShellContext } from "./layout/app-shell.tsx";
import { PageBody, PageTitle } from "./layout/hero.tsx";

function DidNotLoad() {
  return (
    <>
      <PageTitle title="This page didn't load" />
      <PageBody>
        <Section title="Try again">
          <p className="mb-3">Check your signal, then load the page again.</p>
          <Button variant="primary" onClick={() => window.location.reload()}>
            Load again
          </Button>
        </Section>
      </PageBody>
    </>
  );
}

export const DidNotLoadHere = () => (
  <p className="px-card py-3">This didn't load. Check your signal, then load the page again.</p>
);

type LaterScreen<Props extends object> = {
  name: string;
  loaded: () => ComponentType<Props> | undefined;
  Loading: ComponentType<Props>;
  isReady: () => Promise<boolean>;
};

/** A screen kept out of the first download. */
export function later<Props extends object>(
  name: string,
  load: () => Promise<ComponentType<Props>>,
): LaterScreen<Props> {
  let loaded: ComponentType<Props> | undefined;
  const loadScreen = async () => {
    loaded ??= await load();
    return loaded;
  };
  const Loading = lazy(async () => ({
    default: await loadScreen().catch((): ComponentType<Props> => DidNotLoad),
  }));
  return {
    name,
    loaded: () => loaded,
    Loading,
    isReady: () =>
      loadScreen().then(
        () => true,
        () => false,
      ),
  };
}

type LaterProps<Props extends object> = { screen: LaterScreen<Props>; given: NoInfer<Props> };

/** Opens without a gap once the screen has loaded. */
export function Later<Props extends object>({ screen, given }: LaterProps<Props>) {
  return <LoadedOrLoading key={screen.name} screen={screen} given={given} />;
}

function LoadedOrLoading<Props extends object>({ screen, given }: LaterProps<Props>) {
  const [{ Screen, isLate }] = useState(() => {
    const loaded = screen.loaded();
    return { Screen: loaded ?? screen.Loading, isLate: !loaded };
  });
  const { isPageLoad } = useOutletContext<ShellContext>();
  const { hash } = useLocation();
  return (
    <Suspense>
      <Screen {...given} />
      {isLate && !isPageLoad && !hash && <span hidden ref={focusPageHeading} />}
    </Suspense>
  );
}
