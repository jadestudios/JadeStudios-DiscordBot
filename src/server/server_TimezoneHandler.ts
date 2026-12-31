import ServerFrame from './server_ServerFrame';
import { TimezoneHandler_Place } from '../interfaces/sqlite_interfaces';

/**
 * Handles time related items in its own database
 * @extends ServerFrame
 */
export class TimezoneHandler extends ServerFrame {

	/**
	 * @constructor Creates a valid file path to be used later
	 */
	constructor() {
		super('timezones_compact.db'); //Will always use this name
	}

	/**
	 * Gets a random place for a given time offset
	 * @param offset Time offset in minutes from -660 to 840
	 * @returns SQL object
	 * 
	 * Access via _.(placeMessage | url)
	 */
	public getRandomPlace(offset: number): TimezoneHandler_Place | undefined {
		if (!this.foundDB()) return;
		return this.get<TimezoneHandler_Place>('SELECT placeMessage, url FROM timezones WHERE offset = ? ORDER BY random() LIMIT 1', offset);
	}
}
