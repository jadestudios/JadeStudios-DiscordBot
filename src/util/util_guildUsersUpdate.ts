import { Guild } from "discord.js";
import { RoleHandler } from "../server/server_RoleHandler";
import toMemberRecord from "./util_toMemberRecord";

/**
 * Replaces the stored users and roles with the current ones
 * and purges the attributes of users who are gone
 */
export default function guildUsersUpdate(guild: Guild): void {
	if (!guild.available) return;

	const handler = new RoleHandler(`${guild.id}.db`);
	handler.instantiateDB();
	handler.replaceMembers(guild.members.cache.filter(member => !member.user.bot).map(toMemberRecord));
}
