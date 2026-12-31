import {
	APIApplicationCommandBasicOption, APIApplicationCommandSubcommandOption, ApplicationCommandOptionType,
	ChatInputCommandInteraction, InteractionContextType, RESTPostAPIChatInputApplicationCommandsJSONBody, SlashCommandBuilder
} from "discord.js";
import ICommand from "./command";

/**
 * Describes a command the way Discord wants it
 */
export function toSlashCommand(command: ICommand): RESTPostAPIChatInputApplicationCommandsJSONBody {
	const builder = new SlashCommandBuilder()
		.setName(command.name)
		.setDescription(command.description)
		.setContexts(InteractionContextType.Guild);
	command.addOptions?.(builder);
	return builder.toJSON();
}

/**
 * Converts the options of a slash command to what the user would have typed after the prefix
 */
export function toArgs(command: ICommand, interaction: ChatInputCommandInteraction): string[] {
	const subcommand = interaction.options.getSubcommand(false);
	const all = toSlashCommand(command).options ?? [];
	const options = subcommand === null
		? all
		: (all.find(option => option.name === subcommand) as APIApplicationCommandSubcommandOption).options ?? [];

	const values = (options as APIApplicationCommandBasicOption[]).flatMap(({ name, type }) => {
		const value = interaction.options.get(name)?.value;
		if (value === undefined) return [];
		return [type === ApplicationCommandOptionType.User ? `<@${value}>` : String(value)];
	});

	return subcommand === null ? values : [subcommand, ...values];
}
