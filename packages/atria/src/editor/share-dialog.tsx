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
	const [asking, setAsking] = useState(false);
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
	const keep = () => {
		setAsking(false);
		setFailed(false);
	};

	return (
		<Dialog open onOpenChange={(open) => (open ? undefined : onClose())}>
			<DialogContent size="sm" className="atria-ed-dialog">
				<DialogHeader>
					<DialogTitle>
						{asking ? text.unpublishTitle : text.shareTitle}
					</DialogTitle>
					<DialogDescription>
						{asking ? text.unpublishText : text.shareText}
					</DialogDescription>
				</DialogHeader>
				{asking ? (
					failed ? (
						<DialogBody>
							<Alert
								role="alert"
								variant="error"
								description={text.unpublishFailed}
							/>
						</DialogBody>
					) : null
				) : (
					<DialogBody>
						<CopyValue value={published.url} wrap="smart" />
						{published.outdated ? (
							<Alert variant="info" description={text.shareOutdated} />
						) : null}
					</DialogBody>
				)}
				<DialogFooter>
					{asking ? (
						<>
							<Button
								key="keep"
								variant="tonal"
								size="lg"
								disabled={busy}
								onClick={keep}
							>
								{text.cancel}
							</Button>
							<Button
								key="confirm"
								variant="filled"
								color="error"
								size="lg"
								loading={busy}
								onClick={unpublish}
							>
								{text.unpublish}
							</Button>
						</>
					) : (
						<>
							{onUnpublish ? (
								<Button
									key="ask"
									variant="tonal"
									size="lg"
									onClick={() => setAsking(true)}
								>
									{text.unpublish}
								</Button>
							) : null}
							<Button key="done" variant="filled" size="lg" onClick={onClose}>
								{text.done}
							</Button>
						</>
					)}
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
