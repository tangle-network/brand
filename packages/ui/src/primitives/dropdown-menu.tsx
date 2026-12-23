import * as DropdownMenuPrimitive from "@radix-ui/react-dropdown-menu";
import { Check, ChevronRight, Ellipsis } from "lucide-react";
import * as React from "react";
import { menuIndicator, menuRow, menuShortcut, menuSurface, subMenuPosition } from "../lib/interaction";
import { cn } from "../lib/utils";
import { Button } from "./button";

const DropdownMenu = DropdownMenuPrimitive.Root;

const DropdownMenuTrigger = DropdownMenuPrimitive.Trigger;

const DropdownMenuGroup = DropdownMenuPrimitive.Group;

const DropdownMenuPortal = DropdownMenuPrimitive.Portal;

const DropdownMenuSub = DropdownMenuPrimitive.Sub;

const DropdownMenuRadioGroup = DropdownMenuPrimitive.RadioGroup;

const DropdownMenuSubTrigger = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.SubTrigger>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.SubTrigger> & {
    inset?: boolean;
  }
>(({ className, inset, children, ...props }, ref) => (
  <DropdownMenuPrimitive.SubTrigger
    ref={ref}
    className={cn(
      menuRow,
      inset && "pl-8",
      className,
    )}
    {...props}
  >
    {children}
    <ChevronRight className="ml-auto h-4 w-4" />
  </DropdownMenuPrimitive.SubTrigger>
));
DropdownMenuSubTrigger.displayName =
  DropdownMenuPrimitive.SubTrigger.displayName;

// Radix names a menu after its trigger, and that beats an `aria-label`. A menu given its own name keeps it.
const ownName = (props: { "aria-label"?: string }) => props["aria-label"] ? { "aria-labelledby": undefined } : {};

const DropdownMenuSubContent = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.SubContent>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.SubContent>
>(({ className, ...props }, ref) => (
  <DropdownMenuPrimitive.SubContent
    ref={ref}
    className={cn(menuSurface, subMenuPosition, className)}
    {...ownName(props)}
    {...props}
  />
));
DropdownMenuSubContent.displayName =
  DropdownMenuPrimitive.SubContent.displayName;

const DropdownMenuContent = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Content>
>(({ className, sideOffset = 4, onPointerDown, onCloseAutoFocus, ...props }, ref) => {
  // The trigger, once a pointer has pressed in the menu.
  const pressed = React.useRef<HTMLElement>(null);
  return (
    <DropdownMenuPrimitive.Portal>
      <DropdownMenuPrimitive.Content
        ref={ref}
        sideOffset={sideOffset}
        // A choice made with a pointer returns focus to the trigger without the keyboard ring.
        onPointerDown={(event) => {
          pressed.current = document.querySelector<HTMLElement>(`[aria-controls="${event.currentTarget.id}"]`);
          onPointerDown?.(event);
        }}
        onCloseAutoFocus={(event) => {
          const trigger = pressed.current;
          pressed.current = null;
          onCloseAutoFocus?.(event);
          if (!trigger || event.defaultPrevented || document.activeElement !== document.body) return;
          event.preventDefault();
          trigger.focus({ focusVisible: false });
        }}
        className={cn(menuSurface, className)}
        {...ownName(props)}
        {...props}
      />
    </DropdownMenuPrimitive.Portal>
  );
});
DropdownMenuContent.displayName = DropdownMenuPrimitive.Content.displayName;

type ItemCommand = {
  label: string;
  icon?: React.ReactNode;
  onSelect: () => void;
};

type ActionContent =
  | { links: readonly (React.ReactElement | false | null | undefined)[]; commands?: readonly ItemCommand[]; children?: never }
  | { children: React.ReactNode; links?: never; commands?: never };

export type ItemActionsProps = ActionContent & {
  variant?: "ghost" | "outline";
  defaultOpen?: boolean;
  onCloseAutoFocus?: React.ComponentProps<typeof DropdownMenuContent>["onCloseAutoFocus"];
} & (
  | { label: string; titleId?: never }
  | { label?: never; titleId: string }
);

