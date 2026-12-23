import { Button, Icon, IconButton } from '@softistx/material/components';
import { useEditor } from './context';

export interface NudgeProps {
	/** Names the group: what the buttons move. */
	label: string;
	/** `x` is right, `y` is up, each -1, 0 or 1. */
	onNudge: (x: number, y: number) => void;
	onCentre?: () => void;
}

const WAYS = [
	['left', 'arrow-left', -1, 0],
	['up', 'arrow-up', 0, 1],
	['down', 'arrow-down', 0, -1],
	['right', 'arrow-right', 1, 0],
] as const;

/** Buttons that do what a drag does. */
export function Nudge({ label, onNudge, onCentre }: NudgeProps) {
	const { text } = useEditor();
	return (
		<fieldset className="atria-ed-nudge">
			<legend>{label}</legend>
			{WAYS.map(([way, icon, x, y]) => (
				<IconButton
					key={way}
					variant="tonal"
					size="lg"
					aria-label={text[way]}
					tooltip={text[way]}
					onClick={() => onNudge(x, y)}
				>
					<Icon name={icon} aria-hidden />
				</IconButton>
			))}
			{onCentre ? (
				<Button variant="tonal" size="lg" onClick={onCentre}>
					<Icon name="crosshairs" aria-hidden />
					{text.centre}
				</Button>
			) : null}
		</fieldset>
	);
}
