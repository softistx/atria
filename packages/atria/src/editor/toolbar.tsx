import { Button, Icon } from '@softistx/material/components';
import type { Place, Tour } from '../types';
import { useEditor } from './context';
import { type ItemKind, whyNoItem } from './items';

const TOOLS = [
	['link', 'arrow-up'],
	['info', 'info'],
	['blur', 'eye-slash'],
] as const;

export interface ToolbarProps {
	tour: Tour;
	place: Place;
	onAdd: (kind: ItemKind) => void;
}

/** What can be put on the photo, at the middle of the view. */
export function Toolbar({ tour, place, onAdd }: ToolbarProps) {
	const { text, limits } = useEditor();
	const words = { link: text.arrow, info: text.info, blur: text.blur };
	const reasons = TOOLS.map(([kind]) => whyNoItem(tour, place, kind, limits));

	return (
		<div className="atria-ed-tools">
			<div role="toolbar" aria-label={text.tools}>
				{TOOLS.map(([kind, icon], index) => (
					<Button
						key={kind}
						variant="tonal"
						size="lg"
						disabled={reasons[index] !== null}
						onClick={() => onAdd(kind)}
					>
						<Icon name={icon} aria-hidden />
						{words[kind]}
					</Button>
				))}
			</div>
			{reasons.includes('no-target') ? (
				<p className="atria-ed-hint">{text.noTarget}</p>
			) : null}
			{reasons.includes('full') ? (
				<p className="atria-ed-hint">{text.full}</p>
			) : null}
		</div>
	);
}
