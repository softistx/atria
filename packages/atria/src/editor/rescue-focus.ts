/**
 * When what held the focus was removed, gives it to `wanted`, else to the
 * selected place, else to the first button that adds photos.
 */
export function rescueFocus(root: HTMLElement | null, wanted?: string): void {
	const active = document.activeElement;
	if (active && active !== document.body && active.isConnected) return;
	const target = [
		wanted,
		'.atria-ed-place[data-selected] .atria-ed-pick',
		'.atria-ed-empty button',
	]
		.map((selector) => selector && root?.querySelector<HTMLElement>(selector))
		.find(Boolean);
	if (target) target.focus({ preventScroll: true });
}
