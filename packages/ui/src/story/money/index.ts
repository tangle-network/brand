// Money story components: what a machine costs for a day, the bill that stops at its cap, and the painted stage they sit on.
// Import `@tangle-network/ui/styles/story-money.css` once, after Brand, where they render.
export { PriceDay, priceDayRows, type PriceDayProps, type PriceRow } from './price-day';
export { CapBill, capAnchors, chargeRows, machineGroups, type CapBillProps, type CapCall, type CapCharge, type CapMachine, type ChargeRow, type MachineGroup } from './cap-bill';
export { PaintingStage, paintings, type Painting, type PaintingName, type PaintingStageProps } from './painting-stage';
export type { NamedLogo } from './loop';
