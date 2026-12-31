import { Collection } from "discord.js";
import Attributes from "./attributes";
import Catjam from "./catjam";
import ICommand from "../command";
import Help from "./help";
import HighNoon from "./highnoon";
import Ping from "./ping";
import Pins from "./pins";
import RemindMe from "./remindme";
import Status from "./status";
import Toss from "./toss";
import Version from "./version";

export default function getMainCommands(): Collection<string, ICommand> {
	const cmd: ICommand[] = [
		new Ping,
		new Catjam,
		new HighNoon,
		new Toss,
		new RemindMe,
		new Status,
		new Pins,
		new Attributes,
		new Help,
		new Version
	]

	return new Collection(cmd.map(element => [element.name, element]));
}
