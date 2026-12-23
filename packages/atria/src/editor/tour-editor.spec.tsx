import { describe, expect, test } from 'bun:test';
import { renderToString } from 'react-dom/server';
import type { Tour } from '../types';
import { draft } from './tour.fixtures';
import { TourEditor } from './tour-editor';

const render = (tour: Tour) =>
	renderToString(
		<TourEditor
			value={tour}
			language="en"
			onChange={() => {}}
			upload={() => Promise.reject(new Error('unused'))}
			prepare={() => Promise.reject(new Error('unused'))}
			onPublish={() => Promise.resolve()}
		/>,
	);

describe('TourEditor on a server', () => {
	test('renders an empty draft and a draft without window or WebGL', () => {
		expect(typeof window).toBe('undefined');
		expect(render({ places: [] })).toContain('atria-editor');
		const html = render(draft);
		expect(html).toContain('hall');
		expect(html).not.toContain('<canvas');
		// The answer to "Keep view" only, never a standing line.
		expect(html).not.toContain('Opening view saved');
	});
});
