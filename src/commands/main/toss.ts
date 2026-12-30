import { SlashCommandBuilder } from "discord.js";
import ICommand from "../command";
import { CommandContext } from "../context";

export default class Toss implements ICommand {
	public readonly name: string = 'toss';
	public readonly description: string = 'Rolls a dice';
	private readonly diceRegex = new RegExp('^(d?)(\\d+)$');
	public addOptions(builder: SlashCommandBuilder): void {
		builder.addIntegerOption(option => option.setName('sides').setDescription('How many sides the dice has').setMinValue(1).setRequired(true));
	}

	public async execute(prefix: string, command: string, context: CommandContext, args: string[]): Promise<void> {
		const invalidMessage = `**Invalid, must be:** ${prefix}${command} d<number>`;

		if (args.length === 0){
			await context.send(invalidMessage);
			return;
		} 
		
		const matched = args[0].match(this.diceRegex);
		//null on fail, [ 'd20', 'd', '20', index: 0, input: 'd20', groups: undefined ] on success

		if (matched){
			await context.reply(`You rolled: **${Math.floor(Math.random() * (Number(matched[2])) + 1)}**`);
		}else{
			await context.send(invalidMessage);
		}
	}
	
}