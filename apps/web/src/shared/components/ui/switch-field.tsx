import { Field, FieldDescription, FieldLabel } from "@ui-sdk/react/field";
import { Switch, SwitchThumb } from "@ui-sdk/react/switch";
import { Star } from "lucide-react";

export function SwitchField({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <Field className="flex min-h-12 items-center justify-between gap-4">
      <div>
        <FieldLabel className="font-medium">{label}</FieldLabel>
        {description && (
          <FieldDescription className="text-muted text-sm">{description}</FieldDescription>
        )}
      </div>
      <Switch
        checked={checked}
        onCheckedChange={(next) => onChange(next)}
        className="star-switch relative h-[36px] w-[68px] shrink-0 rounded-full outline-offset-2 after:absolute after:-inset-[5px]"
      >
        <span aria-hidden="true" className="trails" />
        <SwitchThumb className="thumb">
          <Star aria-hidden="true" size={26} strokeWidth={1.9} className="star" />
        </SwitchThumb>
      </Switch>
    </Field>
  );
}
