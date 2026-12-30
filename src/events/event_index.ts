import { Player, PlayerEvents } from "@jadestudios/discord-music-player";
import { Client, ClientEvents } from "discord.js";
import IEvent from "./event";
import getMainEvents from "./main/main_event_index";
import getMusicEvents from "./music/music_event_index";

export default function registerEvents(client: Client, player: Player): void {

	getMainEvents().forEach(event => {
		const name = event.name as keyof ClientEvents;
		if (event.once) {
			client.once(name, (...args) => run(event, args));
		} else if (name === 'messageCreate') { //only pushes to command event
			client.on(name, (...args) => run(event, [...args, player]));
		} else {
			client.on(name, (...args) => run(event, args));
		}
	});

	getMusicEvents().forEach(event => {
		player.on(event.name as keyof PlayerEvents, (...args) => run(event, args));
	});
}

/**
 * Runs an event and logs errors, so that one bad event does not stop the bot
 */
async function run(event: IEvent, args: unknown[]): Promise<void> {
	try {
		await event.execute(...args);
	} catch (error) {
		console.error(`${event.name}:`, error);
	}
}
