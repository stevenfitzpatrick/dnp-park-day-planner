const PAGES_TO_TURN = 3;
const FEWEST_TILES = 3;

export type PageTurn = { turn: number; from: string; to: string };
export type CountdownTile = { place: number; digit: string; turns: PageTurn[] };

export function countdownTiles(sleeps: number): CountdownTile[] {
  const digits = [...String(sleeps).padStart(FEWEST_TILES, "0")];
  const pages = Array.from({ length: PAGES_TO_TURN + 1 }, (_, i) =>
    String(sleeps + PAGES_TO_TURN - i)
      .padStart(digits.length, "0")
      .slice(-digits.length),
  );
  return digits.map((digit, column) => ({
    place: digits.length - 1 - column,
    digit,
    turns: pages.slice(1).flatMap((page, turn) => {
      const from = pages[turn]?.charAt(column) ?? "";
      const to = page.charAt(column);
      return from === to ? [] : [{ turn, from, to }];
    }),
  }));
}
