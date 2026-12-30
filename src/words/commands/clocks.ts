import { Message } from "discord.js";
import { Player } from "@jadestudios/discord-music-player";
import addMusic from "../../util/util_addMusic";
import IWord from "../word";
import ICommand from "../../commands/command";
import { CommandContext, MessageContext } from "../../commands/context";

const url = 'https://youtu.be/PFW2uSCZ0uE';

export class ClocksWord implements IWord {
	public readonly name: string = 'clocks';
	public async execute(message: Message<true>, misc: [Player]): Promise<void> {
		await addMusic([url], new MessageContext(message), misc[0], true);
	}

}

export class ClocksCommand implements ICommand {
	public readonly name: string = 'clocks';
	public readonly description: string = 'Plays clocks by coldplay';
	public async execute(prefix: string, command: string, context: CommandContext, args: string[], misc: [Player]): Promise<void> {
		await addMusic([url], context, misc[0], !context.needsAnswer);
	}
}
