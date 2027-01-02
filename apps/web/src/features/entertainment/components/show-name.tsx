import { ExternalLink } from "lucide-react";
import { officialShowPage } from "../data/show-pages.ts";
import { shortName } from "../utils/short-name.ts";

export function ShowName({ code, name: fullName }: { code: string; name: string }) {
  const name = shortName(fullName);
  const page = officialShowPage(code);
  if (!page) return <span className="font-semibold">{name}</span>;
  const lastWordAt = name.lastIndexOf(" ") + 1;
  return (
    <a href={page} className="text-link -my-0.5 font-semibold">
      {name.slice(0, lastWordAt)}
      <span className="whitespace-nowrap">
        {name.slice(lastWordAt)}
        <ExternalLink aria-hidden="true" size={14} className="ml-1.5 inline align-baseline" />
      </span>
      <span className="sr-only"> on the official site</span>
    </a>
  );
}
