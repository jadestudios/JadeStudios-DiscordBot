import assert from 'node:assert/strict';
import { describe, it, mock } from 'node:test';
import { Collection, Guild, Message } from 'discord.js';
import { AttributeHandler } from '../server/server_AttributeHandler';
import { RoleHandler } from '../server/server_RoleHandler';
import createErrorEmbed from '../util/util_createErrorEmbed';
import createMusicEmbed from '../util/util_createMusicEmbed';
import createPinEmbed from '../util/util_createPinEmbed';
import guildUsersUpdate from '../util/util_guildUsersUpdate';
import { Table } from '../util/util_Table';
import { DB_NAME, GUILD_ID, useTempWorkspace } from './helpers';

useTempWorkspace();

describe('Table', () => {
	const render = (alignment: 'left' | 'center' | 'right') => {
		const table = new Table(2, 0, alignment);
		table.add(['SOME 1', 'SOME 2']);
		table.add(['1', '13']);
		return table.toString().split('\n');
	};

	it('returns an empty string without data', () => {
		mock.method(console, 'error', () => undefined);
		const table = new Table(2, 0, 'left');
		assert.equal(table.add(['only one column']), 0);
		assert.equal(table.toString(), '');
	});

	it('draws the borders', () => {
		const lines = render('left');
		assert.equal(lines[0], '╔══════╦══════╗');
		assert.equal(lines[1], '║SOME 1║SOME 2║');
		assert.equal(lines[2], '╠══════╬══════╣');
		assert.equal(lines[4], '╚══════╩══════╝');
	});

	it('aligns the data', () => {
		assert.equal(render('left')[3], '║1     ║13    ║');
		assert.equal(render('center')[3], '║  1   ║  13  ║');
		assert.equal(render('right')[3], '║     1║    13║');
	});

	it('pads the longest value', () => {
		const table = new Table(1, 2, 'left');
		table.add(['abc']);
		assert.equal(table.toString().split('\n')[1], '║abc  ║');
	});
});

describe('embeds', () => {
	it('builds music and error embeds', () => {
		assert.equal(createMusicEmbed('hello').toJSON().description, 'hello');
		assert.equal(createMusicEmbed('hello').toJSON().author?.name, 'Music Player');
		assert.equal(createErrorEmbed('oops').toJSON().author?.name, 'Encountered Error');
	});

	const pinned = (content: string, embeds: unknown[] = []) => ({
		content,
		embeds,
		url: 'https://discord.com/channels/1/2/3',
		createdAt: new Date(0),
		author: { tag: 'bob', displayAvatarURL: () => 'https://cdn.discordapp.com/a.png' },
	} as unknown as Message<true>);

	it('copies a pinned message', () => {
		const embed = createPinEmbed(pinned('text'), 'general').toJSON();
		assert.equal(embed.fields?.[0].value, 'text');
		assert.equal(embed.footer?.text, 'Pinned Message from #general');
	});

	it('cuts long messages to the embed limit', () => {
		assert.equal(createPinEmbed(pinned('a'.repeat(2000)), 'general').toJSON().fields?.[0].value.length, 1024);
	});

	it('handles pins without text, and copies images', () => {
		const embed = createPinEmbed(pinned('', [{ image: { proxyURL: 'https://example.com/i.png' } }]), 'general').toJSON();
		assert.equal(embed.fields, undefined);
		assert.equal(embed.image?.url, 'https://example.com/i.png');
	});
});

describe('guildUsersUpdate', () => {
	const member = (id: string, bot = false) => ({
		user: { id, bot, username: `user${id}`, discriminator: '0' },
		displayName: `display${id}`,
		roles: { cache: new Collection([['10', { id: '10' }]]) },
	});
	type Member = ReturnType<typeof member>;
	const collect = (members: Member[]) => new Collection(members.map(m => [m.user.id, m]));
	const guildWith = (cached: Member[], fetch: () => Promise<unknown>) => ({
		id: GUILD_ID,
		available: true,
		members: { cache: collect(cached), fetch },
	} as unknown as Guild);
	const guild = (...members: Member[]) => guildWith(members, async () => collect(members));

	it('stores members and roles but not bots', async () => {
		await guildUsersUpdate(guild(member('1'), member('2', true)));
		const handler = new RoleHandler(DB_NAME);
		assert.deepEqual(handler.getUsers().map(u => u.userID), ['1']);
		assert.deepEqual(handler.getRoles('1'), ['10']);
	});

	it('removes members who left and keeps attributes of those who stayed', async () => {
		await guildUsersUpdate(guild(member('1'), member('3')));
		const handler = new AttributeHandler(DB_NAME);
		handler.addAttribute('1', 'HOT', 1);
		handler.addAttribute('3', 'HOT', 1);
		await guildUsersUpdate(guild(member('1')));
		assert.deepEqual(handler.getUsers().map(u => u.userID), ['1']);
		assert.deepEqual(handler.getAllWithAttribute('HOT').map(a => a.userID), ['1']);
	});

	it('keeps the attributes of members who are not cached', async () => {
		await guildUsersUpdate(guild(member('1'), member('5')));
		const handler = new AttributeHandler(DB_NAME);
		handler.addAttribute('5', 'OFFLINE', 1);
		await guildUsersUpdate(guildWith([member('1')], async () => collect([member('1'), member('5')])));
		assert.equal(handler.hasUser('5'), 1);
		assert.equal(handler.hasAttribute('5', 'OFFLINE'), 1);
	});

	it('changes nothing when the member list cannot be loaded', async () => {
		await guildUsersUpdate(guild(member('1'), member('6')));
		const handler = new AttributeHandler(DB_NAME);
		handler.addAttribute('6', 'SAFE', 1);
		await assert.rejects(guildUsersUpdate(guildWith([member('1')], async () => { throw new Error('timed out'); })));
		assert.equal(handler.hasUser('6'), 1);
		assert.equal(handler.hasAttribute('6', 'SAFE'), 1);
	});
});
