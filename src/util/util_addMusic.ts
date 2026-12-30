import { Player, Queue, StreamFilters, StreamFiltersName, Utils } from "@jadestudios/jukebox";
import { MessageCreateOptions } from "discord.js";
import { CommandContext } from "../commands/context";
import musicWarningMessages from "./util_musicWarningMessages";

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

	if (Utils.getListProvider(args[0])){
		await playPlaylist([args[0]], queue, customContent);
	}else{
		await playSong(args, queue, customContent)
	}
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
	await queue.join(context.member?.voice.channelId as string);
	return queue;
}

/**
 * Adds a song to a queue
 * @param args What to search
 * @param queue Queue obj
 * @param customContent Anything for Message.channel.send
 * @returns 
 */
async function playSong(args: string[], queue: Queue, customContent?: MessageCreateOptions) {
	let filters: [string] | undefined;
	if (args.length > 1){
		const filter = args[args.length - 1];
		if (Object.hasOwn(StreamFilters, filter)){
			filters = [StreamFilters[filter as StreamFiltersName]];
			args.pop()
		}
	}

	//The song may start before play() is done, so the data has to come with it
	await queue.play(args.join(" "), {filters, data: {content: customContent}});
}

/**
 * Adds a playlist to a queue
 * @param args URL
 * @param queue Queue obj
 * @param customContent Unused
 * @returns 
 */
async function playPlaylist(args: string[], queue: Queue, customContent?: MessageCreateOptions) {
	await queue.playlist(args.join(" "), {data: {content: customContent}});
}