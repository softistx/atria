import { LocalizedTextFields } from '@softistx/material/components';
import type { Label } from '../types';
import { useEditor } from './context';
import { fieldLanguages, toLabels, toTexts } from './texts';

export interface LabelFieldProps {
	label: string;
	labels: readonly Label[] | undefined;
	onChange: (labels: Label[]) => void;
	/** The page's language must be written. */
	required?: boolean;
	multiline?: boolean;
}

/** The languages' names in the page's language, capitalised. */
function namesOf(
	languages: readonly string[],
	page: string,
): Record<string, string> {
	const names = new Intl.DisplayNames([page], { type: 'language' });
	return Object.fromEntries(
		languages.map((each) => {
			const name = names.of(each) ?? each;
			return [each, name.charAt(0).toLocaleUpperCase(page) + name.slice(1)];
		}),
	);
}

/** One text per language, over the tour's list of labels. */
export function LabelField(props: LabelFieldProps) {
	const { language, textLanguages } = useEditor();
	const languages = fieldLanguages(language, textLanguages, props.labels);
	const written = toTexts(props.labels);
	const value = Object.fromEntries(
		languages.map((each) => [each, written[each] ?? '']),
	);
	return (
		<LocalizedTextFields
			label={props.label}
			languages={languages}
			languageNames={namesOf(languages, language)}
			primaryLanguages={languages.slice(0, 2)}
			required={props.required ? [language] : []}
			multiline={props.multiline ?? false}
			value={value}
			onChange={(next) => props.onChange(toLabels(next, props.labels))}
		/>
	);
}
