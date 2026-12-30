import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { describe, it } from 'node:test';
import { Player, Queue, RepeatMode, Song } from '@jadestudios/jukebox';
import registerEvents from '../events/event_index';
import InteractionCreate from '../events/main/interactionCreate';
import createClient from '../util/util_createClient';
import { PlayerPanel } from '../util/util_PlayerPanel';
import { GUILD_ID, useTempWorkspace } from './helpers';

useTempWorkspace();
const press = new InteractionCreate();

/** A channel that keeps its messages like Discord does */
function fakeChannel(guild: unknown) {
	let id = 100;
	const messages = new Map<string, any>();
	const channel = {
		id: '500', guild, messages, lastMessageId: null as string | null, edits: 0,
		chat: () => { channel.lastMessageId = String(++id); },
		send: async (payload: any) => {
			const message = {
				id: String(++id), createdTimestamp: Date.now(), payload,
				edit: async (changed: any) => {
					if (!messages.has(message.id)) throw Object.assign(new Error('Unknown Message'), { code: 10008 });
					message.payload = changed;
					channel.edits++;
				},
				delete: async () => {
					if (!messages.delete(message.id)) throw Object.assign(new Error('Unknown Message'), { code: 10008 });
				},
			};
			messages.set(message.id, message);
			channel.lastMessageId = message.id;
			return message;
		},
	};
	return channel;
}

/** A real queue of jukebox with a fake voice connection */
function setup(names: string[], isPlaying = true) {
	const client = createClient();
	const player = new Player(client, { installYtDlp: false, timeout: 0, leaveOnStop: false, leaveOnEnd: false });
	registerEvents(client, player);
	const guild = {
		id: GUILD_ID, name: 'server',
		members: { me: { isCommunicationDisabled: () => false, voice: { channelId: '9', channel: { id: '9' } } } },
	};
	const channel = fakeChannel(guild);
	const queue = new Queue(player, guild as any, player.options);
	const connection = Object.assign(new EventEmitter(), {
		time: 60_000, paused: false, resource: undefined, stops: 0,
		setPauseState(state: boolean) { return this.paused = state; },
		stop() { this.stops++; return true; },
		leave() { return undefined; },
	});
	queue.connection = connection as any;
	queue.isPlaying = isPlaying;
	const add = (name: string) => {
		const song = new Song({ name, author: 'artist', duration: '02:00', isLive: false, thumbnail: '', url: `https://youtu.be/${queue.songs.length}` }, queue, { id: '1' } as any);
		queue.songs.push(song);
		return song;
	};
	names.forEach(add);
	const panel = new PlayerPanel(queue, channel as any, 0);
	queue.data = { channel, panel };
	player.setQueue(GUILD_ID, queue);
	panel.watch();

	const shown = () => {
		assert.equal(channel.messages.size, 1, 'there must be exactly one player message');
		const [message] = channel.messages.values();
		const [embed] = message.payload.embeds.map((e: any) => e.toJSON());
		const buttons: any[] = message.payload.components.flatMap((row: any) => row.toJSON().components);
		return {
			message, embed, buttons,
			field: (name: string) => embed.fields?.find((f: any) => f.name.startsWith(name))?.value,
			button: (id: string) => buttons.find(b => b.custom_id === `music:${id}`),
		};
	};
	const click = async (id: string, { voice = '9' as string | null, messageID = shown().message.id } = {}) => {
		const calls: [string, any?][] = [];
		await press.execute({
			customId: `music:${id}`, guildId: GUILD_ID, guild, user: { id: '7', username: 'bob' },
			member: { displayName: 'Bobby', voice: { channelId: voice } }, message: { id: messageID },
			inCachedGuild: () => true, isAutocomplete: () => false, isButton: () => true,
			update: async (m: any) => { calls.push(['update', m]); },
			reply: async (m: any) => { calls.push(['reply', m]); },
			deferUpdate: async () => { calls.push(['defer']); },
			followUp: async (m: any) => { calls.push(['followUp', m]); },
		}, player);
		return calls;
	};
	return { player, queue, panel, channel, connection, add, shown, click };
}

