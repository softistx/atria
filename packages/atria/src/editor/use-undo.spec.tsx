import { expect, test } from 'bun:test';
import { useState } from 'react';
import { renderToString } from 'react-dom/server';
import type { Tour } from '../types';
import { draft, place } from './tour.fixtures';
import { useDraft } from './use-draft';
import { useUndo } from './use-undo';

test('drops the offer to undo when the app gives another tour', () => {
	const other: Tour = { places: [place('elsewhere')] };
	const offered: (string | undefined)[] = [];
	// State set while rendering renders again, on the server too.
	function Probe() {
		const [value, setValue] = useState(draft);
		const [step, setStep] = useState(0);
		const { mark } = useDraft(value, () => {});
		const [undo, offer] = useUndo(mark);
		if (step > 0) offered.push(undo?.message);
		if (step === 0) offer({ message: 'removed', run: (tour) => tour });
		if (step === 1) setValue({ ...draft });
		if (step === 2) setValue(other);
		if (step < 3) setStep(step + 1);
		return null;
	}
	renderToString(<Probe />);
	expect(offered).toEqual(['removed', 'removed', undefined]);
});
