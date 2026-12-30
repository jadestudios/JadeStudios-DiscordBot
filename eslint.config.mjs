import js from '@eslint/js';
import tseslint from 'typescript-eslint';

export default tseslint.config(
	{ ignores: ['prod/', 'node_modules/'] },
	js.configs.recommended,
	...tseslint.configs.recommended,
	{
		rules: {
			'@typescript-eslint/no-explicit-any': 'warn',
			'@typescript-eslint/no-unused-vars': 'warn',
		},
	},
	{
		//Event arguments differ per event, and the tests use partial fakes
		files: ['src/events/**', 'src/test/**'],
		rules: { '@typescript-eslint/no-explicit-any': 'off' },
	},
);
