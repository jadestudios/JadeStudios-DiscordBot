import { Queue, Song } from "@jadestudios/jukebox";
import { QueueData } from "../../util/util_customTypes";
import IEvent from "../event";

export default class SongFirst implements IEvent {
	public readonly name: string = 'songFirst';
	public readonly once: boolean = false;
	public async execute(...args: any[]): Promise<void> {
		const queue = args[0] as Queue;
		const song = args[1] as Song;
		const { channel, panel } = queue.data as QueueData;
		if (channel.guild.members.me?.isCommunicationDisabled()) return; //No response during timeout

		if (song.data?.content) await channel.send(song.data.content);
		await panel?.update(undefined, true);
	}
}
