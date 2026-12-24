import { expect, userEvent, within } from "storybook/test"
import type { Meta, StoryObj } from "@storybook/react"
import "../styles/marketing.css"
import { SiteFooter, SiteNav, tangleSite } from "./index"

const viewport = { options: {
  desktop: { name: "Desktop 1440", styles: { width: "1440px", height: "900px" } },
  phone: { name: "Phone 390", styles: { width: "390px", height: "844px" } },
} }
const meta: Meta = { title: "Marketing/Site frame", parameters: { layout: "fullscreen", viewport } }
export default meta
type Story = StoryObj

const site = tangleSite()
const products = { label: "Products", links: site.products }
const columns = [
  { heading: "Products", links: site.products },
  { heading: "Developers", links: site.developers },
  { heading: "Company", links: site.company },
  { heading: "Trust", links: site.trust },
]
const page = (nav: React.ReactNode) => (
  <div style={{ background: "var(--bg-root)" }}>
    {nav}
    <main style={{ minHeight: "60vh" }} />
    <SiteFooter home={site.home} email="hello@tangle.tools" columns={columns} />
  </div>
)

/** The company site: menus, plain links and the two actions. */
export const Company: Story = {
  globals: { viewport: { value: "desktop" } },
  render: () => page(
    <SiteNav menus={[products]} current="/pricing/" links={[{ label: "Benchmarks", href: "/benchmarks/" }, { label: "Pricing", href: "/pricing/" }, { label: "Docs", href: "https://docs.tangle.tools" }]}
      signIn={{ label: "Sign in", href: "/login" }} primary={{ label: "Create account", href: "/signup" }} />,
  ),
  play: async ({ canvasElement }) => {
    const screen = within(canvasElement)
    const main = within(screen.getByRole("navigation", { name: "Main" }))
    await expect(main.getByRole("link", { name: "Pricing" })).toHaveAttribute("aria-current", "page")
    const menu = main.getByText("Products")
    await userEvent.click(menu)
    await expect(main.getByRole("link", { name: /Router/ })).toBeVisible()
    await userEvent.keyboard("{Escape}")
    await expect(main.queryByRole("link", { name: /Router/ })).toBeNull()
    await expect(menu).toHaveFocus()
    await userEvent.click(menu)
    await userEvent.click(screen.getByRole("contentinfo"))
    await expect(main.queryByRole("link", { name: /Router/ })).toBeNull()
  },
}

/** A product's own site: its name beside the logo, its links, and a control beside the actions. */
const product = (
  <SiteNav home={site.home} product={{ label: "Router", href: "/" }} menus={[products]} current="/models"
    links={[{ label: "Models", href: "/models" }, { label: "Chat", href: "/chat" }, { label: "Pricing", href: "/pricing" }, { label: "Docs", href: "/docs" }]}
    signIn={{ label: "Sign in", href: "/login" }} primary={{ label: "Get an API key", href: "/settings/keys" }} />
)
export const Product: Story = { globals: { viewport: { value: "desktop" } }, render: () => page(product) }

/** On a phone the menu opens with the product's own links. */
export const ProductPhone: Story = {
  globals: { viewport: { value: "phone" } },
  render: () => page(product),
  play: async ({ canvasElement }) => {
    const screen = within(canvasElement)
    await userEvent.click(screen.getByText("Menu"))
    const menu = within(screen.getByRole("navigation", { name: "Menu" }))
    await expect(menu.getByRole("heading", { name: "Router" })).toBeVisible()
    await expect(menu.getByRole("link", { name: "Sign in" })).toBeVisible()
  },
}
