import { StreamFilters } from "@jadestudios/discord-music-player";
import createMusicEmbed from "../../util/util_createMusicEmbed";
import ICommand from "../command";
import { CommandContext } from "../context";

export default class Filters implements ICommand {
	public readonly name: string = 'filters';
	public readonly description: string = 'Shows all the filters';
	public async execute(prefix: string, command: string, context: CommandContext): Promise<void> {

		const fields = [{ name: '\u200b', value: '', inline: true },
		{ name: '\u200b', value: '', inline: true },
		{ name: '\u200b', value: '', inline: true }
		];
		const k = Object.keys(StreamFilters).sort();

		let i = 0;
		while (k.length > 0) {
			fields[i].value = fields[i].value.concat(`${k.pop()}\n`);
			i++;
			if (i > fields.length - 1) {
				i = 0
			}
		}

		const currentEmbed = createMusicEmbed(`Append one of these to **${prefix}play** to use!`)
			.setTitle(`**Available Filters**`)
			.addFields(fields);

		await context.send({
			embeds: [currentEmbed]
		});
		return;
	}
}