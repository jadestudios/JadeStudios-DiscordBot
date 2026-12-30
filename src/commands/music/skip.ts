import { SlashCommandBuilder } from "discord.js";
import { Player } from "@jadestudios/discord-music-player";
import checkMusicConstraints from "../../util/util_checkMusicConstraints";
import createMusicEmbed from "../../util/util_createMusicEmbed";
import ICommand from "../command";
import { CommandContext } from "../context";

export default class Skip implements ICommand {
	public readonly name: string = 'skip';
	public readonly description: string = 'Skips a stream';
	public addOptions(builder: SlashCommandBuilder): void {
		builder.addIntegerOption(option => option.setName('count').setDescription('How many songs to skip').setMinValue(1));
	}

	public async execute(prefix: string, command: string, context: CommandContext, args: string[], misc: [Player]): Promise<void> {
		const player = misc[0];
		const queue = await checkMusicConstraints(context, player);
		if (!queue) return;
		let index = 0
		if (args.length > 0){
			index = parseInt(args[0])
			index = Number.isNaN(index) ? 0 : index -1 //default is 0
		}

		const songs = queue.skip(index);
		
		if (songs) {
			await context.send({ embeds: [createMusicEmbed(`Skipped: **${songs.name}${index !== 0 ? (' and ' + index + ' others') : ''}**`)] });
		}
	}
}