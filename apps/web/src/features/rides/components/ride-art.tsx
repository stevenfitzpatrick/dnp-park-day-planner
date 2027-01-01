import { RollerCoaster } from "lucide-react";
import { rideNames } from "@/services/themeparks/catalog/ride-facts.ts";
import { RoundIcon } from "@/shared/components/ui/round-icon.tsx";

const files = import.meta.glob<string>("../../../assets/rides/*.svg", {
  eager: true,
  import: "default",
  query: "?no-inline",
});

const fileNameFor = (name: string) =>
  name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f’']/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

export function ridePicture(id: string) {
  const name = rideNames.get(id);
  return name && files[`../../../assets/rides/${fileNameFor(name)}.svg`];
}

export function RidePicture({ id }: { id: string }) {
  const picture = ridePicture(id);
  if (!picture)
    return (
      <span className="grid size-[52px] shrink-0 place-items-center">
        <RoundIcon icon={RollerCoaster} />
      </span>
    );
  return (
    <img
      src={picture}
      alt=""
      width={52}
      height={52}
      loading="lazy"
      className="size-[52px] shrink-0"
    />
  );
}
