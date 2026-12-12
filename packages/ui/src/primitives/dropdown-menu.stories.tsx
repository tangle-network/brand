import type { Meta, StoryObj } from '@storybook/react'
import { ChevronDown, Settings, Terminal } from 'lucide-react'
import {
  ItemActions,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from './dropdown-menu'

const meta: Meta = {
  title: 'Primitives/DropdownMenu',
  parameters: { layout: 'centered', backgrounds: { default: 'dark' } },
}

export default meta
type Story = StoryObj

export const Default: Story = {
  name: 'Default',
  render: () => (
    <DropdownMenu defaultOpen>
      <DropdownMenuTrigger asChild>
        <button className="flex items-center gap-1.5 rounded-md border border-border bg-card px-3 py-2 text-sm text-foreground hover:bg-muted">
          Options
          <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-48">
        <DropdownMenuLabel>Session</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem>
            <Terminal className="mr-2 h-4 w-4" />
            Open terminal
            <DropdownMenuShortcut>⌘T</DropdownMenuShortcut>
          </DropdownMenuItem>
          <DropdownMenuItem>
            <Settings className="mr-2 h-4 w-4" />
            Configure
            <DropdownMenuShortcut>⌘,</DropdownMenuShortcut>
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem className="text-red-400 focus:text-red-400">
          Terminate session
          <DropdownMenuShortcut>⌘⌫</DropdownMenuShortcut>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  ),
}

export const DocumentActions: Story = {
  name: 'Links and commands',
  render: () => (
    <ItemActions defaultOpen label="More actions for design notes"
      links={[
        <a key="read" href="#document">Read notes</a>,
        <a key="history" href="#history">View history</a>,
      ]}
      commands={[{ label: 'Print', onSelect: () => window.print() }]} />
  ),
}

export const SessionRowMenu: Story = {
  name: 'Session Row Menu',
  render: () => (
    <ItemActions defaultOpen label="More actions for this session">
      <DropdownMenuItem>View logs</DropdownMenuItem>
      <DropdownMenuItem>Open shell</DropdownMenuItem>
      <DropdownMenuItem>Copy session ID</DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem>Restart</DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem className="text-red-400 focus:text-red-400">
        Terminate
      </DropdownMenuItem>
    </ItemActions>
  ),
}

export const RegionSelector: Story = {
  name: 'Region Selector',
  render: () => (
    <DropdownMenu defaultOpen>
      <DropdownMenuTrigger asChild>
        <button className="flex items-center gap-2 rounded-md border border-border bg-card px-3 py-2 text-sm text-foreground hover:bg-muted">
          <span className="h-2 w-2 rounded-full bg-green-400" />
          us-east-1
          <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-52">
        <DropdownMenuLabel className="text-xs text-muted-foreground font-normal">
          Regions
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem>
            <span className="mr-2 h-2 w-2 rounded-full bg-green-400" />
            us-east-1
            <DropdownMenuShortcut className="text-green-400">Online</DropdownMenuShortcut>
          </DropdownMenuItem>
          <DropdownMenuItem>
            <span className="mr-2 h-2 w-2 rounded-full bg-green-400" />
            us-west-2
            <DropdownMenuShortcut className="text-green-400">Online</DropdownMenuShortcut>
          </DropdownMenuItem>
          <DropdownMenuItem>
            <span className="mr-2 h-2 w-2 rounded-full bg-green-400" />
            eu-central-1
            <DropdownMenuShortcut className="text-green-400">Online</DropdownMenuShortcut>
          </DropdownMenuItem>
          <DropdownMenuItem disabled>
            <span className="mr-2 h-2 w-2 rounded-full bg-muted-foreground" />
            ap-southeast-1
            <DropdownMenuShortcut>Soon</DropdownMenuShortcut>
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  ),
}
