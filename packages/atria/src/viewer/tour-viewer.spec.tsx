import { describe, expect, test } from 'bun:test';
import { renderToString } from 'react-dom/server';
import { tour } from './tour.fixtures';
import { TourViewer } from './tour-viewer';

describe('TourViewer on a server', () => {
	test('renders the first place without window or WebGL', () => {
		expect(typeof window).toBe('undefined');
		const html = renderToString(<TourViewer tour={tour} language="en" />);
		expect(html).toContain('Virtual tour');
		expect(html).toContain('Hall');
		expect(html).not.toContain('<canvas');
	});
});
