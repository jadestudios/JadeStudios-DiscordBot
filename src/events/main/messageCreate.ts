import { Message, MessageType } from "discord.js";
import getCommands from "../../commands/command_index";
import IEvent from "../event";
import { prefix } from "../../configs/config.json"
import { PinHandler } from "../../server/server_PinHandler";
import getWords from "../../words/word_index";
import { Player } from "@jadestudios/discord-music-player";

const escapeRegex = (str: string) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export default class MessageCreate implements IEvent {
	public readonly name: string = 'messageCreate';
	public readonly once: boolean = false;
	private readonly commands = getCommands();
	private readonly words = getWords();
	private prefixRegex?: RegExp; //Needs the id of the bot, so it is made on the first message

	public async execute(...args: any[]): Promise<void> {
		const message = <Message>args[0];
		const player = args[1] as Player;
		if (!message.inGuild() || message.member == null || message.author.bot) return;

		if (message.guild.members.me?.isCommunicationDisabled()) return; //No response during timeout

		if (message.type === MessageType.ChannelPinnedMessage) { //Check for new pins
			if (new PinHandler(`${message.guild.id}.db`).hasArchiveChannel()) {
				await message.delete();
			}
			return;
		}

		this.prefixRegex ??= new RegExp(`^(<@!?${message.client.user.id}>|${escapeRegex(prefix)})\\s*`);
		const matchedPrefix = this.prefixRegex.exec(message.content);

		if (!matchedPrefix) { //Words are only checked if there is no prefix
			const [words, wordRegex] = this.words;
			const matchedWord = wordRegex.exec(message.content.toLowerCase());
			if (matchedWord) {
				await words.get(matchedWord[0])?.execute(message, [player]);
			}
			return;
		}

		const messageArgs = message.content.slice(matchedPrefix[0].length).trim().split(/ +/);
		const command = messageArgs.shift()?.toLowerCase();
		if (!command) return;

		try {
			await this.commands.get(command)?.execute(prefix, command, message, messageArgs, [player]);
		} catch (error) {
			console.error(error);
			await message.reply('Failed to execute command');
		}
	}
}
