import { Player } from "@jadestudios/jukebox";
import checkMusicConstraints from "../../util/util_checkMusicConstraints";
import { QueueData } from "../../util/util_customTypes";
import ICommand from "../command";
import { CommandContext } from "../context";

export default class PlayerCommand implements ICommand {
	public readonly name: string = 'player';
	public readonly description: string = 'Moves the player with its buttons to the end of the chat';
	public async execute(prefix: string, command: string, context: CommandContext, args: string[], misc: [Player]): Promise<void> {
		const queue = await checkMusicConstraints(context, misc[0]);
		await (queue?.data as QueueData | undefined)?.panel?.update(undefined, true);
	}
}
