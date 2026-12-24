import type { SiteLink } from "./site-nav";

const TRUST_CENTER = "https://app.vanta.com/tangle.tools/trust/kzhjp5g62vhwoalztadtz";

/**
 * Where the company's own pages are, for the header and footer of every Tangle site. tangle.tools passes "" to keep its
 * links on the page's own origin, and adds its case studies and industries.
 */
export function tangleSite(origin = "https://tangle.tools") {
  const at = (path: string) => origin + path;
  const products = [
    { label: "Sandbox", href: at("/sandbox/"), line: "A cloud computer for each agent" },
    { label: "Router", href: at("/router/"), line: "Call models through one API" },
    { label: "Disco", href: at("/disco/"), line: "Research by people and agents" },
  ];
  return {
    home: at("/"),
    products,
    developers: [
      { label: "Docs", href: "https://docs.tangle.tools" },
      { label: "SDK reference", href: "https://docs.tangle.tools/sandbox/sdk-typescript" },
      { label: "Install the CLI", href: at("/cli/") },
      { label: "Set up your agent", href: at("/agent/") },
      { label: "Guides", href: at("/guides/") },
      { label: "Benchmarks", href: at("/benchmarks/") },
      { label: "Status", href: at("/status/") },
      { label: "llms.txt", href: at("/llms.txt") },
    ] satisfies SiteLink[],
    company: [
      { label: "About", href: at("/what-is-tangle/") },
      { label: "Blog", href: at("/blog/") },
      { label: "Compare", href: at("/compare/") },
      { label: "Answers", href: at("/answers/") },
      { label: "Release notes", href: at("/releases/") },
      { label: "Brand kit", href: at("/brand-kit") },
    ] satisfies SiteLink[],
    trust: [
      { label: "Security", href: at("/security/") },
      { label: "Trust Center", href: TRUST_CENTER },
      { label: "Privacy", href: at("/privacy-policy") },
      { label: "Terms", href: at("/terms-of-service") },
      { label: "Sub-processors", href: at("/sub-processors") },
    ] satisfies SiteLink[],
  };
}
