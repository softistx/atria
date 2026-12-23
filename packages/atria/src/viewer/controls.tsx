import { Icon, IconButton } from '@softistx/material/components';
import type { ViewerMessages } from './messages';

export interface ControlsProps {
	text: ViewerMessages;
	fullscreen: { available: boolean; full: boolean; toggle: () => void };
	onZoom: (factor: number) => void;
}

/** Full screen and zoom, in the corner. */
export function Controls({ text, fullscreen, onZoom }: ControlsProps) {
	const full = fullscreen.full ? text.exitFullScreen : text.fullScreen;
	return (
		<div className="atria-controls">
			{fullscreen.available ? (
				<IconButton
					variant="tonal"
					size="lg"
					aria-label={full}
					tooltip={full}
					onClick={fullscreen.toggle}
				>
					<Icon name={fullscreen.full ? 'compress' : 'expand'} aria-hidden />
				</IconButton>
			) : null}
			<IconButton
				variant="tonal"
				size="lg"
				aria-label={text.zoomIn}
				tooltip={text.zoomIn}
				onClick={() => onZoom(0.85)}
			>
				<Icon name="plus" aria-hidden />
			</IconButton>
			<IconButton
				variant="tonal"
				size="lg"
				aria-label={text.zoomOut}
				tooltip={text.zoomOut}
				onClick={() => onZoom(1.18)}
			>
				<Icon name="minus" aria-hidden />
			</IconButton>
		</div>
	);
}
