import { TextField } from '@softistx/material/components';
import { useState } from 'react';
import { linkUrl } from '../parse/urls';
import type { InfoPoint, Label, Place } from '../types';
import { useEditor } from './context';
import { updateItem } from './items';
import { LabelField } from './label-field';

function isLink(value: string): boolean {
	try {
		linkUrl(value, 'link.url');
		return true;
	} catch {
		return false;
	}
}

export interface InfoPanelProps {
	place: Place;
	info: InfoPoint;
}

/** An info point's title, text and link. */
export function InfoPanel({ place, info }: InfoPanelProps) {
	const { text, change, linkDrafts } = useEditor();
	// What is typed, kept apart: the draft only holds an address that works.
	const [url, setUrl] = useState(
		linkDrafts.typed.get(info.id) ?? info.link?.url ?? '',
	);
	const invalid = url !== '' && !isLink(url);
	const edit = (next: (now: InfoPoint) => InfoPoint) =>
		change((draft) =>
			updateItem(draft, place.id, { kind: 'info', id: info.id }, next),
		);
	const typeUrl = (value: string) => {
		setUrl(value);
		const refused = value !== '' && !isLink(value);
		linkDrafts.keep(info.id, refused ? value : undefined);
		if (value === '') edit(({ link: _gone, ...now }) => now);
		else if (isLink(value))
			edit((now) => ({
				...now,
				link: { url: value, labels: now.link?.labels ?? [] },
			}));
	};
	const texts = (value: Label[]) =>
		edit(({ texts: _old, ...now }) =>
			value.length > 0 ? { ...now, texts: value } : now,
		);

	return (
		<>
			<LabelField
				label={text.title}
				labels={info.titles}
				required
				onChange={(titles) => edit((now) => ({ ...now, titles }))}
			/>
			<LabelField
				label={text.text}
				labels={info.texts}
				multiline
				onChange={texts}
			/>
			<TextField
				label={text.linkUrl}
				type="url"
				inputMode="url"
				value={url}
				error={invalid}
				helperText={invalid ? text.linkInvalid : undefined}
				onChange={(event) => typeUrl(event.target.value.trim())}
			/>
			{info.link ? (
				<LabelField
					label={text.linkLabel}
					labels={info.link.labels}
					onChange={(labels) =>
						edit((now) =>
							now.link ? { ...now, link: { ...now.link, labels } } : now,
						)
					}
				/>
			) : null}
		</>
	);
}
