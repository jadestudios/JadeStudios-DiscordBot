import { Player } from "@jadestudios/discord-music-player";
import checkMusicConstraints from "../../util/util_checkMusicConstraints";
import createMusicEmbed from "../../util/util_createMusicEmbed";
import ICommand from "../command";
import { CommandContext } from "../context";

export default class Resume implements ICommand {
	public readonly name: string = 'resume';
	public readonly description: string = 'Resumes a song';
	public async execute(prefix: string, command: string, context: CommandContext, args: string[], misc: [Player]): Promise<void> {
		const player = misc[0];
		const queue = await checkMusicConstraints(context, player);
		if (!queue) return;

		if (!queue.paused) {
			await context.send({ embeds: [createMusicEmbed(`Music is already playing`)] });
			return;
		}

		queue.setPaused(false);
		
		await context.send({ embeds: [createMusicEmbed(`Resumed: ${queue.nowPlaying?.name}`)] });
	}
}