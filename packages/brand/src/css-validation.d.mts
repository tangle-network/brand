/** The part of a PostCSS `Root` the check reads. */
export interface Stylesheet {
  walkRules(filter: RegExp, callback: (rule: any) => void): unknown;
}
/** Throws on the first `:has()` whose element has no class, attribute or id, or is the page itself. Chrome checks such a rule against the whole page at every change. */
export function assertScopedHasSelectors(stylesheet: Stylesheet): void;
