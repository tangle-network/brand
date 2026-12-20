import type { Meta, StoryObj } from '@storybook/react'
import { ChevronRight } from 'lucide-react'
import { useState } from 'react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from './alert-dialog'
import { Button } from './button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from './collapsible'
import {
  ContextMenu,
  ContextMenuCheckboxItem,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuTrigger,
} from './context-menu'
import { Popover, PopoverContent, PopoverTrigger } from './popover'
import { Field } from './field'
import { Slider } from './slider'

const meta: Meta = {
  title: 'Primitives/Popover, Collapsible, AlertDialog, ContextMenu, Slider',
  parameters: { layout: 'centered' },
}

export default meta
type Story = StoryObj

const LONG_NAME = 'customer-onboarding-agent-with-a-very-long-project-name-that-never-wraps-on-its-own'

export const PopoverWithLongContent: Story = {
  render: () => (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline">Project details</Button>
      </PopoverTrigger>
      <PopoverContent className="[overflow-wrap:anywhere]">
        <p className="font-medium text-sm">{LONG_NAME}</p>
        <p className="mt-1 text-muted-foreground text-sm">Created by a teammate. Last deployed from the develop branch.</p>
      </PopoverContent>
    </Popover>
  ),
}

export const CollapsibleSection: Story = {
  render: () => (
    <Collapsible className="w-80">
      <CollapsibleTrigger className="group flex w-full items-center gap-2 text-sm">
        <ChevronRight className="size-4 transition-transform group-data-[state=open]:rotate-90" />
        Advanced settings
      </CollapsibleTrigger>
      <CollapsibleContent className="mt-2 text-muted-foreground text-sm">
        Retry each failed step once before the run is marked failed.
      </CollapsibleContent>
    </Collapsible>
  ),
}

export const DestructiveConfirm: Story = {
  render: () => (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="destructive">Delete project</Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete {LONG_NAME}?</AlertDialogTitle>
          <AlertDialogDescription>Its sandboxes stop and its deployments are removed.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction tone="destructive">Delete</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  ),
}

function FileActions() {
  const [showHidden, setShowHidden] = useState(true)
  return (
    <ContextMenu>
      <ContextMenuTrigger className="flex h-24 w-72 items-center justify-center rounded-lg border border-border border-dashed text-muted-foreground text-sm">
        Right-click this file
      </ContextMenuTrigger>
      <ContextMenuContent className="w-56">
        <ContextMenuItem>
          Rename <ContextMenuShortcut>F2</ContextMenuShortcut>
        </ContextMenuItem>
        <ContextMenuItem>Copy path</ContextMenuItem>
        <ContextMenuCheckboxItem checked={showHidden} onCheckedChange={value => setShowHidden(value === true)}>Show hidden files</ContextMenuCheckboxItem>
        <ContextMenuSeparator />
        <ContextMenuItem tone="destructive">Delete</ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  )
}

export const FileContextMenu: Story = { render: () => <FileActions /> }

function RangeDemo() {
  const [value, setValue] = useState([20, 80])
  return (
    <Field label="Range" htmlFor="range" value={`${value[0]} to ${value[1]}`} className="w-72">
      <Slider value={value} onValueChange={setValue} thumbLabels={['Minimum', 'Maximum']} />
    </Field>
  )
}

function LimitsDemo() {
  const [budget, setBudget] = useState([1])
  const [hours, setHours] = useState([1])
  const hoursLabel = (h: number) => (h < 1 ? `${Math.round(h * 60)}m` : `${h}h`)
  return (
    <div className="w-[min(24rem,calc(100vw-2rem))] space-y-6">
      <Field label="Budget" htmlFor="budget" value={`$${budget[0]}`}>
        <Slider scale="log" min={1} max={100} step={1} value={budget} onValueChange={setBudget}
          marks={[1, 2, 5, 10, 20, 50, 100]} formatValue={(v) => `$${v}`} />
      </Field>
      <Field label="Time limit" htmlFor="time-limit" value={hoursLabel(hours[0])}>
        <Slider scale="log" min={0.5} max={72} step={0.5} value={hours} onValueChange={setHours}
          marks={[0.5, 1, 2, 4, 8, 12, 24, 48, 72]} formatValue={hoursLabel} />
      </Field>
    </div>
  )
}

export const Sliders: Story = {
  render: () => (
    <div className="flex flex-col gap-8">
      <Slider aria-label="Temperature" defaultValue={[40]} className="w-72" />
      <RangeDemo />
      <Slider aria-label="Disabled" defaultValue={[60]} disabled className="w-72" />
      <LimitsDemo />
    </div>
  ),
}
