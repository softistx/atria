import { describe, expect, test } from 'bun:test';
import { AtriaError } from '../errors';
import { blurKeyOf } from '../publish/blur-key';
import { tour } from '../tour.fixtures';
import type { Photo } from '../types';
import { parseTour } from '.';

// biome-ignore lint/suspicious/noExplicitAny: the specs break a tour on purpose
type Draft = any;

function refused(change: (draft: Draft) => void): string | undefined {
	const draft: Draft = structuredClone(tour());
	change(draft);
	try {
		parseTour(draft);
	} catch (error) {
		expect(error).toBeInstanceOf(AtriaError);
		expect((error as AtriaError).code).toBe('invalid-tour');
		return (error as AtriaError).path;
	}
	return 'accepted';
}

const info = (over: object) => ({
	id: 'i1',
	at: { yaw: 0, pitch: 0 },
	titles: [{ language: 'en', label: 'Desk' }],
	...over,
});

describe('parseTour', () => {
	test('gives back a tour, without unknown keys', () => {
		const draft: Draft = structuredClone(tour());
		draft.secret = 'x';
		draft.places[0].secret = 'x';
		draft.places[0].photo.originalUrl = '/private.jpg';
		expect(parseTour(draft)).toEqual(tour());
	});

	test('names the path it refuses', () => {
		expect(refused((d) => (d.places = {}))).toBe('places');
		expect(refused((d) => (d.places[1].links[0].to = 2))).toBe(
			'places[1].links[0].to',
		);
		expect(refused((d) => (d.places[0].start.yaw = 181))).toBe(
			'places[0].start.yaw',
		);
		expect(refused((d) => (d.places[0].start.pitch = Number.NaN))).toBe(
			'places[0].start.pitch',
		);
		expect(refused((d) => (d.plan.width = '800'))).toBe('plan.width');
		expect(refused((d) => (d.places[0].north = null))).toBe('places[0].north');
		expect(refused((d) => (d.places[0].blurs[0].width = Infinity))).toBe(
			'places[0].blurs[0].width',
		);
		expect(refused((d) => d.places.length++)).toBe('places[2]');
		expect(() => parseTour(null)).toThrow('the value must be an object');
	});

	test('refuses ids and languages used twice', () => {
		expect(refused((d) => (d.places[1].id = 'hall'))).toBe('places[1].id');
		expect(refused((d) => (d.places[0].blurs[0].id = 'l1'))).toBe(
			'places[0].blurs[0].id',
		);
		expect(
			refused((d) => d.places[0].names.push({ language: 'en', label: 'b' })),
		).toBe('places[0].names[1].language');
	});

	test('refuses links that are not http or https', () => {
		for (const url of [
			'javascript:alert(1)',
			'JavaScript:alert(1)',
			' javascript:alert(1)',
			'java\tscript:alert(1)',
			'data:text/html,x',
			'/relative',
			'https:evil',
		]) {
			expect(
				refused(
					(d) => (d.places[0].infos = [info({ link: { url, labels: [] } })]),
				),
			).toBe('places[0].infos[0].link.url');
		}
		expect(
			refused(
				(d) =>
					(d.places[0].infos = [
						info({ link: { url: 'HTTPS://example.org/a', labels: [] } }),
					]),
			),
		).toBe('accepted');
	});

	test('takes photos from the web or the same origin only', () => {
		for (const url of [
			'//evil.example/a.webp',
			'/\\evil.example',
			'/\t/evil.example',
			'photos/a.webp',
			'data:image/png;base64,AA',
			'blob:https://example.org/1',
		]) {
			expect(refused((d) => (d.plan.url = url))).toBe('plan.url');
		}
		expect(refused((d) => (d.plan.url = '/media/plan.webp'))).toBe('accepted');
	});

	test('holds each kind to its fields of view', () => {
		expect(refused((d) => (d.places[0].photo.hfov = 300))).toBe(
			'places[0].photo.hfov',
		);
		expect(
			refused((d) =>
				Object.assign(d.places[0].photo, { kind: 'flat', hfov: 180, vfov: 50 }),
			),
		).toBe('places[0].photo.hfov');
		expect(
			refused((d) =>
				Object.assign(d.places[0].photo, { kind: 'panorama', vfov: 180 }),
			),
		).toBe('places[0].photo.vfov');
		expect(refused((d) => (d.places[0].photo.variants = []))).toBe(
			'places[0].photo.variants',
		);
		expect(
			refused((d) =>
				d.places[0].photo.variants.push({ width: 10, height: 5, url: '/s' }),
			),
		).toBe('places[0].photo.variants[1]');
	});

	test('leaves a missing arrow target to publishIssues', () => {
		expect(refused((d) => (d.places[0].links[0].to = 'gone'))).toBe('accepted');
	});
});

describe('parseTour caps', () => {
	const long = 'a'.repeat(5001);

	test('refuses a text past its length', () => {
		expect(refused((d) => (d.places[0].names[0].label = long))).toBe(
			'places[0].names[0].label',
		);
		const url = `https://example.org/${'a'.repeat(4100)}`;
		expect(refused((d) => (d.plan.url = url))).toBe('plan.url');
	});

	test('takes the blur key of many blurs', () => {
		const blurs = Array.from({ length: 200 }, (_, index) => ({
			id: `b${index}`,
			at: { yaw: index - 100.123456, pitch: -12.345678 },
			width: 10.123456,
			height: 12.345678,
		}));
		const key = blurKeyOf(blurs, tour().places[0]?.photo as Photo);
		expect(key.length).toBeGreaterThan(5000);
		expect(refused((d) => (d.places[0].photo.blurKey = key))).toBe('accepted');
		expect(
			refused((d) => (d.places[0].photo.blurKey = 'a'.repeat(65_537))),
		).toBe('places[0].photo.blurKey');
	});

	test('takes a small raster placeholder only', () => {
		for (const placeholder of [
			'data:image/svg+xml,<svg/>',
			`data:image/png;base64,${'A'.repeat(70_000)}`,
		]) {
			expect(
				refused((d) => (d.places[0].photo.placeholder = placeholder)),
			).toBe('places[0].photo.placeholder');
		}
	});
});
