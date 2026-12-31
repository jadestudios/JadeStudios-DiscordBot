import { readFileSync } from "fs";
import { join } from "path";
import { Colors, EmbedBuilder, TimestampStyles, time } from "discord.js";
import getRelease from "../../util/util_getRelease";
import { logError } from "../../util/util_logger";
import ICommand from "../command";
import { CommandContext } from "../context";

export default class Version implements ICommand {
	public readonly name: string = 'version';
	public readonly description: string = 'Shows the version of the bot and when it was released';
	//Read once, so that it stays the version that is running while an update is being installed
	private readonly version: string = JSON.parse(readFileSync(join(__dirname, '../../../package.json'), 'utf8')).version;

	public async execute(prefix: string, command: string, context: CommandContext): Promise<void> {
		const embed = new EmbedBuilder().setColor(Colors.Green).setTitle(`Version ${this.version}`);

		try {
			const release = await getRelease(this.version);
			if (release) {
				//Discord shows these in the timezone and language of the reader
				embed.setURL(release.url)
					.setDescription(`Released ${time(release.date, TimestampStyles.LongDate)} (${time(release.date, TimestampStyles.RelativeTime)})`);
			} else {
				embed.setDescription('Not released yet');
			}
		} catch (error) {
			logError(`${prefix}${command}`, error);
			embed.setDescription('The release date is not available right now');
		}

		await context.send({ embeds: [embed] });
	}
}
