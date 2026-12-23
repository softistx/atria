import { expect, test } from 'bun:test';
import { renderToString } from 'react-dom/server';
import { Thumbnail } from './thumbnail';
import { tour } from './tour.fixtures';

const render = (url: string) => {
	const [place] = tour.places;
	if (!place) throw new Error('no place');
	const photo = {
		...place.photo,
		variants: [{ width: 900, height: 450, url }],
	};
	return renderToString(<Thumbnail photo={photo} alt="" />);
};

// The viewer asks the same URL with CORS: a copy cached without it would be
// refused to WebGL.
test('asks a web URL with CORS, as the view does', () => {
	expect(render('https://media.example.org/a.webp')).toContain(
		'crossorigin="anonymous"',
	);
	expect(render('/a.webp')).not.toContain('crossorigin');
});
