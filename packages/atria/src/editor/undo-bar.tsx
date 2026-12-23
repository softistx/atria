import { Button, Icon, IconButton } from '@softistx/material/components';
import { useEditor } from './context';

export interface UndoBarProps {
	message: string;
	onUndo: () => void;
	onDismiss: () => void;
}

/** Takes back the last removal. */
export function UndoBar({ message, onUndo, onDismiss }: UndoBarProps) {
	const { text } = useEditor();
	return (
		<div className="atria-ed-undo">
			<span role="status">{message}</span>
			<Button variant="tonal" size="lg" onClick={onUndo}>
				<Icon name="rotate-left" aria-hidden />
				{text.undo}
			</Button>
			<IconButton
				variant="ghost"
				size="lg"
				aria-label={text.dismiss}
				onClick={onDismiss}
			>
				<Icon name="xmark" aria-hidden />
			</IconButton>
		</div>
	);
}
