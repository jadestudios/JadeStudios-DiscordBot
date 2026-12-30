import { SlashCommandBuilder } from "discord.js";
import { Player, StreamFilters } from "@jadestudios/discord-music-player";
import addMusic from "../../util/util_addMusic";
import ICommand from "../command";
import { CommandContext } from "../context";

export default class Play implements ICommand {
	public readonly name: string = 'play';
	public readonly description: string = 'Plays a stream';
	public readonly suggestions = Object.keys(StreamFilters).sort();

	public addOptions(builder: SlashCommandBuilder): void {
		builder.addStringOption(option => option.setName('song').setDescription('URL or what to search for').setRequired(true));
		builder.addStringOption(option => option.setName('filter').setDescription('See /filters').setAutocomplete(true));
	}

	public async execute(prefix: string, command: string, context: CommandContext, args: string[], misc: [Player]): Promise<void> {
		await addMusic(args, context, misc[0], false);
	}

}