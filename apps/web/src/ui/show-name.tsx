import { ExternalLink } from "lucide-react";
import { officialShowPage } from "../data/show-pages.ts";

export function ShowName({ code, name }: { code: string; name: string }) {
  const page = officialShowPage(code);
  if (!page) return <span className="font-semibold">{name}</span>;
  const lastWordAt = name.lastIndexOf(" ") + 1;
  return (
    <a
      href={page}
      className="-my-2.5 inline-block min-h-[44px] py-2.5 font-semibold text-accent underline underline-offset-4"
    >
      {name.slice(0, lastWordAt)}
      <span className="whitespace-nowrap">
        {name.slice(lastWordAt)}
        <ExternalLink aria-hidden="true" size={14} className="ml-1.5 inline align-baseline" />
      </span>
      <span className="sr-only"> on the official site</span>
    </a>
  );
}
