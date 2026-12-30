import { Player } from "@jadestudios/discord-music-player";
import checkMusicConstraints from "../../util/util_checkMusicConstraints";
import createMusicEmbed from "../../util/util_createMusicEmbed";
import ICommand from "../command";
import { CommandContext } from "../context";

export default class Stop implements ICommand {
	public readonly name: string = 'stop';
	public readonly description: string = 'Stops a stream';
	public async execute(prefix: string, command: string, context: CommandContext, args: string[], misc: [Player]): Promise<void> {
		const player = misc[0];
		const queue = await checkMusicConstraints(context, player);
		if (!queue) return;
		
		queue.stop();
		await context.send({embeds: [createMusicEmbed(`Music stopped`)]});
	}

}