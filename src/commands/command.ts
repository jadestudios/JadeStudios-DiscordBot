import { Player } from "@jadestudios/discord-music-player";
import { SlashCommandBuilder } from "discord.js";
import { CommandContext } from "./context";

export default interface ICommand {

	readonly name: string;
	readonly description: string;
	/** Suggestions for slash command options that use autocomplete */
	readonly suggestions?: readonly string[];
	/** Adds the options of the slash command. They become args in the order they are added here */
	addOptions?(builder: SlashCommandBuilder): void;
	execute(prefix: string, command: string, context: CommandContext, args: string[], misc: [Player] ): void | Promise<void>;
}