const settle = () => new Promise(resolve => setTimeout(resolve, 30));

describe('player message', () => {
	it('shows the song, progress and queue', async () => {
		const { panel, shown } = setup(['first *song*', 'second', 'third']);
		await panel.update();
		const { embed, field, button } = shown();
		assert.equal(embed.title, 'first *song*');
		assert.match(embed.description, /▬🔘─.*01:00\/02:00/);
		assert.equal(field('Requested by'), '<@1>');
		assert.match(field('Up next (2)'), /\*\*1\.\*\* second .*\n\*\*2\.\*\* third/);
		assert.equal(button('next'), undefined);
		await panel.close();
	});

	it('edits one message, however many updates there are', async () => {
		const { panel, channel, shown } = setup(['a']);
		await Promise.all([panel.update('one'), panel.update('two', true), panel.update()]);
		await panel.update('three', true);
		assert.equal(channel.edits, 1);
		assert.equal(shown().field('Last action'), 'three');
		await panel.close();
	});

	it('moves below the chat only when asked to', async () => {
		const { panel, channel, shown } = setup(['a']);
		await panel.update();
		const { id } = shown().message;
		channel.chat();
		await panel.update();
		assert.equal(shown().message.id, id);
		await panel.update(undefined, true);
		assert.notEqual(shown().message.id, id);
		await panel.close();
	});

	it('comes back after someone deleted it, but not by itself', async t => {
		const log = t.mock.method(console, 'error', () => undefined);
		t.mock.timers.enable({ apis: ['setInterval'] });
		const { panel, channel, shown } = setup(['a']);
		await panel.update();
		channel.messages.clear();
		t.mock.timers.tick(15_000);
		await settle();
		assert.equal(channel.messages.size, 0);
		await panel.update();
		assert.equal(shown().embed.title, 'a');
		assert.equal(log.mock.callCount(), 0);
		await panel.close();
	});

	it('moves the progress bar while playing, not while paused', async t => {
		t.mock.timers.enable({ apis: ['setInterval'] });
		const { panel, connection, shown } = setup(['a']);
		await panel.update();
		connection.time = 90_000;
		t.mock.timers.tick(15_000);
		await settle();
		assert.match(shown().embed.description, /01:30/);
		connection.paused = true;
		connection.time = 100_000;
		t.mock.timers.tick(15_000);
		await settle();
		assert.match(shown().embed.description, /01:30/);
		await panel.close();
	});

	it('is replaced before Discord limits its edits', async () => {
		const { panel, shown } = setup(['a']);
		await panel.update();
		const { message } = shown();
		message.createdTimestamp -= 55 * 60_000;
		await panel.update();
		assert.notEqual(shown().message.id, message.id);
		await panel.close();
	});

	it('handles live streams, missing details and very long names', async () => {
		const { panel, queue, add, shown } = setup(['x'.repeat(400)]);
		Object.assign(queue.songs[0], { isLive: true, author: '', url: '', requestedBy: undefined });
		for (let i = 0; i < 5; i++) add('*'.repeat(400));
		await panel.update('y'.repeat(2000));
		assert.match(shown().embed.description, /Live/);
		await panel.close();
	});

	it('logs when it cannot be sent, and does not throw', async t => {
		const log = t.mock.method(console, 'error', () => undefined);
		const { panel, channel } = setup(['a']);
		channel.send = async () => { throw new Error('Missing Permissions'); };
		await panel.update();
		assert.equal(log.mock.callCount(), 1);
		await panel.close();
	});
});

