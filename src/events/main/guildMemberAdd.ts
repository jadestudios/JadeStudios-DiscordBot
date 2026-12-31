import { GuildMember } from "discord.js";
import { RoleHandler } from "../../server/server_RoleHandler";
import toMemberRecord from "../../util/util_toMemberRecord";
import { logError } from "../../util/util_logger";
import IEvent from "../event";

export default class GuildMemberAdd implements IEvent {
	public readonly name: string = 'guildMemberAdd';
	public readonly once: boolean = false;
	public async execute(...args: any[]): Promise<void> {
		const member = <GuildMember>args[0];
		const handler = new RoleHandler(`${member.guild.id}.db`);

		if (!handler.hasUser(member.user.id)) {
			handler.saveMember(toMemberRecord(member));
			return;
		}

		//Returning members get their old roles back, as far as the bot is allowed to give them
		const botRole = member.guild.members.me?.roles.botRole;
		if (!botRole) return;

		for (const roleID of handler.getRoles(member.user.id)) {
			try {
				const role = await member.guild.roles.fetch(roleID);
				if (role && role.name !== '@everyone' && role.rawPosition < botRole.rawPosition) {
					await member.roles.add(role);
				}
			} catch (error) {
				logError('restoring roles', error);
			}
		}
	}
}
