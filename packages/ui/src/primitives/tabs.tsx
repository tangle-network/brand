import * as TabsPrimitive from "@radix-ui/react-tabs";
import * as React from "react";
import { focusRing } from "../lib/focus";
import { tabsPresentation } from "../presentation";
import { cn } from "../lib/utils";

const Tabs = TabsPrimitive.Root;

// Keep the selection inside this strip. scrollIntoView also scrolls parent
// readers, which loses the place the user was comparing against.
function followPills(strip: HTMLElement, marker: HTMLElement | null) {
  let selected: HTMLElement | null = null;
  const reveal = (tab: HTMLElement) => {
    if (strip.scrollWidth <= strip.clientWidth) return;
    const left = tab.offsetLeft - strip.scrollLeft;
    const right = left + tab.offsetWidth - strip.clientWidth;
    if (left < 0) strip.scrollLeft += left;
    else if (right > 0) strip.scrollLeft += right;
  };
  const align = () => {
    const tab = strip.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]');
    if (marker) {
      marker.hidden = !tab;
      if (tab) {
        marker.style.transitionProperty = selected && selected !== tab ? "" : "none";
        marker.style.transform = `translate(${tab.offsetLeft}px, ${tab.offsetTop}px)`;
        marker.style.width = tab.offsetWidth + "px";
        marker.style.height = tab.offsetHeight + "px";
      }
    }
    selected = tab;
    if (tab) reveal(tab);
  };
  const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(align);
  const observe = () => {
    resize?.disconnect();
    resize?.observe(strip);
    // A sibling label changing width can displace the active tab.
    strip.querySelectorAll('[role="tab"]').forEach((tab) => resize?.observe(tab));
    align();
  };
  observe();
  // Radix owns both controlled and uncontrolled selection, including
  // changes initiated outside the tablist. Keep its keyboard handling.
  const changes = new MutationObserver((entries) => {
    if (entries.some((entry) => entry.type === "childList")) observe();
    else align();
  });
  changes.observe(strip, { childList: true, subtree: true, attributes: true, attributeFilter: ["aria-selected"] });
  return () => {
    changes.disconnect();
    resize?.disconnect();
  };
}

const TabsList = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.List>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.List> & {
    variant?: "default" | "pills" | "underline";
    /** Underline only: span the container and share it in equal cells, as a feed's tabs do. */
    fill?: boolean;
  }
>(({ className, variant = "default", fill = false, children, ...props }, ref) => {
  const strip = React.useRef<HTMLDivElement>(null);
  const marker = React.useRef<HTMLSpanElement>(null);
  React.useImperativeHandle(ref, () => strip.current!, [props.asChild]);
  const pill = variant === "pills";
  // A Radix Slot takes exactly one child. It keeps the static selected layer.
  const sliding = pill && !props.asChild;
  React.useLayoutEffect(() => {
    if (pill && strip.current) return followPills(strip.current, marker.current);
  }, [pill, sliding]);
  return (
    <TabsPrimitive.List
      ref={strip}
      className={cn(
        tabsPresentation.list[variant],
        fill && variant === "underline" && tabsPresentation.fill,
        pill && "relative isolate min-w-0 max-w-full overflow-x-auto overscroll-x-contain [scrollbar-width:none]",
        className,
      )}
      {...props}
    >
      {sliding ? <>
        <span aria-hidden="true" hidden ref={marker} data-tab-indicator=""
          className={cn(
            "pointer-events-none absolute top-0 left-0 -z-10 rounded-full bg-[var(--state-selected)]",
            "[&:not([hidden])~[role=tab][aria-selected=true]]:bg-transparent",
            "[transition:transform_var(--motion-control),width_var(--motion-control)] motion-reduce:transition-none",
          )}
        />
        {children}
      </> : children}
    </TabsPrimitive.List>
  );
});
TabsList.displayName = TabsPrimitive.List.displayName;

const TabsTrigger = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger> & {
    variant?: "default" | "pills" | "underline";
  }
>(({ className, variant = "default", asChild, children, ...props }, ref) => (
  // Selection (lib/interaction.ts): a raised thumb for default, the neutral
  // selected layer for pills. An underline tab darkens its label and draws an
  // accent bar under the label alone, so its label is wrapped unless the
  // caller renders its own element (asChild).
  <TabsPrimitive.Trigger
    ref={ref}
    asChild={asChild}
    className={cn(tabsPresentation.trigger[variant], className)}
    {...props}
  >
    {variant === "underline" && !asChild ? <span className={tabsPresentation.underlineLabel}>{children}</span> : children}
  </TabsPrimitive.Trigger>
));
TabsTrigger.displayName = TabsPrimitive.Trigger.displayName;

const TabsContent = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Content>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.Content
    ref={ref}
    className={cn(
      "mt-4",
      focusRing,
      "data-[state=active]:fade-in-0 data-[state=active]:slide-in-from-bottom-2 data-[state=active]:animate-in",
      className,
    )}
    {...props}
  />
));
TabsContent.displayName = TabsPrimitive.Content.displayName;

export { Tabs, TabsList, TabsTrigger, TabsContent };
