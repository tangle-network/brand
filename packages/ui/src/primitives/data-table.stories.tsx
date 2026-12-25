import type { Meta, StoryObj } from '@storybook/react'
import { useEffect, useState } from 'react'
import { DataTable, DataTableBar, DataTableMoney, DataTableStatus, type DataTableColumn } from './data-table'
import { ServerDataTable, type DataTableQuery } from './server-data-table'

const meta: Meta = { title: 'Primitives/DataTable', parameters: { layout: 'padded' } }
export default meta
type Story = StoryObj

interface Run { id: string; state: string; word: string; wall: number | null; tries: number | null; best: string; usd: number | null; qualifier?: 'at-least' | 'estimated' }
const runs: Run[] = [
  { id: '27b', state: 'live', word: 'live', wall: 1.8, tries: null, best: 'no pass yet · reached evidence v1 rc2', usd: 5.88 },
  { id: '27a', state: 'failed', word: 'Failed', wall: 9.7, tries: 7, best: 'no pass yet · reached registry v1 rc2', usd: 5.89, qualifier: 'at-least' },
  { id: '26b', state: 'queued', word: 'Queued', wall: null, tries: null, best: 'not started', usd: null },
  { id: '26a', state: 'cancelled', word: 'Cancelled', wall: 0, tries: null, best: '1 check, no release', usd: null },
  { id: '25a', state: 'passed', word: 'Passed', wall: 2.6, tries: 3, best: 'passed contract v2 rc1', usd: 2.82, qualifier: 'estimated' },
]
const max = Math.max(...runs.map((run) => run.wall ?? 0))
const columns: DataTableColumn<Run>[] = [
  { key: 'run', header: 'Run', primary: true, cell: (run) => <a href={`#${run.id}`}>{run.id}</a> },
  { key: 'state', header: 'Ending', nowrap: true, cell: (run) => <DataTableStatus status={run.state}>{run.word}</DataTableStatus> },
  { key: 'wall', header: 'Wall time', width: '12rem', cell: (run) => <DataTableBar value={run.wall} max={max}>{run.wall == null ? '—' : `${run.wall.toFixed(1)} h`}</DataTableBar> },
  { key: 'tries', header: 'Tries', align: 'end', cell: (run) => run.tries ?? '—' },
  { key: 'best', header: 'Best check', cell: (run) => run.best },
  { key: 'usd', header: 'API-equiv.', align: 'end', cell: (run) => <DataTableMoney value={run.usd} qualifier={run.qualifier} /> },
]

export const Runs: Story = { render: () => <DataTable label="Runs" title="Runs" meta="$14.59 · $14.59 per step passed" columns={columns} rows={runs} rowKey={(run) => run.id} /> }
export const Compact: Story = { render: () => <DataTable label="Runs" density="compact" columns={columns} rows={runs} rowKey={(run) => run.id} /> }
export const Loading: Story = { render: () => <DataTable label="Runs" title="Runs" meta="reading" columns={columns} rows={[]} rowKey={(run) => run.id} loading empty="No runs yet" /> }
export const Refreshing: Story = { render: () => <DataTable label="Runs" title="Runs" meta="reading again" columns={columns} rows={runs} rowKey={(run) => run.id} loading /> }
export const Empty: Story = { render: () => <DataTable label="Runs" title="Runs" columns={columns} rows={[]} rowKey={(run) => run.id} empty="No runs yet" /> }

function ServerRuns() {
  const [query, setQuery] = useState<DataTableQuery>({ page: 1, pageSize: 25, sort: { key: 'usd', direction: 'desc' }, filters: {} })
  // Stands in for the server: it filters, sorts and pages what the query names.
  const matching = runs.filter((run) => (!query.filters.state || run.state === query.filters.state) && run.best.includes(query.filters.best ?? ''))
  const sorted = query.sort ? [...matching].sort((a, b) => (query.sort?.key === 'run' ? a.id.localeCompare(b.id) : (a.usd ?? 0) - (b.usd ?? 0)) * (query.sort?.direction === 'asc' ? 1 : -1)) : matching
  return (
    <ServerDataTable label="Runs" title="Runs" query={query} onQueryChange={setQuery} total={sorted.length} rows={sorted.slice((query.page - 1) * query.pageSize, query.page * query.pageSize)} rowKey={(run) => run.id} empty="No runs yet"
      expand={{ label: (run) => `Show run ${run.id}`, can: (run) => run.tries !== null, render: (run) => `${run.tries} tries` }}
      columns={[
        { key: 'run', header: 'Run', primary: true, sortable: true, cell: (run) => run.id, filter: { type: 'date-range' } },
        { key: 'state', header: 'Ending', cell: (run) => <DataTableStatus status={run.state}>{run.word}</DataTableStatus>, filter: { type: 'select', allLabel: 'All endings', options: [{ value: 'live', label: 'Live' }, { value: 'failed', label: 'Failed' }] } },
        { key: 'best', header: 'Best check', cell: (run) => run.best, filter: { type: 'text', placeholder: 'Search checks…' } },
        { key: 'usd', header: 'API-equiv.', align: 'end', sortable: true, cell: (run) => <DataTableMoney value={run.usd} qualifier={run.qualifier} /> },
      ]} />
  )
}
export const PagedByTheServer: Story = { render: () => <ServerRuns /> }

