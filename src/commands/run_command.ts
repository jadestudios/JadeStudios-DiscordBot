import { Player } from "@jadestudios/discord-music-player";
import createErrorReport from "../util/util_createErrorReport";
import { withErrorReport } from "../util/util_logger";
import ICommand from "./command";
import { CommandContext } from "./context";

/**
 * Names that must not end up in the log
 */
export function namesOf({ user, member, guild, channel }: CommandContext): (string | null | undefined)[] {
	return [user.username, user.globalName, member?.displayName, guild.name, channel.name];
}

/**
 * Runs a command and answers with a report if anything fails
 */
export default async function runCommand(command: ICommand, prefix: string, context: CommandContext, args: string[], player: Player): Promise<void> {
	const name = `${prefix}${command.name}`;
	await withErrorReport(
		{ name, guildID: context.guild.id, privateText: [args.join(' '), ...args, ...namesOf(context)] },
		() => command.execute(prefix, command.name, context, [...args], [player]),
		errors => context.send({ embeds: [createErrorReport(name, errors)] })
	);
}
