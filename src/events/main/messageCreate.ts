import { Message, MessageType } from "discord.js";
import getCommands from "../../commands/command_index";
import { MessageContext } from "../../commands/context";
import runCommand, { namesOf } from "../../commands/run_command";
import createErrorReport from "../../util/util_createErrorReport";
import { withErrorReport } from "../../util/util_logger";
import IEvent from "../event";
import { prefix } from "../../configs/config.json"
import { PinHandler } from "../../server/server_PinHandler";
import getWords from "../../words/word_index";
import { Player } from "@jadestudios/discord-music-player";

const escapeRegex = (str: string) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export default class MessageCreate implements IEvent {
	public readonly name: string = 'messageCreate';
	public readonly once: boolean = false;
	private readonly words = getWords();
	private prefixRegex?: RegExp; //Needs the id of the bot, so it is made on the first message

	constructor(private readonly commands = getCommands()) { }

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
			const word = matchedWord && words.get(matchedWord[0]);
			if (!word) return;

			const context = new MessageContext(message);
			await withErrorReport(
				{ name: 'trigger word', guildID: message.guild.id, privateText: [message.content, ...namesOf(context)] },
				() => word.execute(message, [player]),
				errors => context.send({ embeds: [createErrorReport('trigger word', errors)] })
			);
			return;
		}

		const messageArgs = message.content.slice(matchedPrefix[0].length).trim().split(/ +/);
		const command = this.commands.get(messageArgs.shift()?.toLowerCase() ?? '');
		if (command) await runCommand(command, prefix, new MessageContext(message), messageArgs, player);
	}
}
