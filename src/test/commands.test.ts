import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeEach, describe, it, mock } from 'node:test';
import { Player, RepeatMode, StreamFilters } from '@jadestudios/jukebox';
import axios from 'axios';
import { ButtonStyle, Colors } from 'discord.js';
import { promise } from 'ping';
import getCommands from '../commands/command_index';
import { MessageContext } from '../commands/context';
import runCommand from '../commands/run_command';
import { HostHandler } from '../server/server_HostHandler';
import { PinHandler } from '../server/server_PinHandler';
import { UserHandler } from '../server/server_UserHandler';
import { DB_NAME, fakeMessage, FakeMessage, useTempWorkspace } from './helpers';

useTempWorkspace();
const commands = getCommands();

async function run(name: string, args: string[] = [], fake: FakeMessage = fakeMessage(), player?: unknown) {
	const command = commands.get(name);
	assert.ok(command, `${name} is not registered`);
	await runCommand(command, '!', new MessageContext(fake.message), args, player as Player);
	return fake;
}

const embedOf = (sent: any) => sent.embeds[0].toJSON();

beforeEach(() => {
	const handler = new UserHandler(DB_NAME);
	handler.removeDB();
	handler.instantiateDB();
	handler.addUser('1', 'Bob', '0', 'Bobby');
});

describe('command index', () => {
	it('registers every command under its own name', () => {
		assert.deepEqual([...commands.keys()].sort(), [
			'attributes', 'catjam', 'clocks', 'crossfade', 'filters', 'help', 'highnoon', 'hilton', 'huh', 'leave', 'loop', 'music',
			'pause', 'pin', 'ping', 'play', 'player', 'queue', 'remindme', 'resume', 's', 'seek', 'shuffle', 'skip', 'status', 'stop', 'toss',
			'version',
		]);
		commands.forEach((command, name) => assert.equal(command.name, name));
	});
});

describe('simple commands', () => {
	it('ping answers', async () => {
		assert.deepEqual((await run('ping')).sent, ['Pong']);
	});

	it('toss rolls within range', async () => {
		for (let i = 0; i < 50; i++) {
			const roll = Number((await run('toss', ['d6'])).replies[0].match(/\d+/)[0]);
			assert.ok(roll >= 1 && roll <= 6);
		}
	});

	it('toss rejects bad input', async () => {
		assert.match((await run('toss', ['six'])).sent[0], /Invalid/);
		assert.match((await run('toss')).sent[0], /Invalid/);
	});

	it('help sends a DM with a link button', async () => {
		const fake = await run('help');
		await new Promise(setImmediate);
		assert.match(fake.dms[0].content, /!remindme/);
		assert.equal(fake.dms[0].components[0].toJSON().components[0].style, ButtonStyle.Link);
		assert.equal(fake.replies.length, 1);
	});

	it('help only hides the error for closed DMs', async t => {
		const log = t.mock.method(console, 'error', () => undefined);
		const failing = (error: Error) => fakeMessage('', { author: { id: '1', send: async () => { throw error; } } });
		assert.deepEqual((await run('help', [], failing(Object.assign(new Error('closed'), { code: 50007 })))).replies, ['Unable to send DM']);
		assert.equal(log.mock.callCount(), 0);
		assert.match(embedOf((await run('help', [], failing(new Error('offline')))).sent[0]).description, /offline/);
	});

	it('s keeps the letters and changes only their case', async () => {
		assert.equal((await run('s', ['Hello', 'World'])).sent[0].trim().toLowerCase(), 'hello world');
	});

	it('hilton builds a valid embed', async () => {
		assert.equal(embedOf((await run('hilton')).sent[0]).author.name, 'Hilton Honors');
	});
});

