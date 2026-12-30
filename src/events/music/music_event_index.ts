import { Collection } from "discord.js";
import IEvent from "../event";
import PlayerError from "./error";
import SongAdd from "./songAdd";
import SongChanged from "./songChanged";
import SongFirst from "./songFirst";



export default function getMusicEvents(): Collection<string, IEvent> {
	const eve: IEvent[] = [
		new SongFirst,
		new SongChanged,
		new SongAdd,
		new PlayerError
	]

	return new Collection(eve.map(element => [element.name, element]));
}
