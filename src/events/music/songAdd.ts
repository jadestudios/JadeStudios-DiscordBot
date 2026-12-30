import { Queue, Song } from "@jadestudios/jukebox";
import { escapeMarkdown } from "discord.js";
import { QueueData } from "../../util/util_customTypes";
import IEvent from "../event";

export default class SongAdd implements IEvent {
	public readonly name: string = 'songAdd';
	public readonly once: boolean = false;
	public async execute(...args: any[]): Promise<void> {
		const queue = args[0] as Queue;
		const song = args[1] as Song;
		await (queue.data as QueueData).panel?.update(`Added ${escapeMarkdown(song.name)}`, true);
	}
}