describe('version', () => {
	const { version } = JSON.parse(readFileSync(join(__dirname, '../../package.json'), 'utf8'));

	it('shows the version even without a release date, and asks again next time', async t => {
		const log = t.mock.method(console, 'error', () => undefined);
		const get = t.mock.method(axios, 'get', async () => ({ status: 404, data: {} }));
		const pending = embedOf((await run('version')).sent[0]);
		assert.equal(pending.title, `Version ${version}`);
		assert.match(pending.description, /Not released yet/);
		assert.equal(log.mock.callCount(), 0);

		get.mock.mockImplementation(async () => { throw new Error('offline'); });
		const offline = embedOf((await run('version')).sent[0]);
		assert.equal(offline.title, `Version ${version}`);
		assert.match(offline.description, /not available/);
		assert.equal(log.mock.callCount(), 1);
	});

	it('shows when it was released, asking GitHub only once', async t => {
		const url = `https://github.com/jadestudios/JadeStudios-DiscordBot/releases/tag/${version}`;
		const get = t.mock.method(axios, 'get', async () => ({ status: 200, data: { html_url: url, published_at: '2026-12-31T12:00:00Z' } }));
		for (let i = 0; i < 2; i++) {
			const embed = embedOf((await run('version')).sent[0]);
			assert.equal(embed.url, url);
			assert.equal(embed.description, 'Released <t:1798718400:D> (<t:1798718400:R>)');
		}
		assert.equal(get.mock.callCount(), 1);
		assert.ok(String(get.mock.calls[0].arguments[0]).endsWith(`/tags/${version}`));
	});
});

describe('highnoon', () => {
	it('finds a place at every hour of the day', async () => {
		mock.timers.enable({ apis: ['Date'] });
		try {
			for (let hour = 0; hour < 24; hour++) {
				mock.timers.setTime(Date.UTC(2026, 0, 1, hour, 30));
				const [answer] = (await run('highnoon')).sent;
				assert.match(answer.content, /High Noon/);
				assert.match(answer.components[0].toJSON().components[0].url, /google/);
			}
		} finally {
			mock.timers.reset();
		}
	});
});

describe('remindme', () => {
	it('replies when the time is up', async () => {
		mock.timers.enable({ apis: ['setTimeout'] });
		try {
			const fake = await run('remindme', ['2', 'minutes', 'feed', 'cat']);
			mock.timers.tick(119_999);
			assert.equal(fake.replies.length, 1);
			mock.timers.tick(1);
			assert.equal(fake.replies[1], "**It's time to:** feed cat");
		} finally {
			mock.timers.reset();
		}
	});

	it('rejects bad input and times that are too long', async () => {
		assert.match((await run('remindme', ['x', 'minutes', 'hi'])).sent[0], /Invalid/);
		assert.match((await run('remindme', ['5', 'years', 'hi'])).sent[0], /Invalid/);
		assert.match((await run('remindme', ['5', 'weeks', 'hi'])).sent[0], /3\.5 weeks/);
	});
});

describe('attributes', () => {
	it('adds, prints, updates and removes', async () => {
		assert.equal((await run('attributes', ['add', 'HOT', 'Bob', '5'])).sent[0], 'Attribute added');
		assert.match((await run('attributes', ['print', 'HOT', '<@1>'])).sent[0], /\*\*Value:\*\* 5/);
		assert.equal((await run('attributes', ['update', 'HOT', '<@!1>', '9'])).sent[0], 'Attribute updated');
		assert.match((await run('attributes', ['printall', 'HOT'])).sent[0], /Bobby.*9/);
		assert.match((await run('attributes', ['list', 'Bobby'])).sent[0], /HOT/);
		assert.equal((await run('attributes', ['remove', 'HOT', 'Bob'])).sent[0], 'Attribute removed');
		assert.match((await run('attributes', ['printall', 'HOT'])).sent[0], /no one/);
	});

	it('treats the value as optional', async () => {
		assert.equal((await run('attributes', ['add', 'HOT', 'Bob'])).sent[0], 'Attribute added');
		assert.match((await run('attributes', ['print', 'HOT', 'Bob'])).sent[0], /\*\*Value:\*\* 0/);
	});

	it('reports unknown users and bad input', async () => {
		assert.match((await run('attributes', ['add', 'HOT', 'nobody', '5'])).sent[0], /not found/);
		assert.match((await run('attributes', ['nonsense'])).sent[0], /Invalid/);
		assert.match((await run('attributes')).sent[0], /Invalid/);
	});
});

