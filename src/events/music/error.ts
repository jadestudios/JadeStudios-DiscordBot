import { DMPErrorMessages, DMPErrors, Queue } from "@jadestudios/discord-music-player";
import createErrorReport from "../../util/util_createErrorReport";
import { logError } from "../../util/util_logger";
import { QueueData } from "../../util/util_customTypes";
import IEvent from "../event";

export default class PlayerError implements IEvent {
	public readonly name: string = 'error';
	public readonly once: boolean = false;
	public async execute(...args: any[]): Promise<void> {
		//The player emits its own error codes as well as real errors
		const error = DMPErrorMessages[args[0] as DMPErrors] ?? args[0];
		const queue = args[1] as Queue;
		const logged = logError('music player', error);
		if (logged.willBeReported) return; //A command is running and answers with it

		const messageChannel = (queue.data as QueueData).channel;
		if (messageChannel.guild.members.me?.isCommunicationDisabled()) return; //No response during timeout

		await messageChannel.send({ embeds: [createErrorReport('music player', [logged])] });
	}
}