import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react'
import { WorkCollection, WorkCollectionSkeleton, WorkEntry, WorkFilter } from './work-collection'
import { Button } from '../primitives/button'

export default { title: 'Chat/Work collection', parameters: { layout: 'fullscreen' } } satisfies Meta

const choices = [
  { value: 'all', label: 'All projects' },
  { value: 'field', label: 'Field surveys', count: 1 },
  { value: 'interviews', label: 'Interviews', count: 1 },
]

function Collection({ long = false }: { long?: boolean }) {
  const [project, setProject] = useState('all')
  const options = long ? [
    ...choices,
    { value: 'coast', label: 'Coastal monitoring and habitat restoration along the northern coastline, seasonal observations', count: 1 },
  ] : choices
  return <main className="mx-auto grid max-w-5xl gap-5 bg-background p-4 text-foreground sm:p-8">
    <h1 className="text-2xl font-semibold">Saved fieldwork</h1>
    <WorkFilter label="Filter by project" options={options} value={project} onChange={setProject} />
    <WorkCollection label="Field notes">
      {(project === 'all' || project === 'field') &&
        <WorkEntry meta="Field surveys" title={<a href="#survey">Winter population survey</a>}
          description="Compare bird counts at low and high tide."
          actions={<Button asChild variant="outline"><a href="#counts">View counts</a></Button>} />}
      {(project === 'all' || project === 'interviews') &&
        <WorkEntry meta="Interviews" title={<a href="#interviews">When did the swans return?</a>}
          description="First sightings from the south shore."
          actions={<Button asChild variant="outline"><a href="#notes">Read notes</a></Button>} />}
      {long && (project === 'all' || project === 'coast') &&
        <WorkEntry meta={options.at(-1)?.label} title={<a href="#sites">Which stretches of the coast have recovered?</a>}
          description="Map of sites visited this spring."
          actions={<Button asChild variant="outline"><a href="#map">See map</a></Button>} />}
    </WorkCollection>
  </main>
}

export const Projects: StoryObj = { render: () => <Collection /> }
export const LongNames: StoryObj = { render: () => <Collection long /> }
export const Loading: StoryObj = { render: () => <div className="mx-auto max-w-5xl p-4"><WorkCollectionSkeleton label="Loading field notes" /></div> }
