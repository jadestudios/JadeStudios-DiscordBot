import { ActionRowBuilder, ButtonBuilder, ButtonStyle, RESTJSONErrorCodes } from "discord.js";
import ICommand from "../command";
import { CommandContext } from "../context";

export default class Help implements ICommand {
	public readonly name: string = 'help';
	public readonly description: string = 'Shows help page';
	public async execute(prefix: string, command: string, context: CommandContext): Promise<void> {
		const toPrint = 
`To run a command in Discord, use **${prefix}command** or @ me and command.
Everything is also available as a slash command, for example **/ping**.
Responding to this dm will not do anything.
		
**All available commands:**
${prefix}help				
${prefix}attributes add|remove|update <Attribute Name> <user> [Attribute Value]
${prefix}attributes list <user>
${prefix}attributes print <Attribute Name> <user>
${prefix}attributes printall <Attribute Name>
${prefix}highnoon
${prefix}ping
${prefix}pin <set|archive|list|remove|force>
${prefix}remindme <number> <seconds|minutes|hours|days|weeks> <message>
${prefix}remindme <number> <s|m|h|d|w> <message>
${prefix}toss d<number>
${prefix}status hosts
${prefix}status change <Original Host> <New Host>
${prefix}status add <Host>
${prefix}status remove <Host>
${prefix}catjam
${prefix}version
${prefix}music
${prefix}s
		
For more info, click the link below.`;

		const button = new ActionRowBuilder<ButtonBuilder>().addComponents(
			new ButtonBuilder()
				.setStyle(ButtonStyle.Link)
				.setLabel("Command Help")
				.setURL('https://gist.github.com/thenerdoflight/1fdd65669bb7b55fb62cdf2f634690cc')
		);

		try {
			await context.user.send({ content: toPrint, components: [button] });
		} catch (error) {
			if ((error as { code?: unknown }).code !== RESTJSONErrorCodes.CannotSendMessagesToThisUser) throw error;
			await context.reply('Unable to send DM');
			return;
		}
		await context.reply(`Cheers love, the cavalry's here!`);
	}
}
