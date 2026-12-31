import { Player, Queue, StreamFilters, StreamFiltersName, Utils } from "@jadestudios/jukebox";
import { escapeMarkdown, MessageCreateOptions } from "discord.js";
import { CommandContext } from "../commands/context";
import createMusicEmbed from "./util_createMusicEmbed";
import { QueueData } from "./util_customTypes";
import musicWarningMessages from "./util_musicWarningMessages";
import { PlayerPanel } from "./util_PlayerPanel";

/**
 * Adds a song to a queue or starts a queue
 * @param args What to search
 * @param context where the command came from
 * @param player Player obj
 * @param suppressMessage true or false
 * @param customContent Anything for Message.channel.send
 * @returns 
 */
export default async function addMusic(args: string[], context: CommandContext, player: Player, suppressMessage: boolean, customContent?: MessageCreateOptions) {
	if (context.member == null || context.guild.members.me == null) return;
	if (await musicWarningMessages(args[0], context, suppressMessage)) return;

	const queue = await joinQueue(context, player);

	const added = Utils.getListProvider(args[0])
		? await playPlaylist([args[0]], queue, context, customContent)
		: await playSong(args, queue, context, customContent);

	//The player message shows it as well, but slash commands need an answer
	if (context.needsAnswer) await context.send({ embeds: [createMusicEmbed(`Added ${escapeMarkdown(added.name)}`)] });
}

/**
 * Joins or creates a Queue
 * @param context where the command came from
 * @param player Player obj
 * @returns the queue
 */
async function joinQueue(context: CommandContext, player: Player):Promise<Queue> {
	const queue = player.createQueue(context.guild.id, {
		data: {
			channel: context.channel
		}
	});
	const data = queue.data as QueueData;
	data.panel ??= new PlayerPanel(queue, data.channel);
	await queue.join(context.member?.voice.channelId as string);
	data.panel.watch();
	return queue;
}

/**
 * Adds a song to a queue
 * @param args What to search
 * @param queue Queue obj
 * @param context where the command came from
 * @param customContent Anything for Message.channel.send
 * @returns the song
 */
async function playSong(args: string[], queue: Queue, context: CommandContext, customContent?: MessageCreateOptions) {
	let filters: [string] | undefined;
	if (args.length > 1){
		const filter = args[args.length - 1];
		if (Object.hasOwn(StreamFilters, filter)){
			filters = [StreamFilters[filter as StreamFiltersName]];
			args.pop()
		}
	}

	//The song may start before play() is done, so the data has to come with it
	return queue.play(args.join(" "), {filters, requestedBy: context.user, data: {content: customContent}});
}

/**
 * Adds a playlist to a queue
 * @param args URL
 * @param queue Queue obj
 * @param context where the command came from
 * @param customContent Unused
 * @returns the playlist
 */
async function playPlaylist(args: string[], queue: Queue, context: CommandContext, customContent?: MessageCreateOptions) {
	return queue.playlist(args.join(" "), {requestedBy: context.user, data: {content: customContent}});
}