import { Player, RepeatMode } from "@jadestudios/discord-music-player";
import checkMusicConstraints from "../../util/util_checkMusicConstraints";
import createMusicEmbed from "../../util/util_createMusicEmbed";
import ICommand from "../command";
import { CommandContext } from "../context";

export default class Loop implements ICommand {
	public readonly name: string = 'loop';
	public readonly description: string = 'Loops a song';
	public async execute(prefix: string, command: string, context: CommandContext, args: string[], misc: [Player]): Promise<void> {
		const player = misc[0];
		const queue = await checkMusicConstraints(context, player);
		if (!queue) return;

		if (args.length === 0) {
			if (queue.repeatMode === RepeatMode.SONG) {
				queue.setRepeatMode(RepeatMode.DISABLED);
				await context.send({ embeds: [createMusicEmbed('This song will not loop')] });
			} else {
				queue.setRepeatMode(RepeatMode.SONG);
				await context.send({ embeds: [createMusicEmbed('Looping song')] });
			}
		}
	}
}