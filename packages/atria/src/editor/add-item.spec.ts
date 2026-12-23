import { describe, expect, test } from 'bun:test';
import { resolveLimits } from '../limits';
import { addItem } from './add-item';
import { draft } from './tour.fixtures';

const limits = resolveLimits();
const centre = { yaw: 30, pitch: 0 };

describe('addItem', () => {
	test('puts an arrow under the view, to another place', () => {
		const added = addItem(draft, 'hall', 'link', centre, limits);
		const link = added?.tour.places[0]?.links.find(({ id }) => id === added.id);
		expect(link).toMatchObject({ to: 'yard', at: { yaw: 30, pitch: -8 } });
	});

	test('puts an info point and a blur where the view looks', () => {
		const info = addItem(draft, 'hall', 'info', centre, limits);
		expect(info?.tour.places[0]?.infos[0]?.at).toEqual(centre);
		const blur = addItem(draft, 'hall', 'blur', centre, limits);
		expect(blur?.tour.places[0]?.blurs[0]?.at).toEqual(centre);
	});

	test('adds nothing to a place that is gone', () => {
		expect(addItem(draft, 'gone', 'info', centre, limits)).toBeNull();
	});
});
