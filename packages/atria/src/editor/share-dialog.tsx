import {
	Alert,
	Button,
	CopyValue,
	Dialog,
	DialogBody,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from '@softistx/material/components';
import { useState } from 'react';
import { useEditor } from './context';
import type { TourEditorProps } from './types';

export interface ShareDialogProps {
	published: NonNullable<TourEditorProps['published']>;
	onUnpublish: TourEditorProps['onUnpublish'];
	onClose: () => void;
}

/** The online tour's link, and the way to take it offline. */
export function ShareDialog(props: ShareDialogProps) {
	const { published, onUnpublish, onClose } = props;
	const { text } = useEditor();
	const [busy, setBusy] = useState(false);
	const [failed, setFailed] = useState(false);

	const unpublish = async () => {
		if (!onUnpublish) return;
		setBusy(true);
		setFailed(false);
		try {
			await onUnpublish();
			onClose();
		} catch {
			setFailed(true);
			setBusy(false);
		}
	};

	return (
		<Dialog open onOpenChange={(open) => (open ? undefined : onClose())}>
			<DialogContent size="sm" className="atria-ed-dialog">
				<DialogHeader>
					<DialogTitle>{text.shareTitle}</DialogTitle>
					<DialogDescription>{text.shareText}</DialogDescription>
				</DialogHeader>
				<DialogBody>
					<CopyValue value={published.url} wrap="smart" />
					{published.outdated ? (
						<Alert variant="info" description={text.shareOutdated} />
					) : null}
					{failed ? (
						<Alert
							role="alert"
							variant="error"
							description={text.unpublishFailed}
						/>
					) : null}
				</DialogBody>
				<DialogFooter>
					{onUnpublish ? (
						<Button
							variant="tonal"
							size="lg"
							loading={busy}
							onClick={unpublish}
						>
							{text.unpublish}
						</Button>
					) : null}
					<Button variant="filled" size="lg" onClick={onClose}>
						{text.done}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
