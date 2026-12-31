import { Collection } from "discord.js";
import IEvent from "../event";
import PlayerError from "./error";
import PlaylistAdd from "./playlistAdd";
import QueueDestroyed from "./queueDestroyed";
import QueueEnd from "./queueEnd";
import SongAdd from "./songAdd";
import SongChanged from "./songChanged";
import SongFirst from "./songFirst";



export default function getMusicEvents(): Collection<string, IEvent> {
	const eve: IEvent[] = [
		new SongFirst,
		new SongChanged,
		new SongAdd,
		new PlaylistAdd,
		new QueueEnd,
		new QueueDestroyed,
		new PlayerError
	]

	return new Collection(eve.map(element => [element.name, element]));
}
