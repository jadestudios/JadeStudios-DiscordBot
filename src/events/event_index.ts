import { Player, PlayerEvents } from "@jadestudios/discord-music-player";
import { Client, ClientEvents } from "discord.js";
import { logError, withErrorReport } from "../util/util_logger";
import IEvent from "./event";
import getMainEvents from "./main/main_event_index";
import getMusicEvents from "./music/music_event_index";

export default function registerEvents(client: Client, player: Player): void {

	getMainEvents().forEach(event => {
		const name = event.name as keyof ClientEvents;
		if (event.once) {
			client.once(name, (...args) => run(event, args));
		} else if (name === 'messageCreate' || name === 'interactionCreate') { //only pushes to command events
			client.on(name, (...args) => run(event, [...args, player]));
		} else {
			client.on(name, (...args) => run(event, args));
		}
	});

	getMusicEvents().forEach(event => {
		player.on(event.name as keyof PlayerEvents, async (...args) => {
			try { //Not in a scope of its own, since the player often fails while a command is running
				await event.execute(...args);
			} catch (error) {
				logError(`player ${event.name}`, error);
			}
		});
	});
}

/**
 * Runs an event and logs errors, so that one bad event does not stop the bot
 */
async function run(event: IEvent, args: unknown[]): Promise<void> {
	await withErrorReport({ name: event.name }, () => event.execute(...args));
}
