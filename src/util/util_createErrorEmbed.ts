import { EmbedBuilder, EmbedAuthorData } from "discord.js";


const auth = {} as EmbedAuthorData;
auth.name = "Encountered Error";
auth.iconURL = "https://raw.githubusercontent.com/jadestudios/JadeStudios-DiscordBot/main/image/warning.png";

/**
	 * Creates an embed for errors
	 * @param string message to include
	 * @returns Discord.EmbedBuilder
 */
export default function createErrorEmbed(string: string): EmbedBuilder {
	const currentEmbed = new EmbedBuilder()
		.setColor('#ff0000')
		.setAuthor(auth)
		.setDescription(string);
	return currentEmbed;
}