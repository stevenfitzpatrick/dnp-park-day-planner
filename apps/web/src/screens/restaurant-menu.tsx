import { Baby, type LucideIcon, ScrollText, User, Users } from "lucide-react";
import type { ReactNode } from "react";
import { MENUS_CHECKED_ON, menuFor } from "../data/menus/index.ts";
import type { Dish, Menu, SetMenu } from "../data/menus/menu.ts";
import { formatPrice, mealCost } from "../state/meal-cost.ts";
import { useTrip } from "../state/trip-context.tsx";
import { PanelLink } from "../ui/controls.tsx";

export function SeeMenu({ id, name }: { id: string; name: string }) {
  const menu = menuFor(id, name);
  if (!menu) return null;
  return (
    <PanelLink
      title={name}
      label="See menu"
      spokenLabel={`See menu for ${name}`}
      className="restaurant-menu"
    >
      <div className="space-y-5 text-base">
        <p className="text-muted">{menu.food}</p>
        {menu.cost && <GroupCost cost={menu.cost} />}
        <SetMenus menu={menu} />
        <ALaCarte menu={menu} />
        <Source menu={menu} />
      </div>
    </PanelLink>
  );
}

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-4">
      <h3 className="flex items-center gap-3 font-bold text-title text-lg before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">
        {title}
      </h3>
      {children}
    </section>
  );
}

function SetMenus({ menu: { adultSets, childSets } }: { menu: Menu }) {
  if (adultSets.length + childSets.length === 0) return null;
  return (
    <Part title="Set menus">
      <SetMenuGroup title="For adults" icon={User} sets={adultSets} />
      <SetMenuGroup title="For children" icon={Baby} sets={childSets} />
    </Part>
  );
}

function SetMenuGroup({
  title,
  icon: Icon,
  sets,
}: {
  title: string;
  icon: LucideIcon;
  sets: SetMenu[];
}) {
  if (sets.length === 0) return null;
  return (
    <div className="space-y-2.5">
      <h4 className="flex items-center justify-center gap-2 font-bold text-accent">
        <Icon aria-hidden="true" size={18} className="shrink-0" />
        {title}
      </h4>
      {sets.map((set) => (
        <SetMenuCard key={set.name} set={set} />
      ))}
    </div>
  );
}

function SetMenuCard({ set }: { set: SetMenu }) {
  return (
    <div className="rounded-2xl border border-line bg-paper px-3.5 py-4 text-center">
      <h5 className="text-balance font-bold">{set.name}</h5>
      <p className="font-bold tabular-nums">{formatPrice(set.price)}</p>
      {set.note && <p className="text-balance text-muted text-sm">{set.note}</p>}
      {set.courses.length > 0 && (
        <dl className="space-y-5 pt-4">
          {set.courses.map(({ title, dishes }) => (
            <div key={title}>
              <dt className="flex items-center justify-center gap-2.5 pb-2 font-bold text-accent text-lg">
                <Star />
                {title}
                <Star />
              </dt>
              {dishes.map((dish) => (
                <dd key={dish} className="dish">
                  {dish}
                </dd>
              ))}
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}

const Star = () => <span aria-hidden="true" className="menu-star" />;

function ALaCarte({ menu }: { menu: Menu }) {
  const groups = [
    { title: menu.childDishes.length > 0 ? "For adults" : "Food", dishes: menu.mains },
    { title: "For children", dishes: menu.childDishes },
    { title: "Sides", dishes: menu.sides },
    { title: "Desserts and sweet things", dishes: menu.desserts },
    { title: "Drinks", dishes: menu.drinks },
  ].filter(({ dishes }) => dishes.length > 0);
  if (groups.length === 0) return null;
  return (
    <Part title="À la carte">
      {groups.map(({ title, dishes }) => (
        <div key={title}>
          <h4 className="flex items-center justify-center gap-2.5 pb-1 font-bold text-accent text-lg">
            <Star />
            {title}
            <Star />
          </h4>
          <DishList dishes={dishes} />
        </div>
      ))}
    </Part>
  );
}

function DishList({ dishes }: { dishes: Dish[] }) {
  return (
    <ul>
      {dishes.map(({ name, price }) => (
        <li key={name} className="flex items-baseline gap-2 py-2">
          <span className="min-w-0 text-pretty">{name}</span>{" "}
          <span aria-hidden="true" className="dish-dots" />
          <span className="max-w-1/2 shrink-0 text-right font-semibold tabular-nums">
            {price ? (
              formatPrice(price)
            ) : (
              <span className="font-normal text-muted text-sm">Price unclear</span>
            )}
          </span>
        </li>
      ))}
    </ul>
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

function Source({ menu: { note, menuDate, officialMenu } }: { menu: Menu }) {
  return (
    <div className="border-line border-t pt-3 text-muted text-sm">
      <p>
        From the newest official menu we found, from {menuDate}, in our own words. Checked{" "}
        {MENUS_CHECKED_ON}. {note} Dishes and prices change.
      </p>
      <p className="pt-2">We don't list allergens. Ask the restaurant before you order.</p>
      <a
        href={officialMenu}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex min-h-[44px] items-center gap-2 py-2 text-accent underline underline-offset-4"
      >
        <ScrollText aria-hidden="true" size={18} className="shrink-0" />
        Open the official menu (PDF, new tab)
      </a>
    </div>
  );
}

const countOf = (count: number, one: string, many: string) =>
  `${count} ${count === 1 ? one : many}`;

function GroupCost({ cost }: { cost: NonNullable<Menu["cost"]> }) {
  const { trip } = useTrip();
  if (trip.stage !== "own")
    return (
      <p className="rounded-2xl border border-line bg-paper px-3.5 py-3 text-muted text-sm">
        Add your trip to see roughly what a meal here would cost your group.
      </p>
    );
  const { adults, children, underThrees, unknownAges, total } = mealCost(cost, trip.plan.party);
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
        {cost.note}
        {!cost.child &&
          children.count > 0 &&
          " We found no children's menu here, so everyone is counted at the same price."}
        {underThrees > 0 && " Under-3s are not counted."}
        {unknownAges > 0 &&
          ` ${countOf(unknownAges, "child has", "children have")} no age added, so we counted them as 3 to 11.`}
      </p>
    </section>
  );
}
