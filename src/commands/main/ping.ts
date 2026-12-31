import ICommand from '../command';
import { CommandContext } from "../context";

export default class Ping implements ICommand {
	public readonly name: string = "ping";
	public readonly description: string = "the ping to your pong";

	public async execute(prefix: string, command: string, context: CommandContext): Promise<void> {
		await context.send('Pong');
	}
}