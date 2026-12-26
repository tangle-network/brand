"use client";

import * as SwitchPrimitives from "@radix-ui/react-switch";
import * as React from "react";
import { focusRing } from "../lib/focus";
import { cn } from "../lib/utils";

const Switch = React.forwardRef<
  React.ElementRef<typeof SwitchPrimitives.Root>,
  React.ComponentPropsWithoutRef<typeof SwitchPrimitives.Root>
>(({ className, ...props }, ref) => (
  <SwitchPrimitives.Root
    className={cn(
      // Off is a filled grey track with a light thumb and no ring. The thumb clears 3:1 against the track in every
      // theme, which shows both the control and where the thumb stands. On light the track is the palest grey that
      // allows it, so off never looks heavier than on. On dark the track is a soft layer of ink.
      // On is an --accent-text track carrying a card-coloured thumb. Accent text
      // is held to text contrast on the card and the canvas, so the track's edge
      // and the thumb on it (the same pair, inverted) both clear 3:1 in every
      // theme. The bg-primary fill is tuned to carry white text and measured
      // 2.4:1 on the dark card, with a bg-background thumb at 2.5:1 on it.
      // brand's switch-contrast.test.ts asserts these pairs for every theme.
      // The transparent border keeps the thumb's inset, and forced colours draw it as the outline.
      // On a coarse pointer a transparent 44px hit area surrounds the 20px track,
      // as on InfoTip; the insets start inside the 2px border.
      "relative pointer-coarse:before:absolute pointer-coarse:before:-inset-x-1.5 pointer-coarse:before:-inset-y-3.5 pointer-coarse:before:content-['']",
      "peer inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-[background-color,box-shadow] disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-[var(--accent-text)] data-[state=unchecked]:bg-[light-dark(color-mix(in_srgb,hsl(var(--hsl-muted-foreground))_69%,hsl(var(--hsl-card))),hsl(var(--hsl-foreground)/0.2))]",
      focusRing,
      className,
    )}
    {...props}
    ref={ref}
  >
    <SwitchPrimitives.Thumb
      className={cn(
        "pointer-events-none block h-4 w-4 rounded-full shadow-lg ring-0 transition-[translate,background-color] data-[state=checked]:translate-x-4 data-[state=checked]:bg-card data-[state=unchecked]:translate-x-0 data-[state=unchecked]:bg-[light-dark(hsl(var(--hsl-card)),color-mix(in_srgb,hsl(var(--hsl-foreground))_25%,hsl(var(--hsl-muted-foreground))))] forced-colors:bg-[CanvasText]! forced-colors:forced-color-adjust-none",
      )}
    />
  </SwitchPrimitives.Root>
));
Switch.displayName = SwitchPrimitives.Root.displayName;

export { Switch };
