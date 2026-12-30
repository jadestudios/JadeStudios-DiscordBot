import { Collection } from "discord.js";
import ICommand from "../commands/command";
import { ClocksCommand } from "./commands/clocks";
import { HuhCommand } from "./commands/huh";
import { RandomCaseCommand } from "./commands/randomcase";
import { HiltonCommand } from "./commands/hilton";

export default function getWordCommands(): Collection<string, ICommand> {
	const cmd: ICommand[] = [
		new HuhCommand,
		new ClocksCommand,
		new RandomCaseCommand,
		new HiltonCommand
	]

	return new Collection(cmd.map(element => [element.name, element]));
}
