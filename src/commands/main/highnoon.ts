import { ActionRowBuilder, ButtonBuilder, ButtonStyle } from "discord.js";
import ICommand from "../command";
import { CommandContext } from "../context";
import { TimezoneHandler } from "../../server/server_TimezoneHandler";

export default class HighNoon implements ICommand {
	public readonly name: string = 'highnoon';
	public readonly description: string = 'Find where it is noon in the world';
	private readonly time = new TimezoneHandler();
	private readonly timeOffsets = [-660, -600, -540, -480, -420, -360,
									-300, -240, -180, -120, -60, 0,
									60, 120, 180, 240, 300, 360, 420,
									480, 540, 600, 660, 720, 780, 840]
	
	public async execute(prefix: string, command: string, context: CommandContext): Promise<void> {

		const utcHour = new Date().getUTCHours();
		const offset = this.timeOffsets.find(minutes => (utcHour + minutes / 60 + 24) % 24 === 12);
		const place = offset === undefined ? undefined : this.time.getRandomPlace(offset);
		if (!place) {
			return;
		}
		
		const button = new ActionRowBuilder<ButtonBuilder>().addComponents(
			new ButtonBuilder()
				.setStyle(ButtonStyle.Link)
				.setLabel("Google Maps")
				.setURL(place.url)
		);

		await context.send({content: `It's High Noon in:\n${place.placeMessage}`, components: [button]});
	}

	
}