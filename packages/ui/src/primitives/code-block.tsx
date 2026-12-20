// Re-exports the canonical themed CodeBlock from the markdown package.
// Kept here for backwards compatibility with openui and other importers.
export { CodeBlock, CopyButton } from "../markdown/code-block";
export type { CodeBlockProps, CopyButtonProps } from "../markdown/code-block";

import { cn } from "../lib/utils";

export interface InlineCodeProps extends React.HTMLAttributes<HTMLElement> {}

export function InlineCode({ className, children, ...props }: InlineCodeProps) {
  return (
    <code
      className={cn(
        "tangle-inline-code",
        className,
      )}
      {...props}
    >
      {children}
    </code>
  );
}

