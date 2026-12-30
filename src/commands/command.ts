import { Player } from "@jadestudios/discord-music-player";
import { Message } from "discord.js";

export default interface ICommand {

	readonly name: string;
	readonly description: string;
	execute(prefix: string, command: string, message: Message<true>, args: string[], misc: [Player] ): void | Promise<void>;
}