import { Message, SlashCommandBuilder } from "discord.js";
import IWord from "../word";
import ICommand from "../../commands/command";
import { CommandContext } from "../../commands/context";

export class RandomCaseWord implements IWord {
	public readonly name: string = '(([ ][/]\\b([{1}s]))$|([/]\\b([{1}s]))$)'; // '/s or ' /s'
	private readonly reg: RegExp = new RegExp(this.name,'gi');
	public async execute(message: Message<true>): Promise<void> {
		const string = message.content.split(this.reg);
		if (string.length === 0) return;
		const args: string[] = string[0].split(' ');
		if (args.length === 0) return;

		await message.channel.send(randomCaseGen(args));
	}

}

export class RandomCaseCommand implements ICommand {
	public readonly name: string = "s";
	public readonly description: string = "makes your sentences all wobbly";

	public addOptions(builder: SlashCommandBuilder): void {
		builder.addStringOption(option => option.setName('sentence').setDescription('What to change').setRequired(true));
	}

	public async execute(prefix: string, command: string, context: CommandContext, args: string[]): Promise<void> {
		if (args.length === 0) return;
		await context.send(randomCaseGen(args));
	}
}

function randomCaseGen(args: string[]): string {
	return [...args.join(' ')]
		.map(char => Math.random() >= 0.5 ? char.toUpperCase() : char.toLowerCase())
		.join('');
}
