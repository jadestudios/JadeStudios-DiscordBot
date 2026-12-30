Tests use the built-in Node.js test runner. Run them with `npm test`.

Each file runs in its own process. `useTempWorkspace()` in helpers.ts moves that process
into a temporary folder, so tests never touch the databases in ./prod/configs.

No test logs in to Discord.
