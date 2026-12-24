// The header and footer every Tangle site shares, and the company's own destinations. No editor, terminal or chart code:
// a server can render these with react-dom/server. Styles: @tangle-network/ui/styles/site-frame.css.
export { SiteNav, type SiteLink, type SiteMenu, type SiteNavProps } from "./site-nav";
export { SiteFooter, type SiteFooterProps } from "./site-footer";
export { bindSiteNav } from "./bind-site-nav";
export { tangleSite } from "./tangle-site";
