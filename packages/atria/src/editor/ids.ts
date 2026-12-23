/** A new id, unlikely to be taken: letters and digits after its prefix. */
export function newId(prefix: 'place' | 'link' | 'info' | 'blur' | 'upload') {
	return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}
