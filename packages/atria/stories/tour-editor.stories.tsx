import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { TourEditor, type TourEditorProps } from '../src/editor';
import { blurKeyOf } from '../src/publish/blur-key';
import type { Photo, Place, Plan, Tour } from '../src/types';
import { campus } from './tour.fixtures';

const URL = 'https://example.org/visite';

/** A draft's photo URLs start at the root, as `parseTour` asks. */
const places: Place[] = campus.places.map((place) => ({
	...place,
	photo: {
		...place.photo,
		variants: place.photo.variants.map((variant) => ({
			...variant,
			url: variant.url.replace(/^\./, ''),
		})),
	},
	blurs: [],
}));
const draft: Tour = { firstPlaceId: 'esplanade', places };

const wait = () => new Promise((resolve) => setTimeout(resolve, 600));

/** A drawn floor plan: the story needs no file for it. */
const plan: Plan = {
	width: 600,
	height: 420,
	url: `data:image/svg+xml,${encodeURIComponent(
		'<svg xmlns="http://www.w3.org/2000/svg" width="600" height="420"><rect width="600" height="420" fill="#eceaf2"/><g fill="#fff" stroke="#8d88a3" stroke-width="4"><path d="M60 60h200v100H60zM340 60h200v100H340zM200 200h200v80H200zM80 320h440v60H80z"/></g></svg>',
	)}`,
};

/** A file whose name holds `bad` is refused, as a damaged photo would be. */
const upload = async (file: File): Promise<Photo> => {
	await wait();
	if (file.name.includes('bad'))
		throw Object.assign(new Error('damaged'), { code: 'damaged-photo' });
	const [first] = places;
	if (!first) throw new Error('no photo');
	return first.photo;
};

const prepare = async (place: Place): Promise<Photo> => {
	await wait();
	return { ...place.photo, blurKey: blurKeyOf(place.blurs, place.photo) };
};

/** A full-page editor over a draft the story holds, as an app would. */
function Demo({
	value,
	published,
	unpublishFails,
	...props
}: Partial<Omit<TourEditorProps, 'onChange'>> & { unpublishFails?: boolean }) {
	const [tour, setTour] = useState<Tour>(value ?? { places: [] });
	const [online, setOnline] = useState(published);
	return (
		<div style={{ minHeight: '100svh', padding: 12 }}>
			<TourEditor
				{...props}
				value={tour}
				onChange={(next) => {
					setTour(next);
					setOnline((now) => now && { ...now, outdated: true });
				}}
				upload={upload}
				prepare={prepare}
				uploadPlan={async () => {
					await wait();
					return plan;
				}}
				onPublish={async () => {
					await wait();
					setOnline({ url: URL });
				}}
				onUnpublish={async () => {
					await wait();
					if (unpublishFails) throw new Error('offline');
					setOnline(undefined);
				}}
				{...(online ? { published: online } : {})}
			/>
			<output data-draft hidden>
				{JSON.stringify(tour)}
			</output>
		</div>
	);
}

const meta = {
	title: 'Atria/TourEditor',
	component: Demo,
	args: { language: 'fr', value: draft },
} satisfies Meta<typeof Demo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = { args: { value: { places: [] } } };

export const Places: Story = {};

export const WithPlan: Story = { args: { value: { ...draft, plan } } };

export const Published: Story = { args: { published: { url: URL } } };

export const UnpublishFails: Story = {
	args: { published: { url: URL }, unpublishFails: true },
};

/** A place without a name, an info point without a title, a place cut off. */
export const Issues: Story = {
	args: {
		value: {
			...draft,
			places: places.map((place) => {
				if (place.id === 'cour') return { ...place, names: [] };
				if (place.id === 'esplanade')
					return {
						...place,
						infos: place.infos.map((info) => ({ ...info, titles: [] })),
					};
				return place;
			}),
		},
	},
};
