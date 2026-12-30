import { Message } from "discord.js";
import ICommand from "../command";

//All supported time words start with a different letter
const milliseconds: Record<string, number> = { w: 604800000, d: 86400000, h: 3600000, m: 60000, s: 1000 };

export default class RemindMe implements ICommand {
	public readonly name: string = "remindme";
	public readonly description: string = "Reminders";

	private readonly numberRegex = /^\d+$/;
	private readonly wordRegex = /^(?:(?:second|minute|hour|day|week)s?|[smhdw])$/;

	public execute(prefix: string, command: string, message: Message<true>, args: string[]): void {

		const invalidMessage = `***Invalid, must be:*** ${prefix}${command} <number> <seconds|minutes|hours|days|weeks> <message>`;
		if (args.length < 3) {
			message.channel.send(invalidMessage);
			return;
		}

		const timeNumber = args[0].match(this.numberRegex);
		const timeWord = args[1].match(this.wordRegex);

		if (timeNumber && timeWord) {

			const totalTime = Number(timeNumber[0]) * milliseconds[timeWord[0][0]];

			if (totalTime > 2147483647) {
				message.channel.send('I can only support up to 3.5 weeks in advance');
				return;
			}

			const toSend = args.slice(2).join(' ');

			message.reply(`**Reminder set!**`);

			setTimeout(() => {
				message.reply(`**It's time to:** ${toSend}`).catch(console.error);
			}, totalTime);

		} else {
			message.channel.send(invalidMessage);
		}
	}
}
