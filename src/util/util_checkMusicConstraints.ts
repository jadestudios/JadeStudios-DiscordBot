import { Player, Queue } from "@jadestudios/discord-music-player";
import { CommandContext } from "../commands/context";
import createMusicEmbed from "./util_createMusicEmbed";

/**
 * Checks all the typical issues when starting a music stream
 * @param context 
 * @param player DMP player
 * @returns undefined on fail, Queue on success
 */
export default async function checkMusicConstraints(context: CommandContext, player: Player): Promise<undefined | Queue> {
	if (context.member == null || context.guild.members.me == null) return undefined;

		if (!context.member.voice.channel) {
			await context.send({embeds: [createMusicEmbed("Please join a voice channel and try again")]});
			return undefined;
		}

		if (context.guild.members.me.voice.channel && context.member.voice.channel.id !== context.guild.members.me.voice.channel.id) {
			await context.send({embeds: [createMusicEmbed(`We're not in the same voice channel`)]});
			return undefined;
		}

		const queue = player.getQueue(context.guild.id);

		if (typeof queue === 'undefined'){
			await context.send({embeds: [createMusicEmbed(`There is no music playing`)]});
			return undefined;
		}

		if (!queue.isPlaying){
			await context.send({embeds: [createMusicEmbed(`There is no music playing`)]});
			return undefined;
		}

		return queue;
}