describe('pin', () => {
	it('sets, rejects duplicates and removes', async () => {
		assert.match((await run('pin', ['set'])).sent[0], /will be archived/);
		assert.match((await run('pin', ['set'])).sent[0], /already set/);
		assert.match((await run('pin', ['archive'])).sent[0], /already being used/);
		assert.match((await run('pin', ['remove'])).sent[0], /will not be archived/);
	});

	it('sets and clears the archive channel', async () => {
		await run('pin', ['archive']);
		assert.equal(new PinHandler(DB_NAME).getArchiveChannel(), '500');
		await run('pin', ['remove']);
		assert.equal(new PinHandler(DB_NAME).getArchiveChannel(), '');
	});

	describe('force', () => {
		const setup = (send: (m: any) => Promise<void>) => {
			const handler = new PinHandler(DB_NAME);
			handler.addChannel('500');
			handler.setArchiveChannel('600');
			const state = { unpinned: 0 };
			const pin = {
				content: 'keep me', embeds: [], attachments: new Map(), createdAt: new Date(0), url: 'https://discord.com/1',
				author: { tag: 'bob', displayAvatarURL: () => 'https://cdn.discordapp.com/a.png' },
				unpin: async () => { state.unpinned++; },
			};
			const channels: Record<string, unknown> = {
				500: { id: '500', name: 'general', messages: { fetchPins: async () => ({ items: [{ message: pin }], hasMore: false }) } },
				600: { id: '600', send },
			};
			const fake = fakeMessage();
			(fake.message.guild.channels as any).resolve = (id: string) => channels[id] ?? null;
			return { fake, state };
		};

		it('moves pins to the archive channel', async () => {
			const archived: any[] = [];
			const { fake, state } = setup(async m => { archived.push(m); });
			await run('pin', ['force'], fake);
			assert.equal(embedOf(archived[0]).fields[0].value, 'keep me');
			assert.equal(state.unpinned, 1);
		});

		it('keeps a message pinned when it could not be archived', async t => {
			t.mock.method(console, 'error', () => undefined);
			const { fake, state } = setup(async () => { throw new Error('Missing Permissions'); });
			await run('pin', ['force'], fake);
			assert.equal(state.unpinned, 0);
			assert.match(embedOf(fake.sent[0]).description, /!pin[^]*E-[0-9A-F]{6}[^]*Missing Permissions/);
		});

		it('does not archive twice when unpinning triggers it again', async () => {
			let sends = 0;
			const { fake } = setup(async () => { sends++; });
			await Promise.all([run('pin', ['force'], fake), run('pin', ['force'], fake)]);
			assert.equal(sends, 1);
		});
	});
});

describe('status', () => {
	it('manages hosts', async () => {
		assert.match((await run('status', ['add', 'example.com'])).sent[0], /Added host/);
		assert.match((await run('status', ['change', 'example.com', 'example.org'])).sent[0], /Changed host/);
		assert.match((await run('status', ['hosts'])).sent[0], /example\.org/);
		assert.match((await run('status', ['remove', 'example.org'])).sent[0], /Deleted host/);
		assert.deepEqual(new HostHandler(DB_NAME).getHosts().sort(), ['google.com', 'yahoo.com']);
	});

	it('never passes ping options or URLs to the ping program', async t => {
		const probed: string[] = [];
		t.mock.method(promise, 'probe', async (host: string) => { probed.push(host); return { alive: true, avg: '1' }; });
		for (const bad of ['-t', '--help', '/etc', 'a b', 'http://example.com', '../x', 'example.com;ls', '']) {
			assert.match((await run('status', ['add', bad])).sent[0], /plain hostname/, bad);
			assert.match((await run('status', ['change', 'google.com', bad])).sent[0], /plain hostname/, bad);
		}
		assert.match((await run('status', ['add'])).sent[0], /plain hostname/);

		new HostHandler(DB_NAME).addHost('-t'); //As if saved by an older version
		const embed = embedOf((await run('status')).sent[0]);
		assert.match(embed.fields.find((f: any) => f.name.endsWith('-t')).value, /Invalid host/);
		assert.deepEqual(probed.sort(), ['google.com', 'yahoo.com']);
	});

	it('accepts hostnames and IP addresses', async () => {
		for (const good of ['localhost', 'my-site.co.uk', '8.8.8.8', '2001:4860:4860::8888']) {
			assert.match((await run('status', ['add', good])).sent[0], /Added host/, good);
		}
	});

	it('stays within the embed limit', async t => {
		t.mock.method(promise, 'probe', async () => ({ alive: true, avg: '1' }));
		const handler = new HostHandler(DB_NAME);
		for (let i = 0; i < 22; i++) handler.addHost(`host${i}.com`);
		assert.match((await run('status', ['add', 'extra.com'])).sent[0], /Only 24/);
		handler.addHost('extra.com');
		assert.equal(embedOf((await run('status')).sent[0]).fields.length, 25);
	});

	it('reports hosts that are down', async t => {
		t.mock.method(promise, 'probe', async (host: string) => ({ alive: host === 'google.com', avg: '10' }));
		const embed = embedOf((await run('status')).sent[0]);
		assert.equal(embed.color, Colors.Red);
		assert.match(embed.fields.find((f: any) => f.name.includes('google.com')).value, /Success -> 10 ms/);
		assert.match(embed.fields.find((f: any) => f.name.includes('yahoo.com')).value, /Failed/);
	});
});

