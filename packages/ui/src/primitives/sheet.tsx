"use client";

import * as SheetPrimitive from "@radix-ui/react-dialog";
import { cva, type VariantProps } from "class-variance-authority";
import { X } from "lucide-react";
import * as React from "react";
import { SurfaceMotion } from "../lib/surface-motion";
import { controlMotion, surfaceMotion } from "../lib/motion";
import { fitsWindow } from "../lib/fit-window";
import { useFitWindow } from "../lib/use-fit-window";
import { focusRing } from "../lib/focus";
import { useOpenerFocus } from "../lib/opener-focus";
import { cn } from "../lib/utils";

/** A dialog that slides in from an edge: a mobile nav drawer or a side panel. */
const Sheet = SheetPrimitive.Root;

const SheetTrigger = SheetPrimitive.Trigger;

const SheetClose = SheetPrimitive.Close;

const SheetPortal = SheetPrimitive.Portal;

const SheetOverlay = React.forwardRef<
  React.ElementRef<typeof SheetPrimitive.Overlay>,
  React.ComponentPropsWithoutRef<typeof SheetPrimitive.Overlay>
>(({ className, asChild, children, ...props }, ref) => (
  <SheetPrimitive.Overlay
    ref={ref}
    className={cn(
      "fixed inset-0 z-50 bg-black/40",
      surfaceMotion,
      className,
    )}
    {...props}
    asChild
  ><SurfaceMotion kind="overlay" asChild={asChild}>{children}</SurfaceMotion></SheetPrimitive.Overlay>
));
SheetOverlay.displayName = SheetPrimitive.Overlay.displayName;

/** A side panel as wide as the screen is a page there, so it is square. */
const squarePage = "[&.inset-0]:rounded-none max-sm:[&.w-full]:rounded-none";

const sheetVariants = cva(
  [
    "fixed z-50 flex flex-col gap-4 overflow-hidden bg-popover text-popover-foreground shadow-[0_0_0_1px_hsl(var(--border)),var(--shadow-overlay)]",
    surfaceMotion,
  ],
  {
    variants: {
      side: {
        right:
          `top-[var(--visible-top,0px)] right-0 bottom-0 h-full max-h-[var(--visible-height,100%)] w-3/4 rounded-l-[var(--radius-container)] sm:max-w-sm ${squarePage}`,
        left: `top-[var(--visible-top,0px)] bottom-0 left-0 h-full max-h-[var(--visible-height,100%)] w-3/4 rounded-r-[var(--radius-container)] sm:max-w-sm ${squarePage}`,
        top: `inset-x-0 top-[var(--visible-top,0px)] h-auto ${fitsWindow} rounded-b-[var(--radius-container)]`,
        bottom:
          `inset-x-0 bottom-[var(--visible-bottom,0px)] h-auto ${fitsWindow} rounded-t-[var(--radius-container)]`,
      },
    },
    defaultVariants: { side: "right" },
  },
);

const SheetContent = React.forwardRef<
  React.ElementRef<typeof SheetPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof SheetPrimitive.Content> &
    VariantProps<typeof sheetVariants> & {
      /** Hide only the built-in close button; Escape and outside clicks still dismiss. */
      hideCloseButton?: boolean;
    }
>(({ className, children, side = "right", hideCloseButton = false, asChild, ...props }, ref) => {
  // A tap can land on the backdrop before Radix installs its document listener.
  // Give the backdrop a direct close action unless the caller owns outside
  // interactions. Leave vetoes, right-clicks and nested controls to Radix.
  const overlay = React.useRef<HTMLDivElement>(null);
  const pressedOverlay = React.useRef<HTMLDivElement | null>(null);
  const focus = useOpenerFocus(props);
  const fitted = useFitWindow(ref);
  const direct = !props.onInteractOutside && !props.onPointerDownOutside;
  return (
    <SheetPortal>
      {direct ? (
        <SheetClose asChild>
          <SheetOverlay
            ref={overlay}
            onPointerDown={event => {
              pressedOverlay.current = event.target === event.currentTarget && event.isPrimary && event.button === 0 && !event.ctrlKey
                ? event.currentTarget : null;
            }}
            onPointerCancel={() => { pressedOverlay.current = null; }}
            onClick={event => {
              // A menu can open on touch-down and redirect the resulting click
              // to the backdrop. Only dismiss a press that also began here.
              const startedHere = pressedOverlay.current === event.currentTarget;
              pressedOverlay.current = null;
              if (!startedHere || event.target !== event.currentTarget || event.button !== 0 || event.ctrlKey) event.preventDefault();
            }}
          />
        </SheetClose>
      ) : <SheetOverlay />}
      <SheetPrimitive.Content
        ref={fitted}
        onPointerDownOutside={event => {
          // Only the close action above should notify a controlled parent.
          if (event.target === overlay.current) event.preventDefault();
        }}
        className={cn(sheetVariants({ side }), className)}
        {...props}
        {...focus}
        asChild
      >
        <SurfaceMotion kind="sheet" side={side ?? "right"} asChild={asChild}>
          {children}
          {!hideCloseButton && (
            <SheetPrimitive.Close
              data-dialog-part="close"
              className={cn(
                "absolute top-4 right-4 rounded-sm text-muted-foreground opacity-70 transition-[opacity,box-shadow] hover:opacity-100 focus-visible:opacity-100 disabled:pointer-events-none",
                controlMotion,
                focusRing,
              )}
            >
              <X className="size-4" />
              <span className="sr-only">Close</span>
            </SheetPrimitive.Close>
          )}
        </SurfaceMotion>
      </SheetPrimitive.Content>
    </SheetPortal>
  );
});
SheetContent.displayName = SheetPrimitive.Content.displayName;

const SheetHeader = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div data-dialog-part="header" className={cn("flex flex-col gap-1.5 p-4 pr-10", className)} {...props} />
);
SheetHeader.displayName = "SheetHeader";

const SheetFooter = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div data-dialog-part="footer" className={cn("mt-auto flex flex-col gap-2 p-4", className)} {...props} />
);
SheetFooter.displayName = "SheetFooter";

const SheetTitle = React.forwardRef<
  React.ElementRef<typeof SheetPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof SheetPrimitive.Title>
>(({ className, ...props }, ref) => (
  <SheetPrimitive.Title
    ref={ref}
    data-dialog-part="title"
    className={cn("font-semibold text-base text-foreground leading-tight", className)}
    {...props}
  />
));
SheetTitle.displayName = SheetPrimitive.Title.displayName;

const SheetDescription = React.forwardRef<
  React.ElementRef<typeof SheetPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof SheetPrimitive.Description>
>(({ className, ...props }, ref) => (
  <SheetPrimitive.Description
    ref={ref}
    className={cn("text-muted-foreground text-sm", className)}
    {...props}
  />
));
SheetDescription.displayName = SheetPrimitive.Description.displayName;

export {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetOverlay,
  SheetPortal,
  SheetTitle,
  SheetTrigger,
};
