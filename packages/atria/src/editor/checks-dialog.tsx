import {
	Badge,
	Button,
	Dialog,
	DialogBody,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	Icon,
} from '@softistx/material/components';
import { useEditor } from './context';
import type { EditorIssue, IssueTarget } from './issues';

export interface ChecksDialogProps {
	issues: readonly EditorIssue[];
	onFix: (target: IssueTarget) => void;
	onClose: () => void;
}

/** Everything that blocks or weakens the publication, each with its way out. */
export function ChecksDialog({ issues, onFix, onClose }: ChecksDialogProps) {
	const { text } = useEditor();
	return (
		<Dialog open onOpenChange={(open) => (open ? undefined : onClose())}>
			<DialogContent size="md" className="atria-ed-dialog">
				<DialogHeader>
					<DialogTitle>{text.checksTitle}</DialogTitle>
					<DialogDescription
						className={issues.length > 0 ? 'atria-hidden' : undefined}
					>
						{issues.length > 0 ? text.checksTitle : text.allGood}
					</DialogDescription>
				</DialogHeader>
				<DialogBody>
					<ul className="atria-ed-issues">
						{issues.map(({ key, severity, message, target }) => (
							<li key={key}>
								<Badge variant={severity === 'error' ? 'error' : 'warning'}>
									{severity === 'error' ? text.blocking : text.advice}
								</Badge>
								<span>{message}</span>
								{target ? (
									<Button
										variant="tonal"
										size="lg"
										onClick={() => onFix(target)}
									>
										<Icon name="wrench" aria-hidden />
										{text.fix}
									</Button>
								) : null}
							</li>
						))}
					</ul>
				</DialogBody>
				<DialogFooter>
					<Button variant="filled" size="lg" onClick={onClose}>
						{text.done}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
