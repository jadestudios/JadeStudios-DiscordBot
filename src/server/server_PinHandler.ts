import { Server } from './server_Server';
import { PinHandler_Pin } from '../interfaces/sqlite_interfaces';

/**
 * Handles all pin related actions within a database
 * @extends Server
 */
export class PinHandler extends Server {

	/**
	 * Adds a channel to the database to be archived
	 * @returns 0 on fail, 1 on success
	 */
	public addChannel(channelID: string): 0 | 1 {
		return this.run('INSERT INTO toBePinned (channelID) VALUES (?)', channelID);
	}

	/**
	 * Sets which channel should everything archive to
	 * @returns 0 on fail, 1 on success
	 */
	public setArchiveChannel(channelID: string): 0 | 1 {
		if (this.hasChannel(channelID)) {
			return 0; //archive and pin must be different
		}

		return this.hasArchiveChannel()
			? this.run('UPDATE archive SET channelID = ? WHERE ROWID = 1', channelID)
			: this.run('INSERT INTO archive (channelID) VALUES (?)', channelID);
	}

	/**
	 * Deletes a channel from being archived
	 * @returns 0 on fail, 1 on success
	 */
	public deleteChannel(channelID: string): 0 | 1 {
		return this.run('DELETE FROM toBePinned WHERE channelID = ?', channelID);
	}

	/**
	 * Checks if channel is being archived
	 * @returns 0 on fail, 1 on success
	 */
	public hasChannel(channelID: string): 0 | 1 {
		return this.get('SELECT 1 FROM toBePinned WHERE channelID = ?', channelID) ? 1 : 0;
	}

	/**
	 * Gets all channels that are being archived
	 * @returns string array of channelIDs
	 */
	public getChannels(): string[] {
		return this.all<PinHandler_Pin>('SELECT channelID FROM toBePinned').map(row => row.channelID);
	}

	/**
	 * Gets the archive channel
	 * @returns channelID, or an empty string if there is none
	 */
	public getArchiveChannel(): string {
		return this.get<PinHandler_Pin>('SELECT channelID FROM archive WHERE ROWID = 1')?.channelID ?? '';
	}

	/**
	 * Checks if archive channel exists
	 * @returns 0 on fail, 1 on success
	 */
	public hasArchiveChannel(): 0 | 1 {
		return this.get('SELECT 1 FROM archive WHERE ROWID = 1') ? 1 : 0;
	}
}
