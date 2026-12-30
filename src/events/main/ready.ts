import { Client, Events } from "discord.js";
import guildUsersUpdate from "../../util/util_guildUsersUpdate";
import IEvent from "../event";

export default class Ready implements IEvent {
	public readonly name: string = Events.ClientReady;
	public readonly once: boolean = true;
	public async execute(...args: any[]): Promise<void> {
		const client = <Client> args[0];
		await Promise.all(client.guilds.cache.map(guild => guildUsersUpdate(guild).catch(console.error))); //One failing guild must not affect the others
		console.log('ready');
	}
}