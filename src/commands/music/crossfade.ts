import { Player } from "@jadestudios/jukebox";
import { SlashCommandBuilder } from "discord.js";
import checkMusicConstraints from "../../util/util_checkMusicConstraints";
import createMusicEmbed from "../../util/util_createMusicEmbed";
import ICommand from "../command";
import { CommandContext } from "../context";

const MAX_SECONDS = 12;

export default class Crossfade implements ICommand {
	public readonly name: string = 'crossfade';
	public readonly description: string = 'Sets how long songs blend into each other';
	public addOptions(builder: SlashCommandBuilder): void {
		builder.addIntegerOption(option => option.setName('seconds').setDescription('0 turns it off. Shows the current length if left out')
			.setMinValue(0).setMaxValue(MAX_SECONDS));
	}

	public async execute(prefix: string, command: string, context: CommandContext, args: string[], misc: [Player]): Promise<void> {
		const queue = await checkMusicConstraints(context, misc[0]);
		if (!queue) return;

		if (args.length === 0) {
			await context.send({ embeds: [createMusicEmbed(describe(queue.crossfade))] });
			return;
		}

		const seconds = /^\d{1,2}$/.test(args[0]) ? Number(args[0]) : NaN;
		if (!(seconds <= MAX_SECONDS)) {
			await context.send({ embeds: [createMusicEmbed(`Please use a number of seconds from 0 to ${MAX_SECONDS}`)] });
			return;
		}

		queue.setCrossfade(seconds * 1000);
		await context.send({ embeds: [createMusicEmbed(`${describe(queue.crossfade)} until I leave the voice channel`)] });
	}
}

function describe(crossfade: number): string {
	return crossfade > 0 ? `Songs blend for **${crossfade / 1000} seconds**` : 'Songs do not blend';
}
