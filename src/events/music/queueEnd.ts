import { Queue } from "@jadestudios/jukebox";
import { QueueData } from "../../util/util_customTypes";
import IEvent from "../event";

export default class QueueEnd implements IEvent {
	public readonly name: string = 'queueEnd';
	public readonly once: boolean = false;
	public async execute(...args: any[]): Promise<void> {
		await ((args[0] as Queue).data as QueueData).panel?.update();
	}
}