describe('music commands', () => {
	const inVoice = () => {
		const fake = fakeMessage();
		(fake.message.member as any).voice.channel = { id: '9' };
		return fake;
	};
	const playerWith = (queue?: Record<string, unknown>) => ({
		getQueue: () => queue && { isPlaying: true, songs: [], nowPlaying: { name: 'song' }, ...queue },
	});

	it('needs a voice channel and a playing queue', async () => {
		assert.match(embedOf((await run('pause', [], fakeMessage(), playerWith())).sent[0]).description, /join a voice channel/);
		assert.match(embedOf((await run('pause', [], inVoice(), playerWith())).sent[0]).description, /no music playing/);
	});

	it('refuses users in another voice channel', async () => {
		const fake = inVoice();
		(fake.message.guild.members.me as any).voice.channel = { id: '8' };
		assert.match(embedOf((await run('stop', [], fake, playerWith({}))).sent[0]).description, /same voice channel/);
	});

	it('only accepts real filter names', async () => {
		const played: any[] = [];
		const player = {
			createQueue: () => ({
				data: {},
				join: async () => undefined,
				play: async (search: string, options: any) => { played.push([search, options.filters]); return { name: search }; },
			}),
		};
		await run('play', ['song', 'constructor'], inVoice(), player);
		await run('play', ['song', 'nightcore'], inVoice(), player);
		assert.deepEqual(played, [['song constructor', undefined], ['song', [StreamFilters.nightcore]]]);
	});

	it('seeks in HH:MM:SS, MM:SS and seconds', async () => {
		const times: number[] = [];
		const player = playerWith({ seek: async (ms: number) => { times.push(ms); return true; } });
		for (const arg of ['1:02:03', '2:05', '42']) await run('seek', [arg], inVoice(), player);
		assert.deepEqual(times, [3_723_000, 125_000, 42_000]);
	});

	it('sets the crossfade within limits', async () => {
		const queue = { isPlaying: true, crossfade: 6000, setCrossfade: (ms: number) => { queue.crossfade = ms; return true; } };
		const player = { getQueue: () => queue };
		const answer = async (...args: string[]) => embedOf((await run('crossfade', args, inVoice(), player)).sent[0]).description;
		assert.match(await answer(), /6 seconds/);
		assert.match(await answer('10'), /10 seconds/);
		for (const bad of ['13', '-1', 'x', '1.5']) assert.match(await answer(bad), /from 0 to 12/);
		assert.equal(queue.crossfade, 10_000);
		assert.match(await answer('0'), /do not blend/);
	});

	it('toggles looping', async () => {
		const modes: RepeatMode[] = [];
		const setRepeatMode = (mode: RepeatMode) => modes.push(mode);
		await run('loop', [], inVoice(), playerWith({ repeatMode: RepeatMode.DISABLED, setRepeatMode }));
		await run('loop', [], inVoice(), playerWith({ repeatMode: RepeatMode.SONG, setRepeatMode }));
		assert.deepEqual(modes, [RepeatMode.SONG, RepeatMode.DISABLED]);
	});

	it('filters fits the embed limits', async () => {
		assert.equal(embedOf((await run('filters')).sent[0]).fields.length, 3);
	});
});
