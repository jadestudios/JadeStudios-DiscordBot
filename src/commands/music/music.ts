import createMusicEmbed from "../../util/util_createMusicEmbed";
import ICommand from "../command";
import { CommandContext } from "../context";

export default class Music implements ICommand {
	public readonly name: string = 'music';
	public readonly description: string = 'Gets music help page';
	public async execute(prefix: string, command: string, context: CommandContext): Promise<void> {
		if (context.member == null || context.guild == null) return;

		await context.send({
			embeds: [createMusicEmbed(
				`**All commands:** \n\n` +
				`${prefix}play <URL|search query>\n` +
				`${prefix}seek <HH:MM:SS | # in seconds>\n` +
				`${prefix}queue (loop | clear)\n` +
				`${prefix}player\n` +
				`${prefix}crossfade <0-12 seconds>\n` +
				`${prefix}pause | resume | stop | skip | shuffle | leave`
			)]
		});
	}
}