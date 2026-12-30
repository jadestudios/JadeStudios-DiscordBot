import { EmbedBuilder, EmbedAuthorData } from "discord.js";


const auth = {} as EmbedAuthorData;
auth.name = "Encountered Error";
auth.iconURL = "https://raw.githubusercontent.com/jadestudios/JadeStudios-DiscordBot/main/image/warning.png";

/**
	 * Creates an embed for all music related responses
	 * @param string message to include
	 * @returns Discord.EmbedBuilder
 */
export default function createMusicEmbed(string: string): EmbedBuilder {
	const currentEmbed = new EmbedBuilder()
		.setColor('#ff0000')
		.setAuthor(auth)
		.setDescription(string);
	return currentEmbed;
}