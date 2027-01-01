import type { ReactNode } from "react";
import { Bar } from "@/shared/components/ui/layout.tsx";
import { useFavourites } from "../state/favourites.ts";
import { ROOM_FOR_CLOSING_TIME } from "./ride-details.tsx";

export const rideRow = {
  row: "relative flex flex-wrap items-start justify-end gap-x-2 border-line border-t py-3.5 first:border-t-0",
  name: "min-w-0 flex-1 basis-24",
  aside:
    "flex max-w-full items-center justify-end gap-1 max-[379px]:max-w-26 max-[379px]:flex-wrap",
  details: "basis-full pt-1.5",
};

const nameWidths = ["w-36", "w-44", "w-28", "w-40"];
const OTHER_ROWS = 12;

export function GroupHeading({ glideId, children }: { glideId: string; children: ReactNode }) {
  return (
    <h3 data-glide={glideId} className="pt-1 font-bold text-title">
      {children}
    </h3>
  );
}

export function RidesLoading() {
  const { rideIds } = useFavourites();
  return (
    <div aria-hidden="true" className="skeleton space-y-2">
      <p className="text-sm">
        <Bar width="w-52" /> <Bar width="w-28" />
      </p>
      <div>
        <GroupHeading glideId="favourites">
          <Bar width="w-32" />
        </GroupHeading>
        {rideIds.length > 0 ? (
          <LoadingRows count={rideIds.length} />
        ) : (
          <p className="text-sm">
            <Bar width="w-56" />
          </p>
        )}
      </div>
      <div>
        <GroupHeading glideId="others">
          <Bar width="w-24" />
        </GroupHeading>
        <LoadingRows count={OTHER_ROWS} />
      </div>
    </div>
  );
}

function LoadingRows({ count }: { count: number }) {
  return (
    <div>
      {Array.from({ length: count }, (_, row) => ({
        id: `row ${row}`,
        nameWidth: nameWidths[row % nameWidths.length] ?? "w-36",
      })).map(({ id, nameWidth }) => (
        <div key={id} className={rideRow.row}>
          <div className={rideRow.name}>
            <p>
              <Bar width={nameWidth} />
            </p>
            <p className="text-sm">
              <Bar width="w-28" />
            </p>
          </div>
          <div className={rideRow.aside}>
            <span className="skeleton-block h-[40px] w-[76px] rounded-xl" />
            <span className="grid size-[44px] place-items-center">
              <span className="skeleton-block size-[24px] rounded-full" />
            </span>
            <span className="grid size-[44px] place-items-center">
              <span className="skeleton-block size-[32px] rounded-full" />
            </span>
          </div>
          <div className={`${rideRow.details} flex flex-wrap gap-x-4 gap-y-1 text-sm`}>
            <Bar width="w-32" />
            <Bar width="w-28" />
            <div className={ROOM_FOR_CLOSING_TIME}>
              <Bar width="w-32" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