describe('player message events', () => {
	it('follow the queue from the first song to leaving', async () => {
		const { player, queue, connection, channel, shown } = setup(['a', 'b'], false);
		player.emit('songAdd', queue, queue.songs[1]);
		await settle();
		assert.match(shown().embed.description, /Loading/);
		assert.equal(shown().button('pause').disabled, true);

		queue.isPlaying = true;
		connection.emit('start', undefined);
		await settle();
		assert.match(shown().embed.description, /▶️/);

		const [old] = queue.songs.splice(0, 1);
		player.emit('songChanged', queue, queue.songs[0], old);
		await settle();
		assert.equal(shown().embed.title, 'b');

		queue.songs = [];
		queue.isPlaying = false;
		player.emit('queueEnd', queue);
		await settle();
		assert.match(shown().embed.description, /Nothing is playing/);
		assert.deepEqual(shown().buttons, []);

		queue.leave();
		await settle();
		assert.match(shown().embed.description, /left the voice channel/);
		assert.equal(channel.messages.size, 1);
	});

	it('announce playlists, which are added without songAdd', async () => {
		const { player, queue, panel, shown } = setup(['a']);
		player.emit('playlistAdd', queue, { name: 'mix', songs: [1, 2, 3] } as any);
		await settle();
		assert.equal(shown().field('Last action'), 'Added 3 songs from mix');
		await panel.close();
	});
});

describe('player buttons', () => {
	it('pause and resume', async () => {
		const { panel, connection, click, shown } = setup(['a']);
		await panel.update();
		assert.deepEqual(await click('pause'), [['defer']]);
		assert.equal(connection.paused, true);
		assert.equal(shown().button('pause').label, 'Resume');
		assert.equal(shown().field('Last action'), 'Paused by <@7>');
		await click('pause');
		assert.equal(connection.paused, false);
		await panel.close();
	});

	it('skip, stop, shuffle and loop', async () => {
		const { panel, queue, connection, click, shown } = setup(['a', 'b', 'c']);
		await panel.update();
		await click('skip');
		assert.equal(connection.stops, 1);
		assert.equal(shown().field('Last action'), 'Skipped a by <@7>');
		for (const mode of [RepeatMode.SONG, RepeatMode.QUEUE, RepeatMode.DISABLED]) {
			await click('loop');
			assert.equal(queue.repeatMode, mode);
		}
		await click('shuffle');
		assert.equal(queue.songs[0].name, 'a');
		assert.equal(queue.songs.length, 3);
		await click('stop');
		assert.equal(queue.songs.length, 1);
		await panel.close();
	});

	it('turn pages, without being in the voice channel', async () => {
		const { panel, click, queue, shown } = setup(Array.from({ length: 13 }, (_, i) => `song ${i}`));
		await panel.update();
		assert.equal(shown().button('previous').disabled, true);
		await click('next', { voice: null });
		await click('next', { voice: null });
		assert.match(shown().field('Up next'), /\*\*11\.\*\* song 11/);
		assert.equal(shown().button('next').disabled, true);
		queue.clearQueue();
		await panel.update();
		assert.equal(shown().field('Up next'), 'Nothing');
		await panel.close();
	});

	it('refuse users who are not in the voice channel', async () => {
		const { panel, connection, click } = setup(['a']);
		await panel.update();
		assert.match((await click('stop', { voice: null }))[0][1].content, /join a voice channel/);
		assert.match((await click('stop', { voice: '8' }))[0][1].content, /same voice channel/);
		assert.equal(connection.stops, 0);
		await panel.close();
	});

	it('disappear from messages of earlier players', async () => {
		const { panel, connection, click } = setup(['a']);
		await panel.update();
		assert.deepEqual(await click('stop', { messageID: '1' }), [['update', { components: [] }]]);
		assert.equal(connection.stops, 0);
		await panel.close();
	});

	it('tell only the user when they fail', async t => {
		t.mock.method(console, 'error', () => undefined);
		const { panel, queue, click } = setup(['a']);
		await panel.update();
		queue.skip = () => { throw new Error('broken'); };
		const [, [type, report]] = await click('skip');
		assert.equal(type, 'followUp');
		assert.match(report.embeds[0].toJSON().description, /button skip[^]*broken/);
		await panel.close();
	});
});
