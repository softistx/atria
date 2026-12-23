/** Runs `load`, again after each wait while it fails; then throws. */
export async function retried<T>(
	load: () => Promise<T>,
	waits: readonly number[],
): Promise<T> {
	for (const wait of waits) {
		try {
			return await load();
		} catch {
			await new Promise((resolve) => setTimeout(resolve, wait));
		}
	}
	return load();
}