// The rows of a long history are there long before its count.
function LongHistory({ rows: held, page = 1, countAfter }: { rows: number; page?: number; countAfter?: number }) {
  const [query, setQuery] = useState<DataTableQuery>({ page, pageSize: 5, filters: {} })
  const [total, setTotal] = useState<number | null>(null)
  useEffect(() => { if (countAfter === undefined) return; const read = setTimeout(() => setTotal(held), countAfter); return () => clearTimeout(read) }, [held, countAfter])
  const first = (query.page - 1) * query.pageSize
  return (
    <ServerDataTable label="Transactions" title="Transactions" query={query} onQueryChange={setQuery} pageSizes={[5, 10, 25]} total={total} rowKey={(row) => row.id} empty="No transactions yet"
      rows={Array.from({ length: Math.max(0, Math.min(query.pageSize, held - first)) }, (_, index) => ({ id: `${held - first - index}` }))}
      columns={[
        { key: 'id', header: 'Transaction', primary: true, cell: (row) => `Charge ${row.id}` },
        { key: 'amount', header: 'Amount', align: 'end', cell: () => usd(0.24) },
      ]} />
  )
}
export const NoTotal: Story = { render: () => <LongHistory rows={1204} /> }
export const TotalArrives: Story = { render: () => <LongHistory rows={1204} countAfter={2000} /> }
/** The last page was full, so Next led to one with nothing on it. */
export const EmptyLastPage: Story = { render: () => <LongHistory rows={15} page={4} /> }

interface Entry { id: string; what: string; amount: number; quantity?: string; within?: Entry[] }
const entry = (id: string, what: string, quantity: string, within: Entry[]): Entry => ({ id, what, quantity, within, amount: within.reduce((sum, each) => sum + each.amount, 0) })
const charges = (id: string, what: string, count: number, amount: number) => entry(id, what, `${count} charges`, Array.from({ length: count }, (_, index) => ({ id: `${id}-${index}`, what: `${9 + index}:00`, quantity: '1 h', amount })))
const days = [
  entry('aug-4', '4 August', '2 lines', [charges('box-7f', 'Sandbox 7f3a91 with a name long enough to wrap on a phone', 5, 0.24), charges('model', 'Model use', 3, 1.5)]),
  entry('aug-3', '3 August', '1 line', [charges('box-9a', 'Sandbox 9a1b55', 4, 12.4)]),
]
const usd = (amount: number) => `$${amount.toFixed(2)}`

// Each level is read when its row opens, as a statement whose charges run to thousands would be.
function Level({ entries, names, label, surface }: { entries: Entry[]; names: string[]; label: string; surface?: 'none' }) {
  const [rows, setRows] = useState<Entry[]>()
  useEffect(() => { const read = setTimeout(() => setRows(entries), 400); return () => clearTimeout(read) }, [entries])
  const [name = '', ...deeper] = names
  return (
    <DataTable label={label} surface={surface} loading={!rows} loadingRows={2} rows={rows ?? []} rowKey={(row) => row.id}
      columns={[
        { key: 'what', header: name, primary: true, cell: (row) => row.what },
        { key: 'quantity', header: deeper.length > 0 ? 'Holds' : 'Time', align: 'end', width: '8rem', cell: (row) => row.quantity },
        { key: 'amount', header: 'Amount', align: 'end', width: '8rem', cell: (row) => usd(row.amount) },
      ]}
      expand={deeper.length > 0 ? { label: (row) => `Open ${row.what}`, render: (row) => <Level entries={row.within ?? []} names={deeper} label={row.what} surface="none" /> } : undefined} />
  )
}
export const ThreeLevels: Story = { render: () => <Level entries={days} names={['Day', 'Line', 'Charge']} label="Statement" /> }

const lines = days.flatMap((day) => (day.within ?? []).flatMap((line) => (line.within ?? []).map((charge) => ({ ...charge, line: line.what, day }))))
function GroupedStatement() {
  const [query, setQuery] = useState<DataTableQuery>({ page: 2, pageSize: 5, filters: {} })
  return (
    <ServerDataTable label="Charges" title="Charges" query={query} onQueryChange={setQuery} pageSizes={[5, 10]} total={lines.length} rows={lines.slice((query.page - 1) * query.pageSize, query.page * query.pageSize)} rowKey={(row) => row.id}
      group={{ by: (row) => row.day.id, heading: ({ day }) => ({ title: day.what, cells: { amount: usd(day.amount) }, count: lines.filter((row) => row.day === day).length }) }}
      columns={[
        { key: 'line', header: 'Line', primary: true, cell: (row) => row.line },
        { key: 'at', header: 'Started', cell: (row) => row.what },
        { key: 'amount', header: 'Amount', align: 'end', cell: (row) => usd(row.amount) },
      ]} />
  )
}
/** The second page begins in the middle of 4 August. */
export const GroupedByDay: Story = { render: () => <GroupedStatement /> }
