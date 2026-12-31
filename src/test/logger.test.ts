import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { beforeEach, describe, it, mock } from 'node:test';
import { JukeboxError, JukeboxErrors } from '@jadestudios/jukebox';
import { PinHandler } from '../server/server_PinHandler';
import PlayerError from '../events/music/error';
import createErrorReport from '../util/util_createErrorReport';
import { anonymize, logError, LoggedError, withErrorReport } from '../util/util_logger';
import { DB_NAME, useTempWorkspace } from './helpers';

useTempWorkspace();
mock.method(console, 'error', () => undefined);

const file = path.join('prod', 'logs', 'errors.log');
const entries = () => fs.readFileSync(file, 'utf8').trim().split('\n').map(line => JSON.parse(line));

beforeEach(() => fs.rmSync(path.join('prod', 'logs'), { recursive: true, force: true }));

describe('anonymize', () => {
	it('removes tokens, addresses, links and emails', () => {
		const token = `${'M'.repeat(24)}.${'a'.repeat(6)}.${'b'.repeat(38)}`; //Not a real one
		const text = anonymize(`${token} bob@example.com https://youtu.be/abc?t=1 connect 10.0.0.1:443 ::1 2001:db8::1`);
		assert.equal(text, '<token> <email> <url> connect <ip>:443 <ip> <ip>');
	});

	it('gives the same id the same alias', () => {
		const [a, b, c] = anonymize('857486711645798430 857486711645798430 857486711645798431').split(' ');
		assert.match(a, /^<id:[0-9a-f]{6}>$/);
		assert.equal(a, b);
		assert.notEqual(a, c);
	});

	it('removes paths with account names', () => {
		const inside = path.join(process.cwd(), 'prod', 'x.js');
		assert.equal(anonymize(`at (${inside}:12:5)`), `at (.${path.sep}${path.join('prod', 'x.js')}:12:5)`);
		assert.ok(!anonymize(path.join(os.homedir(), 'secret.txt')).includes(path.basename(os.homedir())));
	});

	it('removes text from users, but only whole words', () => {
		assert.equal(anonymize('No song (secret) by Bob for a cat', ['Secret', 'bob', 'a', '', '(']), 'No song (<private>) by <private> for <private> cat');
	});

	it('leaves ordinary messages alone', () => {
		const text = 'Cannot read properties of undefined (reading \'id\') at Foo::bar 12:30:05';
		assert.equal(anonymize(text), text);
	});
});

describe('logError', () => {
	it('writes what is needed to find the bug, without personal data', () => {
		const error = Object.assign(new Error('Missing Access in 857486711645798430'), {
			code: 50001, method: 'POST', url: `https://discord.com/api/v10/webhooks/857486711645798430/${'x'.repeat(80)}?wait=true`,
			requestBody: { json: { content: 'private message' } },
		});
		const { code } = logError('test', error);
		const [entry] = entries();
		assert.equal(entry.code, code);
		assert.equal(entry.errorCode, 50001);
		assert.match(entry.request, /^POST \/api\/v10\/webhooks\/<id:\w+>\/<redacted>$/);
		assert.ok(entry.stack.some((line: string) => line.includes('logger.test')));
		assert.doesNotMatch(fs.readFileSync(file, 'utf8'), /private message|8574867|xxxxx/);
	});

	it('gives the same bug the same code', () => {
		const make = (text: string) => new Error(text);
		const [a, b] = ['one', 'two'].map(text => logError('test', make(text)).code);
		assert.equal(a, b);
		assert.notEqual(a, logError('test', new TypeError('one')).code);
	});

	it('accepts anything that can be thrown', () => {
		for (const thrown of [undefined, null, 'text', 5, {}]) assert.match(logError('test', thrown).code, /^E-[0-9A-F]{6}$/);
	});

	it('keeps the log small', () => {
		logError('test', 'first');
		fs.appendFileSync(file, 'x'.repeat(1_000_001));
		logError('test', 'second');
		assert.equal(entries().length, 1);
		assert.ok(fs.existsSync(path.join('prod', 'logs', 'errors.old.log')));
	});

	it('does not log duplicates in the database, but does log real errors', () => {
		const handler = new PinHandler(DB_NAME);
		handler.instantiateDB();
		handler.addChannel('1');
		assert.equal(handler.addChannel('1'), 0);
		assert.equal(fs.existsSync(file), false);
		new PinHandler('missing.db').getChannels();
		assert.equal(entries()[0].during, 'database');
	});
});

describe('withErrorReport', () => {
	const collect = async (action: () => unknown, privateText: string[] = []) => {
		const reports: LoggedError[][] = [];
		await withErrorReport({ name: '!test', privateText }, action, async errors => { reports.push(errors); });
		return reports;
	};

	it('reports thrown errors and errors that were only logged', async () => {
		assert.deepEqual(await collect(() => undefined), []);
		const [errors] = await collect(async () => {
			await Promise.resolve();
			logError('database', new Error('disk is full'));
			throw new TypeError('no song called secret');
		}, ['secret']);
		assert.deepEqual(errors.map(error => error.message), ['disk is full', 'no song called <private>']);
		assert.deepEqual(entries().map(entry => entry.during), ['!test > database', '!test']);
	});

	it('reports repeated errors once', async () => {
		const [errors] = await collect(() => { for (let i = 0; i < 5; i++) logError('ping', new Error('down')); });
		assert.equal(errors.length, 1);
	});

	it('survives a report that cannot be sent', async () => {
		await withErrorReport({ name: '!test' }, () => { throw new Error('a'); }, async () => { throw new Error('b'); });
		assert.deepEqual(entries().map(entry => entry.message), ['a', 'b']);
	});

	it('fits into an embed', () => {
		const errors = Array.from({ length: 9 }, (_, i) => ({ code: `E-${i}`, name: 'Error', message: '`'.repeat(3000) }));
		const description = createErrorReport('!test', errors).toJSON().description ?? '';
		assert.ok(description.length < 4096);
		assert.match(description, /4 more/);
	});
});

describe('player errors', () => {
	const queueWith = (sent: any[]) => ({
		data: { channel: { guild: { members: { me: null } }, send: async (m: any) => { sent.push(m); } } },
	});

	it('are sent to the channel of the queue', async () => {
		const sent: any[] = [];
		await new PlayerError().execute('message', queueWith(sent), new JukeboxError(JukeboxErrors.SEARCH_NULL));
		assert.match(sent[0].embeds[0].toJSON().description, /No song was found/);
	});

	it('are reported once when a command causes them', async () => {
		const sent: any[] = [];
		const reports: LoggedError[][] = [];
		await withErrorReport({ name: '!play' }, async () => {
			await new PlayerError().execute('message', queueWith(sent), new Error('Video unavailable'));
			throw new JukeboxError(JukeboxErrors.UNKNOWN);
		}, async errors => { reports.push(errors); });
		assert.equal(sent.length, 0);
		assert.deepEqual(reports[0].map(error => error.message), ['Video unavailable']);
	});
});
