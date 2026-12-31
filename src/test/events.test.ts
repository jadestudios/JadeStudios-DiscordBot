import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { Player } from '@jadestudios/jukebox';
import { Events, MessageType } from 'discord.js';
import { prefix } from '../configs/config.json';
import registerEvents from '../events/event_index';
import getMainEvents from '../events/main/main_event_index';
import MessageCreate from '../events/main/messageCreate';
import { PinHandler } from '../server/server_PinHandler';
import createClient from '../util/util_createClient';
import { BOT_ID, DB_NAME, fakeMessage, useTempWorkspace } from './helpers';

useTempWorkspace();

beforeEach(() => {
	const handler = new PinHandler(DB_NAME);
	handler.removeDB();
	handler.instantiateDB();
});

describe('event registration', () => {
	it('uses event names that discord.js emits', () => {
		const known = new Set<string>(Object.values(Events));
		getMainEvents().forEach(event => assert.ok(known.has(event.name), `${event.name} is not a discord.js event`));
	});

	it('attaches to a real client and player without logging in', async () => {
		const client = createClient();
		const player = new Player(client, { installYtDlp: false });
		registerEvents(client, player);
		assert.equal(client.listenerCount(Events.MessageCreate), 1);
		assert.equal(client.listenerCount(Events.ClientReady), 1);
		assert.equal(player.listenerCount('songFirst'), 1);
		await client.destroy();
	});
});

describe('song announcements', () => {
	it('send the content of the command and update the player message', async () => {
		const client = createClient();
		const player = new Player(client, { installYtDlp: false });
		registerEvents(client, player);
		const { message, sent } = fakeMessage();
		const updates: unknown[] = [];
		const panel = { update: async (_: unknown, moveDown?: boolean) => { updates.push(moveDown); } };
		const queue = { data: { panel, channel: Object.assign(message.channel, { guild: message.guild }) } } as any;
		const first = { name: 'first', firstTimeInQueue: false, data: { content: 'custom' } } as any;
		const second = { name: 'second', firstTimeInQueue: true } as any;

		player.emit('songFirst', queue, first);
		player.emit('songChanged', queue, second, first);
		player.emit('songChanged', queue, { ...second, firstTimeInQueue: false }, second); //A repeated song
		await new Promise(setImmediate);

		assert.deepEqual(sent, ['custom']);
		assert.deepEqual(updates, [true, undefined, true]); //Moves for new songs only. The first one is last, since its content is sent before
		await client.destroy();
	});
});

describe('client', () => {
	it('never pings @everyone or roles', async () => {
		const client = createClient();
		assert.deepEqual(client.options.allowedMentions?.parse, ['users']);
		await client.destroy();
	});

	it('survives connection errors', async t => {
		const log = t.mock.method(console, 'error', () => undefined);
		const client = createClient();
		client.emit(Events.Error, new Error('connection lost'));
		assert.equal(log.mock.callCount(), 1);
		await client.destroy();
	});
});

describe('messageCreate', () => {
	const send = async (content: string, overrides = {}) => {
		const fake = fakeMessage(content, overrides);
		new MessageCreate().execute(fake.message, {});
		await new Promise(setImmediate);
		return fake;
	};

	it('runs commands by prefix or mention', async () => {
		assert.deepEqual((await send(`${prefix}ping`)).sent, ['Pong']);
		assert.deepEqual((await send(`${prefix}PING`)).sent, ['Pong']);
		assert.deepEqual((await send(`<@${BOT_ID}> ping`)).sent, ['Pong']);
	});

	it('ignores unknown commands, plain text, bots and DMs', async () => {
		assert.deepEqual((await send(`${prefix}nonsense`)).sent, []);
		assert.deepEqual((await send('good morning')).sent, []);
		assert.deepEqual((await send(`${prefix}ping`, { author: { bot: true } })).sent, []);
		assert.deepEqual((await send(`${prefix}ping`, { inGuild: () => false })).sent, []);
	});

	it('answers trigger words', async () => {
		assert.match((await send('I love SKYRIM')).sent[0], /arrow to the knee/);
		assert.equal((await send('very funny /s')).sent[0].trim().toLowerCase(), 'very funny');
	});

	it('answers trigger words every time', async () => {
		const event = new MessageCreate();
		for (let i = 0; i < 4; i++) {
			const fake = fakeMessage('skyrim');
			await event.execute(fake.message, {});
			assert.equal(fake.sent.length, 1);
		}
	});

	it('reports a command that fails', async t => {
		t.mock.method(console, 'error', () => undefined);
		const fake = fakeMessage(`${prefix}pin list`);
		(fake.message.guild.channels as any).resolve = () => { throw new Error('broken'); };
		await new MessageCreate().execute(fake.message, {});
		assert.match(fake.sent[0].embeds[0].toJSON().description, /pin[^]*Code: \*\*E-[0-9A-F]{6}[^]*broken/);
	});

	it('deletes pin notices only when an archive channel is set', async () => {
		const type = MessageType.ChannelPinnedMessage;
		assert.equal((await send('', { type })).deleted(), false);
		new PinHandler(DB_NAME).setArchiveChannel('600');
		assert.equal((await send('', { type })).deleted(), true);
	});
});
