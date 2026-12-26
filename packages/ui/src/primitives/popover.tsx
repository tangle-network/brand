"use client";

import * as PopoverPrimitive from "@radix-ui/react-popover";
import * as React from "react";
import { useFitWindow } from "../lib/use-fit-window";
import { SurfaceMotion } from "../lib/surface-motion";
import { surfaceMotion } from "../lib/motion";
import { chatMenuSurface } from "../lib/interaction";
import { cn } from "../lib/utils";

const Popover = PopoverPrimitive.Root;

const PopoverTrigger = PopoverPrimitive.Trigger;

const PopoverAnchor = PopoverPrimitive.Anchor;

const PopoverClose = PopoverPrimitive.Close;

/**
 * A floating card anchored to its trigger, on the same surface, border and
 * shadow as `DropdownMenuContent`. Width defaults to 18rem; pass a width class
 * for wider content and keep long text wrapping inside it.
 */
const PopoverContent = React.forwardRef<
  React.ElementRef<typeof PopoverPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof PopoverPrimitive.Content> & { container?: HTMLElement | null }
>(({ className, align = "center", sideOffset = 4, asChild, children, container, onCloseAutoFocus, ...props }, ref) => {
  const fitted = useFitWindow(ref);
  return <PopoverPrimitive.Portal container={container}>
    <PopoverPrimitive.Content
      ref={fitted}
      align={align}
      sideOffset={sideOffset}
      onCloseAutoFocus={event => {
        onCloseAutoFocus?.(event);
        // A second control may have taken focus while this surface finished exiting.
        const panel = event.currentTarget as HTMLElement;
        const { activeElement, body } = panel.ownerDocument;
        if (activeElement && activeElement !== body && !panel.contains(activeElement)) event.preventDefault();
      }}
      className={cn(
        "z-50 max-h-[var(--radix-popover-content-available-height)] w-72 max-w-[calc(100vw-2rem)] origin-(--radix-popover-content-transform-origin) p-4 outline-hidden",
        chatMenuSurface,
        surfaceMotion,
        className,
      )}
      {...props}
      asChild
    ><SurfaceMotion kind="popover" asChild={asChild}>{children}</SurfaceMotion></PopoverPrimitive.Content>
  </PopoverPrimitive.Portal>;
});
PopoverContent.displayName = PopoverPrimitive.Content.displayName;

export { Popover, PopoverAnchor, PopoverClose, PopoverContent, PopoverTrigger };
