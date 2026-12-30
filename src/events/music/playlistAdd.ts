import { Playlist, Queue } from "@jadestudios/jukebox";
import { escapeMarkdown } from "discord.js";
import { QueueData } from "../../util/util_customTypes";
import IEvent from "../event";

export default class PlaylistAdd implements IEvent {
	public readonly name: string = 'playlistAdd';
	public readonly once: boolean = false;
	public async execute(...args: any[]): Promise<void> {
		const queue = args[0] as Queue;
		const playlist = args[1] as Playlist;
		await (queue.data as QueueData).panel?.update(`Added ${playlist.songs.length} songs from ${escapeMarkdown(playlist.name)}`, true);
	}
}
