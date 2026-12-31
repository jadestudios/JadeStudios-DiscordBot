import { GuildMember } from "discord.js";
import { RoleHandler } from "../../server/server_RoleHandler";
import toMemberRecord from "../../util/util_toMemberRecord";
import IEvent from "../event";

export default class GuildMemberUpdate implements IEvent {
	public readonly name: string = 'guildMemberUpdate';
	public readonly once: boolean = false;
	execute(...args: any[]): void {
		const newMember = <GuildMember>args[1];
		new RoleHandler(`${newMember.guild.id}.db`).saveMember(toMemberRecord(newMember));
	}
}
