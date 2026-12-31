import { TextChannel } from "discord.js";
import createPinEmbed from "./util_createPinEmbed";
import { logError } from "./util_logger";

//Unpinning triggers channelPinsUpdate again, so channels that are in progress are skipped
const inProgress = new Set<string>();

/**
 * Copies the pins of a channel to the archive channel and unpins them
 * 
 * A message stays pinned if it could not be copied
 */
export default async function archivePins(channel: TextChannel, archive: TextChannel): Promise<void> {
	if (inProgress.has(channel.id)) return;
	inProgress.add(channel.id);

	try {
		const pins = await channel.messages.fetchPins();
		for (const { message } of pins.items) {
			try {
				await archive.send({ embeds: [createPinEmbed(message, channel.name)], files: [...message.attachments.values()] });
				await message.unpin();
			} catch (error) {
				logError('archiving pins', error);
			}
		}
	} catch (error) {
		logError('archiving pins', error);
	} finally {
		inProgress.delete(channel.id);
	}
}
