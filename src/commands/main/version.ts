import { readFileSync } from "fs";
import { join } from "path";
import { Colors, EmbedBuilder, TimestampStyles, time } from "discord.js";
import ICommand from "../command";
import { CommandContext } from "../context";

export default class Version implements ICommand {
	public readonly name: string = 'version';
	public readonly description: string = 'Shows the version of the bot and when it was released';
	//Read once, so that it stays the version that is running while an update is being installed
	private readonly info: { version: string, releaseDate: string } = JSON.parse(readFileSync(join(__dirname, '../../../package.json'), 'utf8'));

	public async execute(prefix: string, command: string, context: CommandContext): Promise<void> {
		const { version, releaseDate } = this.info;
		const date = new Date(`${releaseDate}T12:00:00Z`); //At noon it is the same day in nearly every timezone
		await context.send({
			embeds: [new EmbedBuilder()
				.setColor(Colors.Green)
				.setTitle(`Version ${version}`)
				.setDescription(`Released ${time(date, TimestampStyles.LongDate)}`)]
		});
	}
}
