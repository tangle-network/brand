import { TangleKnot } from '@tangle-network/brand';

/** Keep the sandbox id intact for selection and read the region from the id issued by Tangle. */
export function SandboxName({ id }: { id: string }) {
  const parts = /^sandbox-([a-z]+\d+)-(.+)$/.exec(id);
  return <>
    <TangleKnot size={17} label="" />
    <span>Tangle</span>
    <span title={parts ? `Tangle · Region ${parts[1]} · ${id}` : id}>
      {parts ? <>sandbox-<span data-region={parts[1]}>{parts[1]}</span>-{parts[2]}</> : id}
    </span>
  </>;
}
