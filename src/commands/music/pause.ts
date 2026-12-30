import { Player } from "@jadestudios/discord-music-player";
import checkMusicConstraints from "../../util/util_checkMusicConstraints";
import createMusicEmbed from "../../util/util_createMusicEmbed";
import ICommand from "../command";
import { CommandContext } from "../context";

export default class Pause implements ICommand {
	public readonly name: string = 'pause';
	public readonly description: string = 'Pauses a song';
	public async execute(prefix: string, command: string, context: CommandContext, args: string[], misc: [Player]): Promise<void> {
		const player = misc[0];
		const queue = await checkMusicConstraints(context, player);
		if (!queue) return;

		if (queue.paused) {
			await context.send({ embeds: [createMusicEmbed(`Music is already paused`)] });
			return;
		}

		queue.setPaused(true);
		
		await context.send({ embeds: [createMusicEmbed(`Paused: ${queue.nowPlaying?.name}`)] });
	}
}