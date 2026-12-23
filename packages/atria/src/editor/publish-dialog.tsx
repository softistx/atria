import {
	Alert,
	Button,
	Checkbox,
	Dialog,
	DialogBody,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from '@softistx/material/components';
import { useState } from 'react';
import type { Tour } from '../types';
import { useEditor } from './context';
import type { EditorIssue } from './issues';

export interface PublishDialogProps {
	tour: Tour;
	issues: readonly EditorIssue[];
	onPublish: (tour: Tour) => Promise<void>;
	onPublished: () => void;
	onClose: () => void;
}

/** The last look before the tour goes online: the faces box is compulsory. */
export function PublishDialog(props: PublishDialogProps) {
	const { tour, issues, onPublish, onPublished, onClose } = props;
	const { text, latest } = useEditor();
	const [ticked, setTicked] = useState(false);
	const [asked, setAsked] = useState(false);
	const [busy, setBusy] = useState(false);
	const [failed, setFailed] = useState(false);
	const blurs = tour.places.reduce((sum, place) => sum + place.blurs.length, 0);
	const blocked = issues.some((issue) => issue.severity === 'error');

	const publish = async () => {
		if (!ticked) return setAsked(true);
		setBusy(true);
		setFailed(false);
		try {
			await onPublish(latest.current);
			onPublished();
		} catch {
			setFailed(true);
			setBusy(false);
		}
	};

	return (
		<Dialog
			open
			onOpenChange={(open) => (open || busy ? undefined : onClose())}
		>
			<DialogContent size="sm" className="atria-ed-dialog">
				<DialogHeader>
					<DialogTitle>{text.publishTitle}</DialogTitle>
					<DialogDescription>
						{text.summary
							.replace('{places}', String(tour.places.length))
							.replace('{blurs}', String(blurs))}
					</DialogDescription>
				</DialogHeader>
				<DialogBody>
					{issues.length > 0 ? (
						<ul className="atria-ed-issues">
							{issues.map((issue) => (
								<li key={issue.key}>{issue.message}</li>
							))}
						</ul>
					) : null}
					<Checkbox
						label={text.confirmFaces}
						checked={ticked}
						onCheckedChange={(value) => setTicked(value === true)}
					/>
					{asked && !ticked ? <p role="alert">{text.confirmFirst}</p> : null}
					{failed ? (
						<Alert
							role="alert"
							variant="error"
							description={text.publishFailed}
						/>
					) : null}
				</DialogBody>
				<DialogFooter>
					<Button variant="tonal" size="lg" disabled={busy} onClick={onClose}>
						{text.cancel}
					</Button>
					<Button
						variant="filled"
						size="lg"
						loading={busy}
						disabled={blocked}
						onClick={publish}
					>
						{text.publish}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
