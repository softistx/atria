import { describe, expect, test } from 'bun:test';
import { blurKeyOf } from '../publish/blur-key';
import { needsPreparation, shownPhoto, withGeometry } from './preparation';
import { place, sphere } from './tour.fixtures';

const blur = { id: 'b', at: { yaw: 1, pitch: 2 }, width: 10, height: 10 };

describe('needsPreparation', () => {
	test('asks for nothing on a photo sent and never changed', () => {
		expect(needsPreparation(place('a'))).toBe(false);
	});

	test('follows the blurs, their removal included', () => {
		const blurred = place('a', { blurs: [blur] });
		expect(needsPreparation(blurred)).toBe(true);
		const burnt = { ...sphere, blurKey: blurKeyOf([blur]) };
		expect(needsPreparation({ ...blurred, photo: burnt })).toBe(false);
		expect(needsPreparation(place('a', { photo: burnt }))).toBe(true);
	});

	test('records a change of geometry in the draft itself', () => {
		const photo = withGeometry(sphere, {
			kind: 'flat',
			hfov: 75,
			vfov: 50,
			centerPitch: 0,
		});
		expect(needsPreparation(place('a', { photo }))).toBe(true);
		expect('blurKey' in shownPhoto(photo)).toBe(false);
	});
});
