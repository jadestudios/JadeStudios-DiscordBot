import { Guild } from "discord.js";
import { RoleHandler } from "../server/server_RoleHandler";
import toMemberRecord from "./util_toMemberRecord";

/**
 * Replaces the stored users and roles with the current ones
 * and purges the attributes of users who are gone
 * 
 * Rejects without changing stored users if the member list cannot be loaded
 */
export default async function guildUsersUpdate(guild: Guild): Promise<void> {
	if (!guild.available) return;

	const handler = new RoleHandler(`${guild.id}.db`);
	handler.instantiateDB();

	//The cache lacks offline members of larger servers, who would be purged as if they had left
	const members = await guild.members.fetch();
	handler.replaceMembers(members.filter(member => !member.user.bot).map(toMemberRecord));
}
