import { Message } from "discord.js";
import createMusicEmbed from "./util_createMusicEmbed";

/**
 * Generic Music Warnings on play
 * @param arg What to search
 * @param message Message obj
 * @param suppressMessage true or false
 * @returns true on message
 */
export default function musicWarningMessages(arg: string, message: Message<true>, suppressMessage: boolean): boolean {
	const warn = (text: string) => {
		if (!suppressMessage) message.channel.send({ embeds: [createMusicEmbed(text)] });
		return true;
	};

	const userChannel = message.member?.voice.channel;
	const botChannel = message.guild.members.me?.voice.channel;

	if (!userChannel) return warn("Please join a voice channel and try again");
	if (botChannel && userChannel.id !== botChannel.id) return warn("We're not in the same voice channel");
	if (!arg) return warn("No song title was included");
	return false;
}
