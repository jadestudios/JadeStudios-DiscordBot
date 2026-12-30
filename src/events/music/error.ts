import { Queue } from "@jadestudios/discord-music-player";
import createErrorEmbed from "../../util/util_createErrorEmbed";
import { QueueData } from "../../util/util_customTypes";
import IEvent from "../event";

export default class PlayerError implements IEvent {
	public readonly name: string = 'error';
	public readonly once: boolean = false;
	public async execute(...args: any[]): Promise<void> {
		const error = args[0];
		const queue = args[1] as Queue;
		const messageChannel = (queue.data as QueueData).channel;
		if (messageChannel.guild.members.me?.isCommunicationDisabled()) return; //No response during timeout

		await messageChannel.send({ embeds: [createErrorEmbed(`${error}`)] });
	}
}