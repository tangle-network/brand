import { TangleWordmark } from "@tangle-network/brand";
import { ComplianceBadge, type ComplianceProduct, type ComplianceStatus } from "../primitives/compliance-badge";
import type { SiteLink } from "./site-nav";

export interface SiteFooterProps {
  /** Where the logo goes. */
  home?: string;
  email: string;
  columns: { heading: string; links: SiteLink[] }[];
  status?: { up: boolean; href: string };
  /** On the last line, after the company name. */
  legal?: SiteLink[];
  badges?: { product: ComplianceProduct; status: ComplianceStatus; href: string }[];
  github?: string;
}

/** The one footer of every Tangle site, on the page's own ground. */
export function SiteFooter({ home = "/", email, columns, status, legal = [], badges = [], github = "https://github.com/tangle-network" }: SiteFooterProps) {
  return (
    <footer className="site-footer" data-cta-placement="footer">
      <div className="site-wrap">
        <div className="site-footer-columns">
          <div className="site-footer-sign">
            <a className="site-logo" href={home} aria-label="Tangle home"><TangleWordmark label="" /></a>
            <a className="site-footer-mail" href={`mailto:${email}`}>{email}</a>
            {status && <a href={status.href} data-up={status.up}>{status.up ? "All services operational" : "Some services degraded"}</a>}
          </div>
          {columns.map(({ heading, links }) => (
            <nav key={heading} aria-label={heading}>
              <h2>{heading}</h2>
              {links.map(({ label, href }) => <a key={href} href={href}>{label}</a>)}
            </nav>
          ))}
        </div>
        <div className="site-footer-end">
          <span>© {new Date().getUTCFullYear()} Tangle</span>
          {legal.map(({ label, href }) => <a key={href} href={href}>{label}</a>)}
          <span className="site-footer-gap" />
          {badges.map((badge) => <ComplianceBadge key={badge.product} {...badge} />)}
          <a className="site-footer-mark" href="https://x.com/tangle_network" aria-label="Tangle on X">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M18.24 2.25h3.31l-7.23 8.26 8.5 11.24h-6.66l-5.21-6.82-5.97 6.82H1.67l7.73-8.84L1.25 2.25h6.83l4.71 6.23 5.45-6.23Zm-1.16 17.52h1.83L7.08 4.13H5.12l11.96 15.64Z" /></svg>
          </a>
          <a className="site-footer-mark" href={github} aria-label="Tangle on GitHub">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M12 .5a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2.1c-3.3.7-4-1.6-4-1.6-.6-1.4-1.4-1.8-1.4-1.8-1.1-.7.1-.7.1-.7 1.2.1 1.9 1.3 1.9 1.3 1.1 1.9 2.9 1.3 3.6 1 .1-.8.4-1.3.8-1.6-2.7-.3-5.5-1.3-5.5-5.9 0-1.3.5-2.4 1.2-3.2-.1-.3-.5-1.5.1-3.2 0 0 1-.3 3.3 1.2a11.5 11.5 0 0 1 6 0C17.3 4.7 18.3 5 18.3 5c.7 1.7.2 2.9.1 3.2.8.8 1.2 1.9 1.2 3.2 0 4.6-2.8 5.6-5.5 5.9.4.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6A12 12 0 0 0 12 .5Z" /></svg>
          </a>
        </div>
      </div>
    </footer>
  );
}
