const plain = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f’']/g, "")
    .toLowerCase();

export function findByName<T extends { name: string }>(things: T[], query: string): T[] {
  const words = plain(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const startsWithQuery = ({ name }: T) => plain(name).startsWith(words.join(" "));
  return things
    .filter(({ name }) => words.every((word) => plain(name).includes(word)))
    .sort((a, b) => Number(startsWithQuery(b)) - Number(startsWithQuery(a)));
}
