import type { ReactNode } from "react";
import { Bar } from "@/shared/components/ui/layout.tsx";
import { useFavourites } from "../state/favourites.ts";
import { ROOM_FOR_CLOSING_TIME } from "./ride-details.tsx";

export const rideRow = {
  row: "@container relative grid grid-cols-[52px_minmax(0,1fr)_auto] grid-rows-[auto_1fr] items-start gap-x-4 border-line border-t py-3.5 first:border-t-0",
  picture: "row-span-2",
  name: "col-start-2 min-w-0",
  aside:
    "col-start-3 row-span-2 row-start-1 max-[379px]:row-span-1 -ml-2 flex min-w-[76px] max-w-[6.5rem] flex-col items-center gap-1 text-center desk:max-w-none",
  details: "col-start-2 min-w-0 pt-1.5 max-[379px]:col-span-3 max-[379px]:col-start-1",
  add: "absolute top-[36px] left-[22px]",
};

const nameWidths = ["w-[9rem]", "w-[11rem]", "w-[7rem]", "w-[10rem]"];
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
        <Bar width="w-[13rem]" /> <Bar width="w-[7rem]" />
      </p>
      <div>
        <GroupHeading glideId="favourites">
          <Bar width="w-[8rem]" />
        </GroupHeading>
        {rideIds.length > 0 ? (
          <LoadingRows count={rideIds.length} />
        ) : (
          <p className="text-sm">
            <Bar width="w-[14rem]" />
          </p>
        )}
      </div>
      <div>
        <GroupHeading glideId="others">
          <Bar width="w-[6rem]" />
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
        nameWidth: nameWidths[row % nameWidths.length] ?? "w-[9rem]",
      })).map(({ id, nameWidth }) => (
        <div key={id} className={rideRow.row}>
          <span className={`skeleton-block size-[52px] rounded-full ${rideRow.picture}`} />
          <div className={rideRow.name}>
            <p>
              <Bar width={nameWidth} />
            </p>
            <p className="text-sm">
              <Bar width="w-[7rem]" />
            </p>
          </div>
          <div className={rideRow.aside}>
            <span className="skeleton-block h-[40px] w-[76px] rounded-xl" />
            <span className="grid size-[44px] place-items-center">
              <span className="skeleton-block size-[24px] rounded-full" />
            </span>
          </div>
          <div className={`${rideRow.details} flex flex-wrap gap-x-4 gap-y-1 text-sm`}>
            <Bar width="w-[8rem]" />
            <Bar width="w-[7rem]" />
            <div className={ROOM_FOR_CLOSING_TIME}>
              <Bar width="w-[8rem]" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
