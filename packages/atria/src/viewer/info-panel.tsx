import { Button, Icon, IconButton } from '@softistx/material/components';
import { type KeyboardEvent, useEffect, useId, useRef } from 'react';
import { labelOf } from '../labels';
import type { InfoPoint } from '../types';
import type { ViewerMessages } from './messages';
import type { TourViewerAction } from './types';

export interface InfoPanelProps {
	info: InfoPoint;
	text: ViewerMessages;
	language: string;
	fallback: string;
	action: TourViewerAction | undefined;
	onAction: () => void;
	onClose: () => void;
}

/** An information point, opened over the view. Escape closes it. */
export function InfoPanel(props: InfoPanelProps) {
	const { info, text, language, fallback, action, onClose } = props;
	const title = useId();
	const close = useRef<HTMLButtonElement>(null);
	useEffect(() => {
		close.current?.focus({ preventScroll: true });
	}, []);
	const body = info.texts ? labelOf(info.texts, language, fallback) : '';
	const link = info.link;
	const linkText = link && labelOf(link.labels, language, fallback);
	return (
		<div
			role="dialog"
			aria-labelledby={title}
			className="atria-card atria-info"
			onKeyDown={(event: KeyboardEvent) => {
				if (event.key !== 'Escape') return;
				event.stopPropagation();
				onClose();
			}}
		>
			<div className="atria-info-head">
				<h3 id={title}>{labelOf(info.titles, language, fallback)}</h3>
				<IconButton
					ref={close}
					variant="ghost"
					size="lg"
					aria-label={text.close}
					onClick={onClose}
				>
					<Icon name="xmark" aria-hidden />
				</IconButton>
			</div>
			{info.image ? (
				<img
					src={info.image.url}
					alt={
						info.image.alts ? labelOf(info.image.alts, language, fallback) : ''
					}
				/>
			) : null}
			{body ? <p>{body}</p> : null}
			{link || action ? (
				<div className="atria-info-actions">
					{link ? (
						<Button asChild variant="tonal" size="lg">
							<a href={link.url} target="_blank" rel="noopener noreferrer">
								<Icon name="arrow-up-right-from-square" aria-hidden />
								{linkText || text.openLink}
							</a>
						</Button>
					) : null}
					{action ? (
						<Button size="lg" onClick={props.onAction}>
							<Icon name={action.icon ?? 'paper-plane'} aria-hidden />
							{action.label}
						</Button>
					) : null}
				</div>
			) : null}
		</div>
	);
}
