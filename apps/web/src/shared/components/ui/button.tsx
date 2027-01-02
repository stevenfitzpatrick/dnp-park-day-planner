import { Button as SdkButton } from "@ui-sdk/react/button";
import { Plus } from "lucide-react";
import type { ReactNode, Ref } from "react";
import { Link } from "react-router";
import { focusOnMount } from "@/shared/utils/focus.ts";

const buttonStyles = {
  primary:
    "border border-transparent bg-accent bg-linear-to-r from-accent to-accent-end text-on-accent ring-on-fill hover:to-accent",
  secondary: "border border-field bg-surface text-ink hover:bg-paper",
  onNight:
    "border border-white/70 text-white press-on-fill hover:bg-white/15 focus-visible:outline-sun",
  quiet: "text-accent underline decoration-current/50 underline-offset-4 hover:decoration-current",
};

export const buttonClass = (variant: keyof typeof buttonStyles) =>
  `inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-3 font-semibold ${buttonStyles[variant]}`;

export function Button({
  variant = "secondary",
  type = "button",
  form,
  onClick,
  children,
}: {
  variant?: keyof typeof buttonStyles;
  type?: "button" | "submit";
  form?: string;
  onClick?: () => void;
  children: ReactNode;
}) {
  return (
    <SdkButton
      type={type}
      form={form}
      {...(onClick && { onClick })}
      className={buttonClass(variant)}
    >
      {children}
    </SdkButton>
  );
}

export function ButtonLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link viewTransition to={to} className={buttonClass("secondary")}>
      {children}
    </Link>
  );
}

export const addButtonClass =
  "inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-2 font-semibold text-accent text-sm hover:bg-paper";

export function AddButton({
  ref,
  onPress,
  children,
}: {
  ref?: Ref<HTMLButtonElement>;
  onPress: () => void;
  children: ReactNode;
}) {
  return (
    <SdkButton ref={ref} onClick={onPress} className={addButtonClass}>
      <Plus aria-hidden="true" size={18} className="shrink-0" />
      <span>{children}</span>
    </SdkButton>
  );
}

/** A bigger place to tap for a button that keyboards and screen readers reach elsewhere. */
export function TapArea({ onPress }: { onPress: () => void }) {
  return (
    <SdkButton tabIndex={-1} aria-hidden="true" onClick={onPress} className="absolute inset-0" />
  );
}

const iconButtonStyles = {
  onNight: "text-white press-on-fill hover:bg-white/15 focus-visible:outline-sun",
  onCard: "text-accent hover:bg-paper",
};

export const iconButtonClass = (variant: keyof typeof iconButtonStyles) =>
  `grid size-[44px] shrink-0 place-items-center rounded-full ${iconButtonStyles[variant]}`;

export function IconButton({
  label,
  variant = "onNight",
  takesFocus = false,
  onPress,
  children,
}: {
  label: string;
  variant?: keyof typeof iconButtonStyles;
  takesFocus?: boolean;
  onPress: (button: Element) => void;
  children: ReactNode;
}) {
  return (
    <SdkButton
      ref={takesFocus ? focusOnMount : undefined}
      aria-label={label}
      title={label}
      onClick={(event) => onPress(event.currentTarget)}
      className={iconButtonClass(variant)}
    >
      {children}
    </SdkButton>
  );
}

const brightButtonStyles = {
  tabBar: "size-[50px]",
  floating: "fixed right-6 bottom-6 z-30 size-[56px] shadow-scene phone:hidden",
};

export function BrightButton({
  id,
  label,
  place,
  isHidden = false,
  onPress,
  children,
}: {
  id?: string;
  label: string;
  place: keyof typeof brightButtonStyles;
  isHidden?: boolean;
  onPress: () => void;
  children: ReactNode;
}) {
  return (
    <SdkButton
      id={id}
      aria-label={label}
      title={label}
      onClick={onPress}
      className={`${isHidden ? "invisible" : ""} grid place-items-center rounded-full bg-accent bg-linear-to-r from-accent to-accent-end text-on-accent ring-on-fill ${brightButtonStyles[place]}`}
    >
      {children}
    </SdkButton>
  );
}

export function RowButton({
  onPress,
  className = "",
  children,
}: {
  onPress: () => void;
  className?: string;
  children: ReactNode;
}) {
  return (
    <SdkButton
      onClick={onPress}
      className={`card-row min-h-[44px] whitespace-normal rounded-xl text-left hover:bg-paper ${className}`}
    >
      {children}
    </SdkButton>
  );
}

export function AccountButton({ onPress, children }: { onPress: () => void; children: ReactNode }) {
  return (
    <SdkButton
      onClick={onPress}
      className="grid min-h-[44px] min-w-[44px] shrink-0 place-content-center justify-items-center gap-0.5 rounded-full text-white press-on-fill hover:bg-white/15 focus-visible:outline-sun desk:min-h-12 desk:border desk:border-white/70 desk:px-3"
    >
      {children}
    </SdkButton>
  );
}
