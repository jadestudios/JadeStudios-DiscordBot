import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after } from 'node:test';
import { ChannelType, Collection, Message, MessageType } from 'discord.js';

export const GUILD_ID = '857486711645798430';
export const DB_NAME = `${GUILD_ID}.db`;
export const BOT_ID = '1000';

/**
 * Moves the process into an empty temporary folder that has ./prod/configs,
 * since the handlers resolve database paths from the working directory
 */
export function useTempWorkspace(): void {
	const repo = process.cwd();
	const workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'jadestudios-bot-'));
	const configs = path.join(workspace, 'prod', 'configs');
	fs.mkdirSync(configs, { recursive: true });
	fs.copyFileSync(path.join(repo, 'src/configs/timezones_compact.db'), path.join(configs, 'timezones_compact.db'));
	process.chdir(workspace);

	after(() => {
		process.chdir(repo);
		fs.rmSync(workspace, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
	});
}

export interface FakeMessage {
	message: Message<true>;
	/** Everything passed to channel.send */
	sent: any[];
	/** Everything passed to message.reply */
	replies: any[];
	/** Everything passed to author.send */
	dms: any[];
	deleted: () => boolean;
}

/**
 * Builds the parts of a guild message that the bot uses
 * @param content message text
 * @param overrides properties that replace the defaults
 */
export function fakeMessage(content = '', overrides: Record<string, unknown> = {}): FakeMessage {
	const sent: any[] = [];
	const replies: any[] = [];
	const dms: any[] = [];
	let deleted = false;

	const message = {
		content,
		type: MessageType.Default,
		client: { user: { id: BOT_ID } },
		author: { id: '1', bot: false, send: async (m: unknown) => { dms.push(m); } },
		member: { voice: { channel: null } },
		guildId: GUILD_ID,
		guild: {
			id: GUILD_ID,
			channels: { resolve: () => null },
			members: {
				me: { voice: { channel: null }, isCommunicationDisabled: () => false },
				cache: new Collection(),
			},
		},
		channel: { id: '500', type: ChannelType.GuildText, send: async (m: unknown) => { sent.push(m); } },
		inGuild: () => true,
		reply: async (m: unknown) => { replies.push(m); },
		delete: async () => { deleted = true; },
		...overrides,
	};

	return { message: message as unknown as Message<true>, sent, replies, dms, deleted: () => deleted };
}
