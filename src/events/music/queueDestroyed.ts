import { Queue } from "@jadestudios/jukebox";
import { QueueData } from "../../util/util_customTypes";
import IEvent from "../event";

export default class QueueDestroyed implements IEvent {
	public readonly name: string = 'queueDestroyed';
	public readonly once: boolean = false;
	public async execute(...args: any[]): Promise<void> {
		await ((args[0] as Queue).data as QueueData).panel?.close();
	}
}
