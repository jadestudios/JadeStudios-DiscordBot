import ICommand from "../command";
import { CommandContext } from "../context";

export default class Catjam implements ICommand {
	public readonly name: string = "catjam";
	public readonly description: string =  "Does cat jam";
	public async execute(prefix: string, command: string, context: CommandContext): Promise<void> {
		await context.send({
			files: ['https://raw.githubusercontent.com/jadestudios/JadeStudios-DiscordBot/main/image/7776_catJAM.gif']
		});
	}
	
}