import { CommandContext } from "../commands/context";
import createMusicEmbed from "./util_createMusicEmbed";

/**
 * Generic Music Warnings on play
 * @param arg What to search
 * @param context where the command came from
 * @param suppressMessage true or false
 * @returns true on message
 */
export default async function musicWarningMessages(arg: string, context: CommandContext, suppressMessage: boolean): Promise<boolean> {
	const warn = async (text: string) => {
		if (!suppressMessage) await context.send({ embeds: [createMusicEmbed(text)] });
		return true;
	};

	const userChannel = context.member?.voice.channel;
	const botChannel = context.guild.members.me?.voice.channel;

	if (!userChannel) return warn("Please join a voice channel and try again");
	if (botChannel && userChannel.id !== botChannel.id) return warn("We're not in the same voice channel");
	if (!arg) return warn("No song title was included");
	return false;
}
