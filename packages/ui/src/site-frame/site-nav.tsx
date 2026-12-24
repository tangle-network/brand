import { useEffect, useRef, type ReactNode } from "react";
import { TangleWordmark } from "@tangle-network/brand";
import { buttonVariants } from "../presentation";
import { bindSiteNav } from "./bind-site-nav";

export interface SiteLink {
  label: string;
  href: string;
}
export interface SiteMenu {
  label: string;
  /** `line` says in a few words what the page is. */
  links: (SiteLink & { line?: string })[];
}
export interface SiteNavProps {
  /** Where the logo goes. */
  home?: string;
  /** On a product's own site: its name beside the logo, and where it goes. A bare name goes home. */
  product?: string | SiteLink;
  menus?: SiteMenu[];
  links: SiteLink[];
  /** The path of the page shown, which marks its link. */
  current?: string;
  signIn: SiteLink;
  primary: SiteLink;
  /** Controls beside the actions, such as a search. They stay on phones, so keep them small there. */
  tools?: ReactNode;
  /** For a signed-in person, in place of sign in and the primary action. */
  account?: ReactNode;
  /** @deprecated The footer carries GitHub. Ignored; it goes at the next major. */
  github?: string;
}

const slug = (label: string) => label.toLowerCase().replaceAll(" ", "-");

/**
 * The one header of every Tangle site. It takes its colours from the page's ground, so it is the same bar on light and
 * dark pages. The menus are native `<details>`: they work in server-rendered markup before any script runs.
 */
export function SiteNav({ home = "/", product: named, menus = [], links, current = "", signIn, primary, tools, account }: SiteNavProps) {
  const product = typeof named === "string" ? { label: named, href: home } : named;
  const ref = useRef<HTMLElement>(null);
  useEffect(() => (ref.current ? bindSiteNav(ref.current) : undefined), []);
  const here = (href: string) =>
    href.startsWith("/") && (current === href || current === href.replace(/\/$/, "") || current.startsWith(href.replace(/\/?$/, "/")))
      ? ("page" as const)
      : undefined;
  return (
    <div className="site-header-shell">
      <header ref={ref} className="site-header" data-cta-placement="header" data-product={product ? "" : undefined}>
        <div className="site-wrap site-header-inner">
          <div className="site-brand">
            <a className="site-logo" href={home} aria-label="Tangle home" aria-current={current === home ? "page" : undefined}>
              <TangleWordmark label="" />
            </a>
            {product && <a className="site-product" href={product.href}>{product.label}</a>}
          </div>
          <nav className="site-header-links" aria-label="Main">
            {menus.map((menu) => (
              <details key={menu.label} name="site-menu">
                <summary>{menu.label}</summary>
                <ul>
                  {menu.links.map(({ label, href, line }) => (
                    <li key={href}>
                      <a href={href} aria-current={here(href)} data-track={`header-${slug(menu.label).replace(/s$/, "")}-${slug(label)}`}>
                        <strong>{label}</strong>
                        {line && <span>{line}</span>}
                      </a>
                    </li>
                  ))}
                </ul>
              </details>
            ))}
            {links.map(({ label, href }) => <a key={href} href={href} aria-current={here(href)}>{label}</a>)}
          </nav>
          <div className="site-header-actions">
            {tools}
            {account ?? (
              <>
                <a className="site-header-sign-in" href={signIn.href} data-cta="header-sign-in" data-track="header-sign-in">{signIn.label}</a>
                <a className={buttonVariants()} href={primary.href} data-cta={`header-${slug(primary.label)}`} data-track={`header-${slug(primary.label)}`}>{primary.label}</a>
              </>
            )}
            <details className="site-header-menu">
              <summary>Menu</summary>
              <nav aria-label="Menu">
                {product && <h2>{product.label}</h2>}
                {product && links.map(({ label, href }) => <a key={href} href={href} aria-current={here(href)}>{label}</a>)}
                {menus.map((menu) => (
                  <div key={menu.label}>
                    <h2>{menu.label}</h2>
                    {menu.links.map(({ label, href }) => <a key={href} href={href} data-track={`mobile-menu-${slug(label)}`}>{label}</a>)}
                  </div>
                ))}
                {!product && <h2>More</h2>}
                {!product && links.map(({ label, href }) => <a key={href} href={href} aria-current={here(href)}>{label}</a>)}
                {!account && <a href={signIn.href} data-cta="mobile-menu-sign-in" data-track="mobile-menu-sign-in">{signIn.label}</a>}
              </nav>
            </details>
          </div>
        </div>
      </header>
    </div>
  );
}
