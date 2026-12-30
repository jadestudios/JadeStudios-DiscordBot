import { SlashCommandBuilder } from "discord.js";
import { AttributeHandler } from "../../server/server_AttributeHandler";
import { Table } from "../../util/util_Table";
import ICommand from "../command";
import { CommandContext } from "../context";

export default class Attributes implements ICommand {
	public readonly name: string = 'attributes';
	public readonly description: string = 'Adds|Deletes|Updates|Lists|Prints attributes';

	/**
	 * Finds a user whether it was via mentions or username/ nickname
	 * @param id Could be name or mention
	 * @returns userID or null on fail
	 */
	private findUserID(attributesHandler: AttributeHandler, id: string): string | null {
		if (id.startsWith('<@!')) {
			id = id.slice(3, id.length - 1);
			return id;
		} else if (id.startsWith('<@')) {
			id = id.slice(2, id.length - 1);
			return id;
		}

		const resolvedUser = attributesHandler.getUserWithName(id);

		return resolvedUser?.userID ?? null;
	}

	/**
	 * Gets a number from a given string
	 * @param numberString 
	 * @returns 0 by default, number if found
	 */
	private getNumber(numberString = ''): number {
		return /^\d+$/.test(numberString) ? Number(numberString) : 0;
	}

	public addOptions(builder: SlashCommandBuilder): void {
		builder.addSubcommand(sub => sub.setName('add').setDescription('Gives a user an attribute')
			.addStringOption(option => option.setName('attribute').setDescription('Name of the attribute').setRequired(true))
			.addUserOption(option => option.setName('user').setDescription('Who has it').setRequired(true))
			.addIntegerOption(option => option.setName('value').setDescription('0 if left out').setMinValue(0)));
		builder.addSubcommand(sub => sub.setName('remove').setDescription('Removes an attribute from a user')
			.addStringOption(option => option.setName('attribute').setDescription('Name of the attribute').setRequired(true))
			.addUserOption(option => option.setName('user').setDescription('Who has it').setRequired(true)));
		builder.addSubcommand(sub => sub.setName('update').setDescription('Changes the value of an attribute')
			.addStringOption(option => option.setName('attribute').setDescription('Name of the attribute').setRequired(true))
			.addUserOption(option => option.setName('user').setDescription('Who has it').setRequired(true))
			.addIntegerOption(option => option.setName('value').setDescription('0 if left out').setMinValue(0)));
		builder.addSubcommand(sub => sub.setName('list').setDescription('Lists the attributes of a user')
			.addUserOption(option => option.setName('user').setDescription('Who has it').setRequired(true)));
		builder.addSubcommand(sub => sub.setName('print').setDescription('Shows one attribute of a user')
			.addStringOption(option => option.setName('attribute').setDescription('Name of the attribute').setRequired(true))
			.addUserOption(option => option.setName('user').setDescription('Who has it').setRequired(true)));
		builder.addSubcommand(sub => sub.setName('printall').setDescription('Shows everyone with an attribute')
			.addStringOption(option => option.setName('attribute').setDescription('Name of the attribute').setRequired(true)));
	}

	public async execute(prefix: string, command: string, context: CommandContext, args: string[]): Promise<void> {

		const invalidMessage = `***Invalid, must be:*** 
								${prefix}${command} <add|remove|update> <Attribute Name> <user> [Attribute Value],
								${prefix}${command} <list> <user>,
								${prefix}${command} <print> <Attribute Name> <user>,
								${prefix}${command} <printall> <Attribute Name>`;

		if (args.length < 1) { //Checking arg[0] first
			await context.send(invalidMessage);
			return;
		}

		const attributesHandler = new AttributeHandler(`${context.guild.id}.db`);

		switch (args[0].toLowerCase()) {
			case 'add': {

				if (args.length < 3) {
					await context.send(invalidMessage);
					return;
				}

				const numberValue = this.getNumber(args[3]);
				const userID = this.findUserID(attributesHandler, args[2]);

				if (!userID) {
					await context.send(`User: ${args[2]} not found`);
					return;
				}

				if (attributesHandler.addAttribute(userID, args[1], numberValue)) {
					await context.send(`Attribute added`);
				} else {
					await context.send(`Failed to add attribute`);
				}
				break;
			}


			case 'remove': {

				if (args.length < 3) {
					await context.send(invalidMessage);
					return;
				}

				const userID = this.findUserID(attributesHandler, args[2]);

				if (!userID) {
					await context.send(`User: ${args[2]} not found`);
					return;
				}

				if (attributesHandler.deleteAttribute(userID, args[1])) {
					await context.send(`Attribute removed`);
				} else {
					await context.send(`Failed to remove attribute`);
				}
				break;
			}


			case 'update': {

				if (args.length < 3) {
					await context.send(invalidMessage);
					return;
				}

				const userID = this.findUserID(attributesHandler, args[2]);

				if (!userID) {
					await context.send(`User: ${args[2]} not found`);
					return;
				}

				const numberValue = this.getNumber(args[3]);

				if (attributesHandler.updateAttribute(userID, args[1], numberValue)) {
					await context.send(`Attribute updated`);
				} else {
					await context.send(`Failed to update attribute`);
				}

				break;
			}


			case 'list': {

				if (args.length < 2) {
					await context.send(invalidMessage);
					return;
				}

				const userID = this.findUserID(attributesHandler, args[1]);

				if (!userID) {
					await context.send(`User: ${args[1]} not found`);
					return;
				}

				let listAttributes = '\n';

				attributesHandler.getAttributes(userID).forEach(attribute => {
					listAttributes += attribute.name + '\n';
				});

				const userDisplayName = attributesHandler.getDisplayName(userID);
				await context.send(`**${userDisplayName}** has the following attributes: ${listAttributes}`);
			}
				break;

			case 'print': {

				if (args.length < 3) {
					await context.send(invalidMessage);
					return;
				}

				const userID = this.findUserID(attributesHandler, args[2]);

				if (!userID) {
					await context.send(`User: ${args[2]} not found`);
					return;
				}

				const currentAttribute = attributesHandler.getAttribute(userID, args[1]);

				if (typeof currentAttribute === 'undefined') {
					await context.send(`Cannot find attribute`);
				} else {
					const userDisplayName = attributesHandler.getDisplayName(userID);
					await context.send(`**User:** ${userDisplayName} \n**Attribute:** ${currentAttribute.name} \n**Value:** ${currentAttribute.value}`);
				}

				break;
			}


			case 'printall': {

				if (args.length < 2) {
					await context.send(invalidMessage);
					return;
				}

				const userWithAttribute = attributesHandler.getAllWithAttribute(args[1]);

				if (userWithAttribute.length === 0) {
					await context.send('Ah, no one has this attribute.');
					return;
				}

				const table = new Table(2, 10, 'center');
				table.add(['Attribute :: ', `${args[1]}`]);
				table.add(['** User **', '** Value **']);
				table.add(['', '']);

				userWithAttribute.forEach(attribute => {
					const userDisplayName = attributesHandler.getDisplayName(attribute.userID);
					table.add([userDisplayName ? userDisplayName : '', String(attribute.value)]);
				});

				await context.send('```' + table.toString() + '```');
				break;
			}


			default:
				await context.send(invalidMessage);
				break;
		}
	}

}