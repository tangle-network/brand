import * as TabsPrimitive from "@radix-ui/react-tabs";
import * as React from "react";
import { focusRing } from "../lib/focus";
import { tabsPresentation } from "../presentation";
import { cn } from "../lib/utils";

const Tabs = TabsPrimitive.Root;

const TabsList = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.List>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.List> & {
    variant?: "default" | "pills" | "underline";
    /** Underline only: span the container and share it in equal cells, as a feed's tabs do. */
    fill?: boolean;
  }
>(({ className, variant = "default", fill = false, ...props }, ref) => (
  <TabsPrimitive.List
    ref={ref}
    className={cn(tabsPresentation.list[variant], fill && variant === "underline" && tabsPresentation.fill, className)}
    {...props}
  />
));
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
