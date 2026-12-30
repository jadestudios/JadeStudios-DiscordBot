import { AsyncLocalStorage } from "async_hooks";
import { createHash, createHmac, randomBytes } from "crypto";
import fs from "fs";
import { isIP } from "net";
import os from "os";
import path from "path";
import { DMPError } from "@jadestudios/discord-music-player";
import { token } from "../configs/config.json";

const MAX_LOG_SIZE = 1_000_000; //Bytes. One older file of this size is kept as well

export interface LoggedError {
	/** Same bug, same code. Search the log for it */
	code: string;
	/** Anonymized */
	name: string;
	/** Anonymized */
	message: string;
}

interface Scope {
	name: string;
	guildID?: string;
	/** Text from users that must not end up in the log */
	privateText: string[];
	errors: LoggedError[];
	/** False once the errors were reported */
	open: boolean;
}

const scopes = new AsyncLocalStorage<Scope>();

//Ids are replaced by the same alias until the bot restarts, so that related errors can be matched
const salt = randomBytes(16);
const alias = (id: string) => `<id:${createHmac('sha256', salt).update(id).digest('hex').slice(0, 6)}>`;

const escapeRegex = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Removes everything that identifies a person, a server or this machine
 * @param text what to clean
 * @param privateText words that came from users
 */
export function anonymize(text: string, privateText: string[] = []): string {
	if (token) text = text.replaceAll(token, '<token>');
	text = text
		.replace(/[\w-]{23,}\.[\w-]{6}\.[\w-]{27,}/g, '<token>')
		.replace(/\bhttps?:\/\/[^\s"'<>]+/gi, '<url>');

	const words = [...new Set(privateText.map(word => word.trim()).filter(Boolean))]
		.sort((a, b) => b.length - a.length)
		.map(escapeRegex);
	if (words.length > 0) {
		//Only whole words, since a short one such as "a" would destroy the rest of the text
		text = text.replace(new RegExp(`(?<![\\p{L}\\p{N}])(?:${words.join('|')})(?![\\p{L}\\p{N}])`, 'giu'), '<private>');
	}

	return hidePaths(text)
		.replace(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, '<email>')
		.replace(/\b\d{1,3}(?:\.\d{1,3}){3}\b/g, '<ip>')
		.replace(/(?<![\w:.])[\da-f:.]*:[\da-f:.]*[\da-f:](?![\w:])/gi, match => isIP(match) ? '<ip>' : match)
		.replace(/\b\d{17,20}\b/g, alias);
}

/**
 * Paths contain the name of the account that runs the bot
 */
function hidePaths(text: string): string {
	for (const [folder, replacement] of [[process.cwd(), '.'], [os.homedir(), '~']]) {
		if (folder === path.parse(folder).root) continue; //For example / in Docker
		const pattern = folder.split(/[\\/]/).map(part => `(?:${escapeRegex(part)}|${escapeRegex(encodeURIComponent(part))})`).join('[\\\\/]+');
		text = text.replace(new RegExp(`(?:file:/+)?${pattern}(?![\\w-])`, 'gi'), replacement);
	}
	return text;
}

/**
 * Which Discord endpoint failed. Interaction and webhook addresses contain a token, so long parts are removed
 */
function describeRequest(error: unknown): string | undefined {
	const { method, url } = error as { method?: unknown, url?: unknown };
	if (typeof method !== 'string' || typeof url !== 'string') return undefined;
	const route = url.replace(/^https?:\/\/[^/]+/i, '').split('?')[0].replace(/[^/]{21,}/g, '<redacted>');
	return anonymize(`${method} ${route}`);
}

/**
 * Logs an error without personal data to the console and to ./prod/logs/errors.log
 * @param during what the bot was doing. Never pass text from users
 * @param privateText words that came from users, besides those of the running command
 * @returns what was logged, and if the running command is going to report it
 */
export function logError(during: string, error: unknown, privateText: string[] = []): LoggedError & { willBeReported: boolean } {
	const scope = scopes.getStore();
	const secrets = [...privateText, ...scope?.privateText ?? []];
	const isError = error instanceof Error;
	const name = isError ? error.name : 'Error';
	const errorCode = (error as { code?: unknown } | null)?.code;
	const message = anonymize(isError ? error.message : String(error), secrets);
	const stack = (isError ? error.stack ?? '' : '')
		.split('\n')
		.filter(line => /^\s+at /.test(line)) //The lines before contain the message
		.map(line => anonymize(line.trim()));

	//Messages can contain changing values, so they only count if there is nothing else
	const origin = stack.length > 0 ? stack.slice(0, 3).join() : message.replace(/<id:\w+>/g, '<id>');
	const hash = createHash('sha256').update([name, errorCode, origin].join('|')).digest('hex');
	const logged = { code: `E-${hash.slice(0, 6).toUpperCase()}`, name: anonymize(name), message };

	const cause = isError && error.cause instanceof Error
		? anonymize(`${error.cause.name}: ${error.cause.message}`, secrets)
		: undefined;

	write({
		time: new Date().toISOString(),
		code: logged.code,
		during: scope && scope.name !== during ? `${scope.name} > ${during}` : during,
		server: scope?.guildID && alias(scope.guildID),
		error: logged.name,
		errorCode: typeof errorCode === 'string' || typeof errorCode === 'number' ? errorCode : undefined,
		message,
		request: isError ? describeRequest(error) : undefined,
		cause,
		stack,
	});

	if (scope?.open) scope.errors.push(logged);
	return { ...logged, willBeReported: scope?.open ?? false };
}

function write(entry: Record<string, unknown> & { stack: string[] }): void {
	const { time, code, during, error, message, request, stack } = entry;
	console.error([`[${time}] ${code} during ${during}: ${error}: ${message}`, ...(request ? [request] : []), ...stack].join('\n    '));

	try {
		const folder = path.resolve('prod', 'logs');
		const file = path.join(folder, 'errors.log');
		fs.mkdirSync(folder, { recursive: true });
		if ((fs.statSync(file, { throwIfNoEntry: false })?.size ?? 0) > MAX_LOG_SIZE) {
			fs.renameSync(file, path.join(folder, 'errors.old.log'));
		}
		fs.appendFileSync(file, JSON.stringify(entry) + '\n');
	} catch (writeError) { //Logging must never cause another error
		console.error('Cannot write the log file:', (writeError as NodeJS.ErrnoException).code);
	}
}

/**
 * Runs an action, and reports all errors that were logged or thrown by it. Never throws
 * @param scope name of the action, and what the log needs to know about it
 * @param action what to run
 * @param report sends the errors to Discord. Without it they are only logged
 */
export async function withErrorReport(
	{ name, guildID, privateText = [] }: { name: string, guildID?: string, privateText?: (string | null | undefined)[] },
	action: () => unknown,
	report?: (errors: LoggedError[]) => Promise<unknown>
): Promise<void> {
	const scope: Scope = { name, guildID, privateText: privateText.filter(text => typeof text === 'string'), errors: [], open: true };

	await scopes.run(scope, async () => {
		try {
			await action();
		} catch (error) {
			//The player emits an error with more details right before it throws
			if (!(error instanceof DMPError && scope.errors.length > 0)) logError(name, error);
		}

		scope.open = false;
		if (!report || scope.errors.length === 0) return;

		try {
			await report([...new Map(scope.errors.map(error => [error.code, error])).values()]);
		} catch (error) {
			logError('error report', error);
		}
	});
}
