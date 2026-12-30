import { Message } from "discord.js";
import { Player } from "@jadestudios/discord-music-player";
import addMusic from "../../util/util_addMusic";
import IWord from "../word";
import ICommand from "../../commands/command";
import { CommandContext, MessageContext } from "../../commands/context";

const url = 'https://youtu.be/qbeEO58Hlfo';
const content = { content: 'What was that noise?', files: ['https://raw.githubusercontent.com/jadestudios/JadeStudios-DiscordBot/main/image/mg_alert.jpg'] };

export class HuhWord implements IWord {
	public readonly name: string = 'huh';
	public async execute(message: Message<true>, misc: [Player]): Promise<void> {
		await addMusic([url], new MessageContext(message), misc[0], true, content);
	}

}

export class HuhCommand implements ICommand {
	public readonly name: string = 'huh';
	public readonly description: string = 'Plays mg alert sound';
	public async execute(prefix: string, command: string, context: CommandContext, args: string[], misc: [Player]): Promise<void> {
		await addMusic([url], context, misc[0], !context.needsAnswer, content);
	}
}
