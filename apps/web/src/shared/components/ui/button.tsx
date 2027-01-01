import { Button as SdkButton } from "@ui-sdk/react/button";
import { Check, Plus } from "lucide-react";
import type { ReactNode } from "react";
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

export function WholeRowButton({
  label,
  onPress,
  children,
}: {
  label: string;
  onPress: () => void;
  children: ReactNode;
}) {
  return (
    <SdkButton
      aria-label={label}
      onClick={onPress}
      className="grid size-[44px] shrink-0 place-items-center rounded-full text-accent after:absolute after:inset-0 hover:bg-paper"
    >
      {children}
    </SdkButton>
  );
}

export function TabBarAdd({ onPress }: { onPress: () => void }) {
  return (
    <SdkButton
      aria-label="Add to your day"
      onClick={onPress}
      className="grid size-[50px] place-items-center rounded-full bg-accent bg-linear-to-r from-accent to-accent-end text-on-accent ring-on-fill"
    >
      <Plus aria-hidden="true" size={26} strokeWidth={2.4} />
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

export function SdkRow({
  className,
  onPress,
  children,
}: {
  className: string;
  onPress: () => void;
  children: ReactNode;
}) {
  return (
    <SdkButton type="button" className={className} onClick={onPress}>
      {children}
    </SdkButton>
  );
}

export function CornerButton({
  name,
  added,
  onPress,
}: {
  name: string;
  added: boolean;
  onPress: () => void;
}) {
  return (
    <SdkButton
      type="button"
      aria-label={`Add ${name} to your day`}
      aria-pressed={added}
      onClick={onPress}
      className="grid size-[44px] place-items-center rounded-full"
    >
      <span
        className={`grid size-[28px] place-items-center rounded-full ring-3 ring-surface ${added ? "bg-good text-surface" : "bg-accent text-on-accent"}`}
      >
        {added ? <Check aria-hidden="true" size={18} /> : <Plus aria-hidden="true" size={18} />}
      </span>
    </SdkButton>
  );
}
