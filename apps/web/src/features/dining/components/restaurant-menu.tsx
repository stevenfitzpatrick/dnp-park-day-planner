import { Baby, GlassWater, Leaf, ScrollText, Users, Utensils } from "lucide-react";
import type { ReactNode } from "react";
import { formatPrice, mealCost } from "@/features/day-plan/utils/meal-cost.ts";
import { useTrip } from "@/features/trips/state/trip-context.tsx";
import { PagedPanelLink } from "@/shared/components/ui/dialog.tsx";
import { MENUS_CHECKED_ON } from "../data/menus/index.ts";
import type { Dish, Menu, SetMenu } from "../data/menus/menu.ts";
import { MenuCrest } from "./restaurant-art.tsx";

export function OpenMenu({
  place: { id, name },
  menu,
  className,
  children,
  footer,
}: {
  place: { id: string; name: string };
  menu: Menu;
  className: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <PagedPanelLink
      title={name}
      intro={menu.food}
      picture={<MenuCrest place={{ id, name }} />}
      trigger={children}
      triggerClass={className}
      pages={pagesOf(menu)}
      className="restaurant-menu"
    >
      <Source menu={menu} />
      {footer && <div className="sticky bottom-0 grid py-3">{footer}</div>}
    </PagedPanelLink>
  );
}

function pagesOf(menu: Menu) {
  const cost = menu.cost && <GroupCost cost={menu.cost} />;
  const tripHint = menu.cost && <TripHint />;
  const food = [
    { title: "Food", dishes: menu.mains },
    { title: "Sides", dishes: menu.sides },
    { title: "Desserts and sweet things", dishes: menu.desserts },
  ];
  const drinks = { title: "Drinks", dishes: menu.drinks };
  if (menu.childSets.length + menu.childDishes.length === 0)
    return [
      {
        id: "menu",
        name: "Menu",
        icon: Utensils,
        content: (
          <Page>
            {cost}
            <SetMenus sets={menu.adultSets} />
            <ALaCarte groups={[...food, drinks]} />
            {tripHint}
          </Page>
        ),
      },
    ];
  return [
    {
      id: "adults",
      name: "Adults",
      icon: Utensils,
      content: (
        <Page>
          {cost}
          <SetMenus sets={menu.adultSets} />
          <ALaCarte groups={food} />
          {tripHint}
        </Page>
      ),
    },
    {
      id: "children",
      name: "Children",
      icon: Baby,
      content: (
        <Page>
          <SetMenus sets={menu.childSets} />
          {menu.childDishes.length > 0 && (
            <Part title="À la carte">
              <DishList dishes={menu.childDishes} />
            </Part>
          )}
        </Page>
      ),
    },
    ...(menu.drinks.length > 0
      ? [
          {
            id: "drinks",
            name: "Drinks",
            icon: GlassWater,
            content: (
              <Page>
                <Part title="Drinks">
                  <DishList dishes={menu.drinks} />
                </Part>
              </Page>
            ),
          },
        ]
      : []),
  ];
}

const Page = ({ children }: { children: ReactNode }) => (
  <div className="space-y-8 pb-8">{children}</div>
);

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-5">
      <h3 className="flex items-center gap-4 font-bold text-2xl text-title before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">
        {title}
      </h3>
      {children}
    </section>
  );
}

function SetMenus({ sets }: { sets: SetMenu[] }) {
  if (sets.length === 0) return null;
  return (
    <Part title={sets.length === 1 ? "Set menu" : "Set menus"}>
      {sets.map((set) => (
        <SetMenuCard key={set.name} set={set} />
      ))}
    </Part>
  );
}

function SetMenuCard({ set }: { set: SetMenu }) {
  return (
    <article className="set-menu-card">
      <h4 className="text-balance font-bold text-xl leading-snug">{set.name}</h4>
      <p className="pt-0.5 font-semibold text-accent text-xl">{formatPrice(set.price)}</p>
      {set.note && <p className="text-balance text-muted text-sm">{set.note}</p>}
      {set.courses.length > 0 && (
        <dl className="space-y-6 pt-5">
          {set.courses.map(({ title, dishes }) => (
            <div key={title}>
              <dt className="course-title justify-center pb-2">{title}</dt>
              {dishes.map((dish) => (
                <dd key={dish} className="dish">
                  <DishName name={dish} />
                </dd>
              ))}
            </div>
          ))}
        </dl>
      )}
    </article>
  );
}

function ALaCarte({ groups }: { groups: { title: string; dishes: Dish[] }[] }) {
  const filled = groups.filter(({ dishes }) => dishes.length > 0);
  if (filled.length === 0) return null;
  return (
    <Part title="À la carte">
      {filled.map(({ title, dishes }) => (
        <div key={title}>
          <h4 className="course-title pb-1">{title}</h4>
          <DishList dishes={dishes} />
        </div>
      ))}
    </Part>
  );
}

function DishList({ dishes }: { dishes: Dish[] }) {
  return (
    <ul className="divide-y divide-line">
      {dishes.map(({ name, price }) => (
        <li key={name} className="flex items-baseline justify-between gap-4 py-2.5">
          <span className="min-w-0 text-pretty">
            <DishName name={name} />
          </span>{" "}
          <span className="max-w-1/2 shrink-0 text-right font-semibold text-accent">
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

function DishName({ name }: { name: string }) {
  const [, dish, diet] = /^(.+) \((vegan|vegetarian)\)$/.exec(name) ?? [];
  if (!dish || !diet) return name;
  return (
    <>
      {dish}{" "}
      <span className="whitespace-nowrap text-good text-sm">
        <Leaf aria-hidden="true" size={13} className="mr-0.5 inline align-[-0.1em]" />
        {diet}
      </span>
    </>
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
    <div className="border-line border-t pt-4 text-muted text-sm">
      <p>
        From the newest official menu we found, from {menuDate}, in our own words. Checked{" "}
        {MENUS_CHECKED_ON}. {note} Dishes and prices change.
      </p>
      <p className="pt-2">We don't list allergens. Ask the restaurant before you order.</p>
      <a
        href={officialMenu}
        target="_blank"
        rel="noopener noreferrer"
        className="-mx-1.5 inline-flex min-h-[44px] items-center gap-2 rounded-lg px-1.5 py-2 text-accent underline underline-offset-4"
      >
        <ScrollText aria-hidden="true" size={18} className="shrink-0" />
        Open the official menu (PDF, new tab)
      </a>
    </div>
  );
}

const countOf = (count: number, one: string, many: string) =>
  `${count} ${count === 1 ? one : many}`;

function TripHint() {
  const { trip } = useTrip();
  if (trip.stage === "own") return null;
  return (
    <p className="rounded-2xl border border-line bg-paper p-4 text-muted text-sm">
      Add your trip to see roughly what a meal here would cost your group.
    </p>
  );
}

function GroupCost({ cost }: { cost: NonNullable<Menu["cost"]> }) {
  const { trip } = useTrip();
  if (trip.stage !== "own") return null;
  const { adults, children, underThrees, unknownAges, total } = mealCost(cost, trip.plan.party);
  return (
    <section className="rounded-2xl border border-line bg-paper p-4">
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
