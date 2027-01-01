import { Moon, Sun } from "lucide-react";
import { type CSSProperties, useState, useSyncExternalStore } from "react";
import { createPortal, flushSync } from "react-dom";
import type { Theme } from "@/services/storage.ts";
import { theme } from "@/services/theme.ts";
import { IconButton } from "@/shared/components/ui/button.tsx";

type Spot = { x: number; y: number };
type Turn = { to: Theme; spot: Spot };
type StarStyle = CSSProperties & Record<`--${string}`, string | number>;

const flyingStars: StarStyle[] = Array.from({ length: 26 }, (_, i) => ({
  "--angle": `${80 + ((i * 47) % 130)}deg`,
  "--distance": `${18 + ((i * 29) % 62)}vmax`,
  "--late": `${((i * 7) % 26) * 14}ms`,
  width: 24 + ((i * 5) % 4) * 9,
}));

const middle = (element: Element): Spot => {
  const { left, top, width, height } = element.getBoundingClientRect();
  return { x: left + width / 2, y: top + height / 2 };
};

function findSpot(button: Element): Spot {
  const moon = document.querySelector(".moon");
  const header = button.closest("header")?.getBoundingClientRect().bottom ?? 0;
  const spot = moon && middle(moon);
  return spot && spot.y > header && spot.y < innerHeight ? spot : middle(button);
}

const wantsMotion = () => matchMedia("(prefers-reduced-motion: no-preference)").matches;

export function ThemeToggle({ still }: { still: boolean }) {
  const current = useSyncExternalStore(theme.subscribe, theme.current);
  const [turn, setTurn] = useState<Turn | null>(null);
  const to = current === "dark" ? "light" : "dark";

  const change = (button: Element) => {
    if (still || !wantsMotion() || !("startViewTransition" in document)) {
      theme.choose(to);
      return;
    }
    const next: Turn = { to, spot: findSpot(button) };
    const { style, dataset } = document.documentElement;
    style.setProperty("--turn-x", `${next.spot.x}px`);
    style.setProperty("--turn-y", `${next.spot.y}px`);
    dataset.turn = to;
    const transition = document.startViewTransition(() =>
      flushSync(() => {
        theme.choose(to);
        setTurn(next);
      }),
    );
    transition.ready.catch(() => undefined);
    transition.finished.finally(() => {
      setTurn((now) => (now === next ? null : now));
      if (dataset.turn === to) delete dataset.turn;
    });
  };

  return (
    <>
      <IconButton label={`Switch to ${to} mode`} onPress={change}>
        {to === "dark" ? (
          <Moon aria-hidden="true" size={22} />
        ) : (
          <Sun aria-hidden="true" size={22} />
        )}
      </IconButton>
      {turn &&
        createPortal(
          <div aria-hidden="true" className="turn">
            {flyingStars.map((style) => (
              <span key={String(style["--late"])} className="turn-star" style={style} />
            ))}
            <span className="turn-moon" />
          </div>,
          document.body,
        )}
    </>
  );
}
