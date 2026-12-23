import {
	Badge,
	Button,
	Icon,
	ResponsiveButton,
} from '@softistx/material/components';
import { useEditor } from './context';
import type { TourEditorProps } from './types';

export interface HeaderProps {
	published: TourEditorProps['published'];
	/** How many issues the draft has. */
	issues: number;
	/** No place yet: nothing to preview or publish. */
	empty: boolean;
	onPreview: () => void;
	onChecks: () => void;
	onPublish: () => void;
	onShare: () => void;
}

/** The tour's state and what can be done with it as a whole. */
export function Header(props: HeaderProps) {
	const { published, empty } = props;
	const { text } = useEditor();
	const online = published && !published.outdated;
	const status = published
		? published.outdated
			? text.changed
			: text.online
		: text.draft;

	return (
		<header className="atria-ed-header">
			<div className="atria-ed-title">
				<h2>{text.heading}</h2>
				<Badge variant={online ? 'success' : 'secondary'}>{status}</Badge>
			</div>
			<div className="atria-ed-actions">
				<ResponsiveButton
					variant="tonal"
					size="lg"
					collapse="container"
					collapseBelow="md"
					icon={<Icon name="eye" aria-hidden />}
					tooltip={text.preview}
					disabled={empty}
					onClick={props.onPreview}
				>
					{text.preview}
				</ResponsiveButton>
				<Button variant="tonal" size="lg" onClick={props.onChecks}>
					<Icon name="list-check" aria-hidden />
					{text.checks}
					{props.issues > 0 ? (
						<Badge variant="secondary">{props.issues}</Badge>
					) : null}
				</Button>
				{published ? (
					<Button
						variant={online ? 'filled' : 'tonal'}
						size="lg"
						onClick={props.onShare}
					>
						<Icon name="share" aria-hidden />
						{text.share}
					</Button>
				) : null}
				{online ? null : (
					<Button
						variant="filled"
						size="lg"
						disabled={empty}
						onClick={props.onPublish}
					>
						<Icon name="globe" aria-hidden />
						{text.publish}
					</Button>
				)}
			</div>
		</header>
	);
}
