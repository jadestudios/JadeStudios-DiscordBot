import { Player } from "@jadestudios/jukebox";
import { Message } from "discord.js";

export default interface IWord {
	readonly name: string;
	execute(message: Message<true>,  misc: [Player]): void | Promise<void>;
}