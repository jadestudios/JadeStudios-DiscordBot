import { Message } from "discord.js";

export default interface IWord {
	readonly name: string;
	execute(message: Message<true>,  misc?: any | any[]): void;
}