import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import type { PublicTour } from '../src/types';
import { TourViewer, type TourViewerProps } from '../src/viewer';
import { marked } from './marked';
import { campus, tourOf } from './tour.fixtures';

const action = {
	label: 'Candidater',
	icon: 'paper-plane',
	onPress: () => {},
} as const;

/** A full-page viewer, with what it reports written where a check can read it. */
function Demo(props: TourViewerProps) {
	const [events, setEvents] = useState<string[]>([]);
	return (
		<div style={{ height: '100svh' }}>
			<TourViewer
				{...props}
				onEvent={(event) =>
					setEvents((all) => [...all, Object.values(event).join(':')])
				}
			/>
			<output data-events hidden>
				{events.join(' ')}
			</output>
		</div>
	);
}

const meta = {
	title: 'Atria/TourViewer',
	component: Demo,
	args: { tour: campus, language: 'fr', action, embedded: false },
} satisfies Meta<typeof Demo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Tour: Story = {};

/** Over another page: a close button beside the action. */
export const Closable: Story = { args: { onClose: () => {} } };

export const Sphere: Story = { args: { initialPlaceId: 'cour' } };

export const Panorama: Story = { args: { tour: tourOf('esplanade', true) } };

export const Flat: Story = { args: { tour: tourOf('secretariat', true) } };

/** The browser checks take WebGL away before this story renders. */
export const NoWebgl: Story = {};

export const FailedPhoto: Story = {
	args: {
		tour: {
			firstPlaceId: 'cour',
			places: campus.places.map((place) =>
				place.id === 'cour'
					? {
							...place,
							photo: {
								...place.photo,
								variants: [
									{ width: 900, height: 450, url: './photos/missing.webp' },
								],
							},
						}
					: place,
			),
		} satisfies PublicTour,
	},
};

const long =
	'Bibliothèque universitaire interfacultaire des sciences humaines et sociales';

export const LongTexts: Story = {
	args: {
		tour: {
			firstPlaceId: 'cour',
			places: campus.places.map((place) => ({
				...place,
				names: [{ language: 'fr', label: `${long} (${place.id})` }],
				infos: place.infos.map((info) => ({
					...info,
					texts: [{ language: 'fr', label: `${long}. `.repeat(12) }],
				})),
			})),
		},
		action: { ...action, label: 'Candidater' },
	},
};

/** As a section of a page that scrolls. */
export const Embedded: Story = {
	args: { embedded: true },
	render: (args) => (
		<div style={{ padding: 16 }}>
			<div style={{ height: '70svh' }}>
				<TourViewer {...args} />
			</div>
			<div style={{ height: '150svh' }} />
		</div>
	),
};

/** A photo with a red square drawn at yaw 30, pitch -10, to check the projection. */
export const Marker: Story = {
	args: { tour: marked() },
};
