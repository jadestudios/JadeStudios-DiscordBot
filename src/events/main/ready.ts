import { Client, Events } from "discord.js";
import guildUsersUpdate from "../../util/util_guildUsersUpdate";
import { logError } from "../../util/util_logger";
import getCommands from "../../commands/command_index";
import { toSlashCommand } from "../../commands/slash_commands";
import IEvent from "../event";

export default class Ready implements IEvent {
	public readonly name: string = Events.ClientReady;
	public readonly once: boolean = true;

	constructor(private readonly commands = getCommands()) { }

	public async execute(...args: any[]): Promise<void> {
		const client = <Client> args[0];
		try {
			await client.application?.commands.set(this.commands.map(toSlashCommand)); //Replaces the ones from earlier versions
		} catch (error) {
			logError('registering slash commands', error); //Commands with the prefix still work
		}

		await Promise.all(client.guilds.cache.map(guild =>
			guildUsersUpdate(guild).catch(error => logError('member sync', error)))); //One failing guild must not affect the others
		console.log('ready');
	}
}