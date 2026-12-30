import { EmbedAuthorData, Message, EmbedBuilder } from "discord.js";
import ICommand from "../../commands/command";


export class HiltonCommand implements ICommand {
	public readonly name: string = 'hilton';
	public readonly description: string = 'Hilton Honors TM Menu';
	public async execute(prefix: string, command: string, message: Message<true>): Promise<void> {
        const auth = {} as EmbedAuthorData;
        auth.name = "Hilton Honors";
        auth.iconURL = "https://raw.githubusercontent.com/jadestudios/JadeStudios-DiscordBot/main/image/HH.jpg";
        const currentEmbed = new EmbedBuilder()
            .setColor('#FFFFFF')
            .setAuthor(auth)
            .setThumbnail(auth.iconURL)
            .setDescription(`We'd be honored to have you. (Plus, it's free)\n[Join Hilton Honors](https://www.hilton.com/en/hilton-honors/) `)
            .addFields(
                {name: 'The benefits start the moment you join', value:'✧ Earn and Use Points\n✧ Exclusive App Features\n✧ Elite-level Benefits\n✧ Lowest Price\n✧ Free Wifi'}
            )
        message.channel.send({ embeds: [currentEmbed]})

    }
} 