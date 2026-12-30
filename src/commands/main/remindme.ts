import { SlashCommandBuilder } from "discord.js";
import { logError } from "../../util/util_logger";
import ICommand from "../command";
import { CommandContext } from "../context";

//All supported time words start with a different letter
const milliseconds: Record<string, number> = { w: 604800000, d: 86400000, h: 3600000, m: 60000, s: 1000 };

export default class RemindMe implements ICommand {
	public readonly name: string = "remindme";
	public readonly description: string = "Reminders";

	private readonly numberRegex = /^\d+$/;
	private readonly wordRegex = /^(?:(?:second|minute|hour|day|week)s?|[smhdw])$/;

	public addOptions(builder: SlashCommandBuilder): void {
		builder.addIntegerOption(option => option.setName('number').setDescription('How long to wait').setMinValue(1).setRequired(true));
		builder.addStringOption(option => option.setName('unit').setDescription('Unit of the number').setRequired(true)
			.addChoices({ name: 'seconds', value: 'seconds' }, { name: 'minutes', value: 'minutes' }, { name: 'hours', value: 'hours' }, { name: 'days', value: 'days' }, { name: 'weeks', value: 'weeks' }));
		builder.addStringOption(option => option.setName('message').setDescription('What to remind you of').setRequired(true));
	}

	public async execute(prefix: string, command: string, context: CommandContext, args: string[]): Promise<void> {

		const invalidMessage = `***Invalid, must be:*** ${prefix}${command} <number> <seconds|minutes|hours|days|weeks> <message>`;
		if (args.length < 3) {
			await context.send(invalidMessage);
			return;
		}

		const timeNumber = args[0].match(this.numberRegex);
		const timeWord = args[1].match(this.wordRegex);

		if (timeNumber && timeWord) {

			const totalTime = Number(timeNumber[0]) * milliseconds[timeWord[0][0]];

			if (totalTime > 2147483647) {
				await context.send('I can only support up to 3.5 weeks in advance');
				return;
			}

			const toSend = args.slice(2).join(' ');

			await context.reply(`**Reminder set!**`);

			setTimeout(() => {
				context.notify(`**It's time to:** ${toSend}`).catch(error => logError(this.name, error));
			}, totalTime);

		} else {
			await context.send(invalidMessage);
		}
	}
}
