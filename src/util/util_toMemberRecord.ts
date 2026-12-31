import { GuildMember } from "discord.js";
import { RoleHandler_Member } from "../interfaces/sqlite_interfaces";

/**
 * Converts a Discord member into what the database stores
 */
export default function toMemberRecord(member: GuildMember): RoleHandler_Member {
	return {
		userID: member.user.id,
		name: member.user.username,
		discriminator: member.user.discriminator,
		displayName: member.displayName,
		roles: [...member.roles.cache.keys()],
	};
}
