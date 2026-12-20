import * as DropdownMenuPrimitive from "@radix-ui/react-dropdown-menu";
import { Check, ChevronRight, Ellipsis } from "lucide-react";
import * as React from "react";
import { chatMenuSurface } from "../lib/interaction";
import { cn } from "../lib/utils";
import { Button } from "./button";

const DropdownMenu = DropdownMenuPrimitive.Root;

const DropdownMenuTrigger = DropdownMenuPrimitive.Trigger;

const DropdownMenuGroup = DropdownMenuPrimitive.Group;

const DropdownMenuPortal = DropdownMenuPrimitive.Portal;

const DropdownMenuSub = DropdownMenuPrimitive.Sub;

const DropdownMenuRadioGroup = DropdownMenuPrimitive.RadioGroup;

// One surface for a menu and its submenus, one row for its items.
const menuRow = cn(
  "relative flex min-h-10 min-w-0 cursor-pointer select-none items-center gap-3 rounded-[10px] px-3 py-1.5 text-[15px] wrap-anywhere outline-none transition-colors",
  "hover:bg-[var(--chat-menu-hover)] data-[highlighted]:bg-[var(--chat-menu-hover)] data-[state=open]:bg-[var(--chat-menu-hover)]",
  "data-[state=checked]:font-semibold data-[state=checked]:text-[color:var(--chat-gold)]",
  "focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-[var(--chat-focus)] focus-visible:-outline-offset-2",
  "data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
);
const menuSurface = cn(
  "z-50 min-w-32 max-w-[calc(100vw-1rem)] max-h-[var(--radix-dropdown-menu-content-available-height)] overflow-auto p-1.5",
  chatMenuSurface,
  "data-[state=closed]:animate-out data-[state=open]:animate-in",
  "data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
  "data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95",
  "data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2",
  "data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2",
);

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

const DropdownMenuSubContent = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.SubContent>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.SubContent>
>(({ className, ...props }, ref) => (
  <DropdownMenuPrimitive.SubContent
    ref={ref}
    // On a narrow screen the second level overlaps its trigger just enough to fit.
    // translate is independent of the scale/slide transform used on entry.
    className={cn(
      menuSurface,
      "data-[side=right]:translate-x-[min(0px,calc(var(--radix-dropdown-menu-content-available-width)-100%))]",
      "data-[side=left]:translate-x-[max(0px,calc(100%-var(--radix-dropdown-menu-content-available-width)))]",
      className,
    )}
    {...props}
  />
));
DropdownMenuSubContent.displayName =
  DropdownMenuPrimitive.SubContent.displayName;

const DropdownMenuContent = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Content>
>(({ className, sideOffset = 4, onPointerDown, onCloseAutoFocus, ...props }, ref) => (
  <DropdownMenuPrimitive.Portal>
    <DropdownMenuPrimitive.Content
      ref={ref}
      sideOffset={sideOffset}
      // A choice made with a pointer returns focus to the trigger without the keyboard ring.
      onPointerDown={(event) => { event.currentTarget.dataset.pointer = ""; onPointerDown?.(event); }}
      onCloseAutoFocus={(event) => {
        const content = event.currentTarget as HTMLElement;
        onCloseAutoFocus?.(event);
        if (content.dataset.pointer === undefined || event.defaultPrevented || document.activeElement !== document.body) return;
        event.preventDefault();
        document.getElementById(content.getAttribute("aria-labelledby") ?? "")?.focus({ focusVisible: false });
      }}
      className={cn(menuSurface, className)}
      {...props}
    />
  </DropdownMenuPrimitive.Portal>
));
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
    <DropdownMenuPrimitive.ItemIndicator className="ml-auto inline-flex shrink-0">
      <Check aria-hidden="true" className="size-4" />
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
    {showIndicator && <DropdownMenuPrimitive.ItemIndicator className="ml-auto inline-flex shrink-0">
      <Check aria-hidden="true" className="size-4" />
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
      className={cn("ml-auto shrink-0 rounded-[7px] bg-[var(--chat-chip)] px-[7px] py-[3px] font-mono text-xs text-[color:var(--chat-ink)]", className)}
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
