import type { Page } from 'playwright-core';

/** Chromium draws WebGL in software when there is no GPU. */
export const LAUNCH = {
	args: [
		'--use-gl=angle',
		'--use-angle=swiftshader',
		'--enable-unsafe-swiftshader',
	],
};

/** Everything that went wrong on a page: errors, failed requests, CSP reports. */
export async function watch(page: Page): Promise<string[]> {
	const problems: string[] = [];
	page.on('pageerror', (error) => problems.push(`error: ${error.message}`));
	page.on('console', (message) => {
		if (message.type() === 'error') problems.push(`console: ${message.text()}`);
	});
	page.on('requestfailed', (request) =>
		problems.push(`failed: ${request.url()}`),
	);
	page.on('response', (response) => {
		if (response.status() >= 400)
			problems.push(`${response.status()}: ${response.url()}`);
	});
	await page.exposeFunction('reportViolation', (text: string) =>
		problems.push(`csp: ${text}`),
	);
	await page.addInitScript(() => {
		document.addEventListener('securitypolicyviolation', (event) => {
			(
				window as unknown as { reportViolation(text: string): void }
			).reportViolation(`${event.violatedDirective} ${event.blockedURI}`);
		});
	});
	return problems;
}
