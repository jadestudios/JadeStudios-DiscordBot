import { Guild } from "discord.js";
import guildUsersUpdate from "../../util/util_guildUsersUpdate";
import IEvent from "../event";

export default class GuildCreate implements IEvent {
	public readonly name: string = 'guildCreate';
	public readonly once: boolean = false;
	async execute(...args: any[]): Promise<void> {
		const guild = <Guild> args[0];
		await guildUsersUpdate(guild);
	}
}