import { Queue, Song } from "@jadestudios/discord-music-player";
import createMusicEmbed from "../../util/util_createMusicEmbed";
import { QueueData } from "../../util/util_customTypes";
import IEvent from "../event";

export default class SongFirst implements IEvent {
	public readonly name: string = 'songFirst';
	public readonly once: boolean = false;
	public async execute(...args: any[]): Promise<void> {
		const queue = args[0] as Queue;
		const song = args[1] as Song;
		const messageChannel = (queue.data as QueueData).channel;
		if (messageChannel.guild.members.me?.isCommunicationDisabled()) return; //No response during timeout

		if (!song.data.content) {
			await messageChannel.send({ embeds: [createMusicEmbed(`Now Playing: ${song.name}`)] });
		} else {
			await messageChannel.send(song.data.content);
		}
	}
}