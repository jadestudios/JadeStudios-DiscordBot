import { SlashCommandBuilder } from "discord.js";
import { Player, RepeatMode } from "@jadestudios/discord-music-player";
import checkMusicConstraints from "../../util/util_checkMusicConstraints";
import createMusicEmbed from "../../util/util_createMusicEmbed";
import ICommand from "../command";
import { CommandContext } from "../context";

export default class Queue implements ICommand {
	public readonly name: string = 'queue';
	public readonly description: string = 'Does things with the queue';
	public addOptions(builder: SlashCommandBuilder): void {
		builder.addStringOption(option => option.setName('action').setDescription('Shows the queue if left out').addChoices({ name: 'loop', value: 'loop' }, { name: 'clear', value: 'clear' }));
	}

	public async execute(prefix: string, command: string, context: CommandContext, args: string[], misc: [Player]): Promise<void> {
		const player = misc[0];
		const queue = await checkMusicConstraints(context, player);
		if (!queue) return;

		if (args.length == 0) {
			await context.send({
				embeds: [createMusicEmbed(`**Server Playlist -  ${queue.repeatMode === RepeatMode.QUEUE ? 'looping' : 'Not looping'}**\n**Now Playing** : ${queue.nowPlaying?.name}\n\n**In Queue:**\n` + (queue.songs.map((track, i) => {
					return `**#${i}** - ${track.name}`
				}).slice(1, 4).join('\n') + `${queue.songs.length - 1 > 3 ? '\n**And more**' : ''}` + `\n\nTotal songs in Playlist: **${queue.songs.length}**`))]
			});
			
			return;
		}

		switch (args[0].toLowerCase()) {
			case 'loop': {
				if (queue.repeatMode === RepeatMode.QUEUE) {
					queue.setRepeatMode(RepeatMode.DISABLED);
					await context.send({ embeds: [createMusicEmbed('This queue will not loop')] });
				} else {
					queue.setRepeatMode(RepeatMode.QUEUE);
					await context.send({ embeds: [createMusicEmbed('Looping queue')] });
				}
				break;
			}

			case 'clear': {

				if (queue.songs.length <= 1) {
					await context.send({ embeds: [createMusicEmbed("There is only one song in the queue")] });
					return;
				}
				queue.clearQueue();
				await context.send({ embeds: [createMusicEmbed("Cleared queue")] });

				break;
			}

			default:
				break;
		}

	}
}