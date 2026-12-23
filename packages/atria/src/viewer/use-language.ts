import { useOptionalI18nContext } from '@softistx/material/i18n';

/** The language asked for, else material's `I18nProvider`'s, else English. */
export function useLanguage(asked: string | undefined): string {
	const i18n = useOptionalI18nContext();
	return asked ?? i18n?.language ?? 'en';
}
