import { Player } from "@jadestudios/jukebox";
import { AutocompleteInteraction, ChatInputCommandInteraction, Events, Interaction, MessageFlags } from "discord.js";
import getCommands from "../../commands/command_index";
import { InteractionContext } from "../../commands/context";
import runCommand from "../../commands/run_command";
import { toArgs } from "../../commands/slash_commands";
import { PANEL_PREFIX } from "../../util/util_PlayerPanel";
import pressPanelButton from "../../util/util_pressPanelButton";
import IEvent from "../event";

const MAX_SUGGESTIONS = 25; //Limit of Discord

export default class InteractionCreate implements IEvent {
	public readonly name: string = Events.InteractionCreate;
	public readonly once: boolean = false;

	constructor(private readonly commands = getCommands()) { }

	public async execute(...args: any[]): Promise<void> {
		const interaction = <Interaction>args[0];
		const player = args[1] as Player;
		if (!interaction.inCachedGuild()) return;

		if (interaction.isAutocomplete()) {
			await this.suggest(interaction);
		} else if (interaction.isButton()) {
			if (interaction.customId.startsWith(PANEL_PREFIX)) await pressPanelButton(interaction, player);
		} else if (interaction.isChatInputCommand()) {
			await this.runSlashCommand(interaction, player);
		}
	}

	private async suggest(interaction: AutocompleteInteraction): Promise<void> {
		const typed = interaction.options.getFocused().toLowerCase();
		const suggestions = this.commands.get(interaction.commandName)?.suggestions ?? [];
		await interaction.respond(suggestions
			.filter(suggestion => suggestion.toLowerCase().includes(typed))
			.slice(0, MAX_SUGGESTIONS)
			.map(suggestion => ({ name: suggestion, value: suggestion })));
	}

	private async runSlashCommand(interaction: ChatInputCommandInteraction<'cached'>, player: Player): Promise<void> {
		const command = this.commands.get(interaction.commandName);
		if (!command) return;

		if (!interaction.channel) {
			await interaction.reply({ content: 'I cannot see this channel', flags: MessageFlags.Ephemeral });
			return;
		}

		await interaction.deferReply(); //Discord only waits 3 seconds for the first answer
		const context = new InteractionContext(interaction, interaction.channel);
		await runCommand(command, '/', context, toArgs(command, interaction), player);
		await context.finish();
	}
}
