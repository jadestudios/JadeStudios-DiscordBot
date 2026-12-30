import { SlashCommandBuilder } from "discord.js";
import { Player} from "@jadestudios/discord-music-player";
import checkMusicConstraints from "../../util/util_checkMusicConstraints";
import createMusicEmbed from "../../util/util_createMusicEmbed";
import ICommand from "../command";
import { CommandContext } from "../context";

export default class Seek implements ICommand {
	public readonly name: string = 'seek';
	public readonly description: string = 'Seeks a song';
	public addOptions(builder: SlashCommandBuilder): void {
		builder.addStringOption(option => option.setName('time').setDescription('HH:MM:SS, MM:SS or seconds').setRequired(true));
	}

	public async execute(prefix: string, command: string, context: CommandContext, args: string[], misc: [Player]): Promise<void> {
		const player = misc[0];
		const queue = await checkMusicConstraints(context, player);
		if (!queue) return;

		if (args.length == 0) {
			await context.send({ embeds: [createMusicEmbed(`Please indicate a time to seek to`)] });
			return;
		}

		let timeCount = 0; //In seconds

		if (args[0].includes(':')) { //Checks for colon
			const substrings = args[0].split(':'); //Splits by colon for formats up to HH:MM:SS
			switch (substrings.length) {
				case 2: {
					const min = (parseInt(substrings[0]) * 60); //Converts MM to SS and adds to timeCount
					timeCount += (!Number.isNaN(min) ? min : 0);
				}
					break;

				case 3: {
					const hour = (parseInt(substrings[0]) * 60 * 60); //Converts HH to SS and adds to timeCount
					timeCount += (!Number.isNaN(hour) ? hour : 0);
					const min = (parseInt(substrings[1]) * 60); //Converts MM to SS and adds to timeCount
					timeCount += (!Number.isNaN(min) ? min : 0);
					break;
				}
				default:
					break;
			}
			const seconds = (parseInt(substrings[substrings.length - 1]));//Adds SS to timeCount
			timeCount += (!Number.isNaN(seconds) ? seconds : 0);

		} else {
			const seconds = parseInt(args[0]);
			timeCount += (!Number.isNaN(seconds) ? seconds : 0);
		}

		if (await queue.seek(timeCount * 1000)) { //seeks in ms
			await context.send({ embeds: [createMusicEmbed(`Seeked to **${args[0]}**`)] });
		}
	}
}