/** Keep one primary action visible. Put the rest in a menu named for the row. */
export const ItemActions = React.forwardRef<HTMLButtonElement, ItemActionsProps>(
  ({ label, titleId, variant = "ghost", links, commands, children, defaultOpen, onCloseAutoFocus }, ref) => {
    const id = React.useId();
    const destinations = links?.filter(React.isValidElement);
    if (links && !destinations?.length && !commands?.length) return null;
    return (
      <DropdownMenu defaultOpen={defaultOpen}>
        <DropdownMenuTrigger asChild>
          <Button type="button" ref={ref} id={id} variant={variant} size="icon"
            aria-label={label ?? "More actions"} aria-labelledby={titleId ? `${id} ${titleId}` : undefined}>
            <Ellipsis aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" aria-labelledby={id} onCloseAutoFocus={onCloseAutoFocus}
          className="min-w-44 max-w-72">
          {destinations?.map((link, i) => (
            <DropdownMenuItem key={link.key ?? i} asChild className="gap-2">{link}</DropdownMenuItem>
          ))}
          {!!destinations?.length && !!commands?.length && <DropdownMenuSeparator />}
          {commands?.map(command => (
            <DropdownMenuItem key={command.label} className="gap-2" onSelect={command.onSelect}>
              {command.icon}{command.label}
            </DropdownMenuItem>
          ))}
          {children}
        </DropdownMenuContent>
      </DropdownMenu>
    );
  },
);
ItemActions.displayName = "ItemActions";

const DropdownMenuItem = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Item> & {
    inset?: boolean;
  }
>(({ className, inset, ...props }, ref) => (
  <DropdownMenuPrimitive.Item
    ref={ref}
    className={cn(menuRow, inset && "pl-8", className)}
    {...props}
  />
));
DropdownMenuItem.displayName = DropdownMenuPrimitive.Item.displayName;

const DropdownMenuCheckboxItem = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.CheckboxItem>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.CheckboxItem>
>(({ className, children, checked, ...props }, ref) => (
  <DropdownMenuPrimitive.CheckboxItem
    ref={ref}
    className={cn(menuRow, className)}
    checked={checked}
    {...props}
  >
    {children}
    <DropdownMenuPrimitive.ItemIndicator className={menuIndicator}>
      <Check aria-hidden="true" />
    </DropdownMenuPrimitive.ItemIndicator>
  </DropdownMenuPrimitive.CheckboxItem>
));
DropdownMenuCheckboxItem.displayName =
  DropdownMenuPrimitive.CheckboxItem.displayName;

const DropdownMenuRadioItem = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.RadioItem>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.RadioItem> & { showIndicator?: boolean }
>(({ className, children, showIndicator = true, ...props }, ref) => (
  <DropdownMenuPrimitive.RadioItem
    ref={ref}
    className={cn(menuRow, className)}
    {...props}
  >
    {children}
    {showIndicator && <DropdownMenuPrimitive.ItemIndicator className={menuIndicator}>
      <Check aria-hidden="true" />
    </DropdownMenuPrimitive.ItemIndicator>}
  </DropdownMenuPrimitive.RadioItem>
));
DropdownMenuRadioItem.displayName = DropdownMenuPrimitive.RadioItem.displayName;

const DropdownMenuLabel = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.Label>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Label> & {
    inset?: boolean;
  }
>(({ className, inset, ...props }, ref) => (
  <DropdownMenuPrimitive.Label
    ref={ref}
    className={cn(
      "px-3 py-1.5 font-semibold text-sm",
      inset && "pl-8",
      className,
    )}
    {...props}
  />
));
DropdownMenuLabel.displayName = DropdownMenuPrimitive.Label.displayName;

const DropdownMenuSeparator = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.Separator>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Separator>
>(({ className, ...props }, ref) => (
  <DropdownMenuPrimitive.Separator
    ref={ref}
    className={cn("-mx-1 my-1 h-px bg-[var(--border-strong)]", className)}
    {...props}
  />
));
DropdownMenuSeparator.displayName = DropdownMenuPrimitive.Separator.displayName;

/** Context beside the action label. Long descriptions yield space to keyboard hints. */
function DropdownMenuDetail({ className, ...props }: React.HTMLAttributes<HTMLSpanElement>) {
  return <span className={cn("min-w-0 truncate font-normal text-[color:var(--chat-muted)]", className)} {...props} />;
}

const DropdownMenuShortcut = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLSpanElement>) => {
  return (
    <span
      className={cn(menuShortcut, className)}
      {...props}
    />
  );
};
DropdownMenuShortcut.displayName = "DropdownMenuShortcut";

export {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuCheckboxItem,
  DropdownMenuRadioItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuDetail,
  DropdownMenuGroup,
  DropdownMenuPortal,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuRadioGroup,
};
