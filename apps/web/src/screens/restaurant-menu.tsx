import { Users } from "lucide-react";
import type { ReactNode } from "react";
import { type Menu, menuFor, type SetPrice } from "../data/menus.ts";
import { formatPrice, mealCost } from "../state/meal-cost.ts";
import { useTrip } from "../state/trip-context.tsx";
import { PanelLink } from "../ui/controls.tsx";

export function SeeMenu({ id, name }: { id: string; name: string }) {
  const menu = menuFor(id);
  if (!menu) return null;
  return (
    <PanelLink title={name} label="See menu" spokenLabel={`See menu for ${name}`}>
      <div className="space-y-4">
        <p className="text-muted">{menu.food}</p>
        <PricePerPerson menu={menu} />
        <GroupCost menu={menu} />
        {menu.sections.map(({ title, note, items }) => (
          <section key={title}>
            <h3 className="font-bold text-accent">{title}</h3>
            {note && <p className="text-muted text-sm">{note}</p>}
            <ul className="divide-y divide-line">
              {items.map(({ name: dish, price }) => (
                <li key={dish}>
                  <Line label={dish}>{price && formatPrice(price)}</Line>
                </li>
              ))}
            </ul>
          </section>
        ))}
        <div className="border-line border-t pt-3 text-muted text-sm">
          <p>
            From Disney's menu dated {menu.menuDate}, in our own words. Checked {menu.checkedOn}.{" "}
            {menu.leftOut} Dishes and prices change.
          </p>
          <p className="pt-2">We don't list allergens. Ask the restaurant before you order.</p>
          <a
            href={menu.officialMenu}
            className="inline-block min-h-[44px] py-3 text-accent underline underline-offset-4"
          >
            Open Disney's own menu (PDF)
          </a>
        </div>
      </div>
    </PanelLink>
  );
}

function Line({ label, children }: { label: string; children: ReactNode }) {
  return (
    <span className="flex items-baseline justify-between gap-4 py-1.5">
      <span className="min-w-0">{label}</span>{" "}
      <span className="shrink-0 font-semibold tabular-nums">{children}</span>
    </span>
  );
}

function PricePerPerson({ menu: { adult, child } }: { menu: Menu }) {
  return (
    <section>
      <h3 className="font-bold text-accent">Price per person</h3>
      <div className="divide-y divide-line">
        <PersonPrice
          label={adult.isSetMenu ? "Adult set menu" : "Adult main, no set menu"}
          set={adult}
        />
        <PersonPrice label="Children's menu, ages 3 to 11" set={child} />
      </div>
    </section>
  );
}

function PersonPrice({ label, set }: { label: string; set: SetPrice }) {
  return (
    <div className="py-1">
      <Line label={label}>
        {set.about && "About "}
        {formatPrice(set.price)}
      </Line>
      <p className="-mt-1 pb-1 text-muted text-sm">{set.includes}.</p>
    </div>
  );
}

const countOf = (count: number, one: string, many: string) =>
  `${count} ${count === 1 ? one : many}`;

function GroupCost({ menu }: { menu: Menu }) {
  const { trip } = useTrip();
  if (trip.stage !== "own")
    return (
      <p className="rounded-2xl border border-line bg-paper px-3.5 py-3 text-muted text-sm">
        Add your trip to see roughly what a meal here would cost your group.
      </p>
    );
  const { adults, children, underThrees, unknownAges, total } = mealCost(menu, trip.plan.party);
  return (
    <section className="rounded-2xl border border-line bg-paper px-3.5 py-3">
      <h3 className="flex items-center gap-2 font-bold text-accent">
        <Users aria-hidden="true" size={20} className="shrink-0" />
        Rough cost for your group
      </h3>
      <p className="py-1 font-bold text-2xl tabular-nums">About {formatPrice(total)}</p>
      <div className="divide-y divide-line border-line border-y">
        {adults.count > 0 && (
          <Line
            label={
              adults.includesOlderChildren
                ? `${adults.count} aged 12 or over`
                : countOf(adults.count, "adult", "adults")
            }
          >
            {formatPrice(adults.cost)}
          </Line>
        )}
        {children.count > 0 && (
          <Line label={countOf(children.count, "child", "children")}>
            {formatPrice(children.cost)}
          </Line>
        )}
      </div>
      <p className="pt-2 text-muted text-sm">
        {menu.extras}
        {underThrees > 0 && " Under-3s are not counted, as they have no set menu."}
        {unknownAges > 0 &&
          ` ${countOf(unknownAges, "child has", "children have")} no age added, so we used the children's price.`}
      </p>
    </section>
  );
}
