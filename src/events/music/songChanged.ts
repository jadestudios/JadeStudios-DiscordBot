import { Song } from "@jadestudios/jukebox";
import SongFirst from "./songFirst";

/**
 * Announces the songs after the first one, but not again when they repeat
 */
export default class SongChanged extends SongFirst {
	public readonly name: string = 'songChanged';
	public async execute(...args: any[]): Promise<void> {
		if ((args[1] as Song).firstTimeInQueue) await super.execute(...args);
	}
}
