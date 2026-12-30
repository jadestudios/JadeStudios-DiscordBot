import { Player } from "@jadestudios/discord-music-player";
import createMusicEmbed from "../../util/util_createMusicEmbed";
import ICommand from "../command";
import { CommandContext } from "../context";
import { getVoiceConnection } from '@discordjs/voice';

export default class Leave implements ICommand {
	public readonly name: string = 'leave';
	public readonly description: string = 'Leaves a vc';
	public async execute(prefix: string, command: string, context: CommandContext, args: string[], misc: [Player]): Promise<void> {
		if (!context.guild.members.me?.voice.channel) {
			await context.send({ embeds: [createMusicEmbed("I'm not in a voice channel")] });
			return;
		}

		const player = misc[0];
		const queue = player.getQueue(context.guild.id);
		if (typeof queue === 'undefined') {
			getVoiceConnection(context.guild.id)?.destroy(); //Finds voice connection that the music player is bounded to - Fixes subsequent play error after leave here
			await context.guild.members.me.voice.disconnect();
		} else {
			queue.leave();
		}
		await context.send({ embeds: [createMusicEmbed(`Bye!`)] });

		
	}
}