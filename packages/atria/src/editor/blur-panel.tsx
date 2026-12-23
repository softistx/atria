import { Alert, NumberField } from '@softistx/material/components';
import type { BlurArea, Place } from '../types';
import { useEditor } from './context';
import { updateItem } from './items';

export interface BlurPanelProps {
	place: Place;
	blur: BlurArea;
}

/** The size of an area to pixelate. */
export function BlurPanel({ place, blur }: BlurPanelProps) {
	const { text, change } = useEditor();
	const resize = (side: 'width' | 'height', value: number | null) => {
		if (value === null) return;
		change((draft) =>
			updateItem(draft, place.id, { kind: 'blur', id: blur.id }, (now) => ({
				...now,
				[side]: Math.min(170, Math.max(1, value)),
			})),
		);
	};

	return (
		<>
			<Alert variant="info" description={text.blurNote} />
			<NumberField
				label={text.blurWidth}
				value={blur.width}
				min={1}
				max={170}
				onChange={(value) => resize('width', value)}
			/>
			<NumberField
				label={text.blurHeight}
				value={blur.height}
				min={1}
				max={170}
				onChange={(value) => resize('height', value)}
			/>
		</>
	);
}
