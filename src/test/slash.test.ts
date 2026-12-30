import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { ApplicationCommandOptionType, Collection } from 'discord.js';
import getCommands from '../commands/command_index';
import { toSlashCommand } from '../commands/slash_commands';
import InteractionCreate from '../events/main/interactionCreate';
import Ready from '../events/main/ready';
import { AttributeHandler } from '../server/server_AttributeHandler';
import { DB_NAME, fakeMessage, useTempWorkspace } from './helpers';

useTempWorkspace();
const commands = getCommands();
const event = new InteractionCreate(commands);

beforeEach(() => {
	const handler = new AttributeHandler(DB_NAME);
	handler.removeDB();
	handler.instantiateDB();
	handler.addUser('1', 'Bob', '0', 'Bobby');
});

/** Runs a slash command and records what Discord would be asked to do */
async function run(commandName: string, values: Record<string, string | number> = {}, { subcommand = null as string | null, player = {} as unknown, voice = null as unknown, editReply = async () => undefined as unknown } = {}) {
	const { message, sent, dms } = fakeMessage();
	const calls: [string, any][] = [];
	const interaction = {
		commandName,
		guild: message.guild,
		member: { voice: { channel: voice } },
		user: message.author,
		channel: message.channel,
		inCachedGuild: () => true,
		isAutocomplete: () => false,
		isButton: () => false,
		isChatInputCommand: () => true,
		options: {
			getSubcommand: () => subcommand,
			get: (name: string) => name in values ? { value: values[name] } : null,
		},
		deferReply: async () => { calls.push(['defer', undefined]); },
		editReply: async (m: any) => { await editReply(); calls.push(['edit', m]); },
		followUp: async (m: any) => { calls.push(['followUp', m]); },
	};
	await event.execute(interaction, player);
	return { calls, sent, dms, answer: calls.find(([type]) => type === 'edit')?.[1] };
}

describe('slash command definitions', () => {
	it('are accepted by the discord.js validators for every command', () => {
		const definitions = commands.map(toSlashCommand);
		assert.equal(definitions.length, commands.size);
		assert.ok(definitions.length <= 100);
	});

	it('are registered when the bot is ready', async t => {
		t.mock.method(console, 'log', () => undefined);
		let registered: { name: string }[] = [];
		await new Ready(commands).execute({
			guilds: { cache: new Collection() },
			application: { commands: { set: async (list: typeof registered) => { registered = list; } } },
		});
		assert.deepEqual(registered.map(c => c.name).sort(), [...commands.keys()].sort());
	});

	it('list required options first', () => {
		const check = (options: any[] = []) => {
			const required = options.filter(o => o.type > ApplicationCommandOptionType.SubcommandGroup).map(o => Boolean(o.required));
			assert.deepEqual(required, [...required].sort((a, b) => Number(b) - Number(a)));
			options.forEach(o => check(o.options));
		};
		commands.forEach(command => check(toSlashCommand(command).options));
	});
});

describe('slash commands', () => {
	it('defer first and answer once', async () => {
		assert.deepEqual((await run('ping')).calls, [['defer', undefined], ['edit', 'Pong']]);
	});

	it('pass options and subcommands on', async () => {
		assert.match((await run('toss', { sides: 1 })).answer, /\*\*1\*\*/);
		assert.equal((await run('attributes', { value: 5, user: '1', attribute: 'VERY HOT' }, { subcommand: 'add' })).answer, 'Attribute added');
		assert.equal(new AttributeHandler(DB_NAME).getAttribute('1', 'VERY HOT')?.value, 5);
		assert.match((await run('status', { host: 'example.com' }, { subcommand: 'add' })).answer, /Added host/);
		assert.match((await run('pin', { action: 'set' })).answer, /will be archived/);
	});

	it('send reminders to the channel, since the interaction expires', async t => {
		t.mock.timers.enable({ apis: ['setTimeout'] });
		const { answer, sent } = await run('remindme', { number: 20, unit: 'minutes', message: 'feed the cat' });
		assert.match(answer, /Reminder set/);
		t.mock.timers.tick(20 * 60_000);
		assert.deepEqual(sent, ["<@1> **It's time to:** feed the cat"]);
	});

	it('play searches the whole text and uses the filter', async () => {
		const played: any[] = [];
		const player = { createQueue: () => ({
			data: {},
			join: async () => undefined,
			play: async (search: string, options: any) => { played.push([search, options.filters?.length]); return { name: search }; },
		}) };
		const { answer } = await run('play', { song: 'some song', filter: 'nightcore' }, { player, voice: { id: '9' } });
		assert.deepEqual(played, [['some song', 1]]);
		assert.equal(answer.embeds[0].toJSON().description, 'Added some song');
	});

	it('always answer', async () => {
		assert.match((await run('clocks')).answer.embeds[0].toJSON().description, /join a voice channel/);
	});

	it('answer with a report when they fail', async t => {
		t.mock.method(console, 'error', () => undefined);
		const player = { createQueue: () => { throw new Error('no secret here'); } };
		const { answer, calls } = await run('play', { song: 'secret' }, { player, voice: { id: '9' } });
		assert.match(answer.embeds[0].toJSON().description, /\/play[^]*E-[0-9A-F]{6}[^]*no <private> here/);
		assert.equal(calls.length, 2);
	});

	it('answer with a report when the first answer is refused', async t => {
		t.mock.method(console, 'error', () => undefined);
		let tries = 0;
		const { answer } = await run('ping', {}, { editReply: async () => { if (tries++ === 0) throw new Error('too long'); } });
		assert.match(answer.embeds[0].toJSON().description, /too long/);
	});

	it('suggest filters', async () => {
		const respond = async (typed: string) => {
			let result: { name: string }[] = [];
			await event.execute({
				commandName: 'play', inCachedGuild: () => true, isAutocomplete: () => true,
				options: { getFocused: () => typed }, respond: async (list: typeof result) => { result = list; },
			});
			return result.map(r => r.name);
		};
		assert.ok((await respond('')).length <= 25);
		assert.deepEqual(await respond('NIGHTC'), ['nightcore']);
	});
});
