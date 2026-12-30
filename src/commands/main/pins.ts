import { ChannelType, TextChannel, SlashCommandBuilder } from "discord.js";
import { PinHandler } from "../../server/server_PinHandler";
import archivePins from "../../util/util_archivePins";
import ICommand from "../command";
import { CommandContext } from "../context";

export default class Pins implements ICommand {
	public readonly name: string = 'pin';
	public readonly description: string = 'Archive these pins'
	public addOptions(builder: SlashCommandBuilder): void {
		builder.addStringOption(option => option.setName('action').setDescription('What to do in this channel').setRequired(true)
			.addChoices({ name: 'set', value: 'set' }, { name: 'archive', value: 'archive' }, { name: 'list', value: 'list' }, { name: 'remove', value: 'remove' }, { name: 'force', value: 'force' }));
	}

	public async execute(prefix: string, command: string, context: CommandContext, args: string[]): Promise<void> {

		const invalidMessage = `***Invalid, must be:*** ${prefix}${command} <set|archive|list|remove|force>
								Please use this command in the channel you want to archive or should archive to`;

		if (args.length < 1) {
			await context.send(invalidMessage);
			return;
		}

		if (context.channel.type !== ChannelType.GuildText) {
			await context.send('Pins can only be archived in normal text channels');
			return;
		}

		const pinHandler = new PinHandler(`${context.guild.id}.db`);

		switch (args[0].toLowerCase()) {
			case 'set': {

				if (pinHandler.addChannel(context.channel.id)) {
					await context.send('This channel will be archived');
				} else {
					await context.send(`Channel already set to be archived - check with ${prefix}pin list`);
				}
				break;
			}


			case 'archive': {

				if (pinHandler.setArchiveChannel(context.channel.id)) {
					await context.send('All pins will be archived to this channel');
				} else {
					await context.send(`Channel is already being used - check with ${prefix}pin list`);
				}
				break;
			}


			case 'list': {
				// Could be simplified to calling <#channelID>, but
				// this checks if channel exists - useful for implementations of other args in this command

				const aChannel = context.guild.channels.resolve(pinHandler.getArchiveChannel());

				if (aChannel == null) {
					await context.send("No archive channel set or does not exist");
					return;
				}

				let toPrint = `Pins from below channels will be archived to <#${aChannel.id}>:\n`;
				pinHandler.getChannels().forEach(pin => {
					const channel = context.guild.channels.resolve(pin);
					if (channel != null) {
						toPrint += `<#${channel.id}>\n`;
					}
				});

				await context.send(toPrint);
				break;
			}


			case 'remove': {

				if (pinHandler.hasChannel(context.channel.id)) {
					pinHandler.deleteChannel(context.channel.id);
					await context.send('This channel will not be archived');
					return;
				}

				if (pinHandler.getArchiveChannel() === context.channel.id) {
					pinHandler.setArchiveChannel('');
					await context.send('This channel will not be used as a pin archive');
					return;
				}

				await context.send('Channel is not being archived or used for pin archives');
				break;
			}


			case 'force': {
				const archive = <TextChannel | null>context.guild.channels.resolve(pinHandler.getArchiveChannel());

				if (archive == null) {
					await context.send("No archive channel set or does not exist");
					return;
				}

				await Promise.all(pinHandler.getChannels().map(async id => {
					const channel = <TextChannel | null>context.guild.channels.resolve(id);
					if (channel) await archivePins(channel, archive);
				}));
				break;
			}

			default:
				await context.send(invalidMessage);
				break;
		}
	}
}