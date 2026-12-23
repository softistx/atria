import type { StorybookConfig } from '@storybook/react-vite';
import tailwindcss from '@tailwindcss/vite';

const config: StorybookConfig = {
	stories: ['../stories/**/*.stories.tsx'],
	framework: '@storybook/react-vite',
	addons: [],
	staticDirs: [
		{
			from: '../node_modules/@fortawesome/fontawesome-free/sprites',
			to: '/assets/icons/sprites',
		},
		{ from: '../stories/photos', to: '/photos' },
	],
	core: { disableTelemetry: true },
	// These inject <style> elements without a nonce, which the strict CSP of the
	// checks refuses.
	features: {
		backgrounds: false,
		outline: false,
		measure: false,
		highlight: false,
	},
	viteFinal: async (viteConfig) => ({
		...viteConfig,
		// @softistx/material's stylesheet is Tailwind 4 source.
		plugins: [...(viteConfig.plugins ?? []), tailwindcss()],
	}),
};

export default config;
