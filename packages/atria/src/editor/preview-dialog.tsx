import {
	Dialog,
	DialogContent,
	DialogTitle,
} from '@softistx/material/components';
import type { PublicTour } from '../types';
import { TourViewer } from '../viewer/tour-viewer';
import { useEditor } from './context';

export interface PreviewDialogProps {
	tour: PublicTour;
	initialPlaceId: string | undefined;
	onClose: () => void;
}

/** The tour as a visitor gets it, before it is online. */
export function PreviewDialog(props: PreviewDialogProps) {
	const { text, language } = useEditor();
	return (
		<Dialog open onOpenChange={(open) => (open ? undefined : props.onClose())}>
			<DialogContent
				size="full"
				mobilePresentation="fullscreen"
				className="atria-ed-dialog atria-ed-preview"
				aria-describedby={undefined}
			>
				<DialogTitle className="atria-hidden">{text.preview}</DialogTitle>
				<TourViewer
					tour={props.tour}
					language={language}
					{...(props.initialPlaceId === undefined
						? {}
						: { initialPlaceId: props.initialPlaceId })}
					onClose={props.onClose}
				/>
			</DialogContent>
		</Dialog>
	);
}
