import { Player } from "@jadestudios/discord-music-player";
import checkMusicConstraints from "../../util/util_checkMusicConstraints";
import createMusicEmbed from "../../util/util_createMusicEmbed";
import ICommand from "../command";
import { CommandContext } from "../context";

export default class Shuffle implements ICommand {
	public readonly name: string = 'shuffle';
	public readonly description: string = 'Shuffles the queue';
	public async execute(prefix: string, command: string, context: CommandContext, args: string[], misc: [Player]): Promise<void> {
		const player = misc[0];
		const queue = await checkMusicConstraints(context, player);
		if (!queue) return;

		const songs = queue.shuffle();
		
		if (songs) {
			await context.send({ embeds: [createMusicEmbed(`Shuffled **${songs.length}** song(s)`)] });
		}
	}
}