import { Server } from './server_Server';
import { UserHandler_User } from '../interfaces/sqlite_interfaces';

/**
 * Handles all user related actions within a database
 * @extends Server 
 */
export class UserHandler extends Server {

	/**
	 * Adds a user to the database
	 * 
	 * Uses the same monikers as a Discord User object
	 * @returns 0 on fail, 1 on success
	 */
	public addUser(userID: string, name: string, discriminator: string, displayName: string): 0 | 1 {
		return this.run('INSERT INTO users (userID, name, discriminator, displayName) VALUES (?,?,?,?)', userID, name, discriminator, displayName);
	}

	/**
	 * Deletes a user and their roles
	 * @param removeAttributes true to remove/ false to keep
	 * @returns 0 on fail, 1 on success (even if the user does not exist)
	 */
	public deleteUser(userID: string, removeAttributes: boolean): 0 | 1 {
		return this.withDB<0 | 1>(db => {
			db.transaction(() => {
				db.prepare('DELETE FROM users WHERE userID = ?').run(userID);
				db.prepare('DELETE FROM roles WHERE userID = ?').run(userID);
				if (removeAttributes) {
					db.prepare('DELETE FROM attributes WHERE userID = ?').run(userID);
				}
			})();
			return 1;
		}, 0);
	}

	/**
	 * Gets a user with a given userID
	 * @returns SQL User object 
	 * 
	 * Access via __.(userID| name | discriminator | displayName)
	 */
	public getUser(userID: string): UserHandler_User | undefined {
		return this.get('SELECT * FROM users WHERE userID = ?', userID);
	}

	/**
	 * Gets a user with a name/ displayname
	 * @returns SQL User object - Returns the 1st user with name/ displayname
	 * 
	 * Access via __.(userID| name | discriminator | displayName)
	 */
	public getUserWithName(name: string): UserHandler_User | undefined {
		return this.get('SELECT * FROM users WHERE name = ? OR displayName = ?', name, name);
	}

	/**
	 * Gets all users
	 * @returns SQL User object - array
	 * 
	 * Access via __[n].(userID| name | discriminator | displayName)
	 */
	public getUsers(): UserHandler_User[] {
		return this.all('SELECT * FROM users');
	}

	/**
	 * Checks if the database has a user with a given UserID
	 * @returns 0 on fail, 1 on success
	 */
	public hasUser(userID: string): 0 | 1 {
		return this.getUser(userID) ? 1 : 0;
	}

	/**
	 * Gets the name of user with the userID
	 */
	public getName(userID: string): string | undefined {
		return this.getUser(userID)?.name;
	}

	/**
	 * Sets the name of user with the userID
	 * @returns 0 on fail, 1 on success
	 */
	public setName(userID: string, name: string): 0 | 1 {
		return this.run('UPDATE users SET name = ? WHERE userID = ?', name, userID);
	}

	/**
	 * Gets the discriminator of user with the userID
	 */
	public getDiscriminator(userID: string): string | undefined {
		return this.getUser(userID)?.discriminator;
	}

	/**
	 * Sets the discriminator of user with the userID
	 * @returns 0 on fail, 1 on success
	 */
	public setDiscriminator(userID: string, discriminator: string): 0 | 1 {
		return this.run('UPDATE users SET discriminator = ? WHERE userID = ?', discriminator, userID);
	}

	/**
	 * Gets the display name of user with the userID
	 */
	public getDisplayName(userID: string): string | undefined {
		return this.getUser(userID)?.displayName;
	}

	/**
	 * Sets the display name of user with the userID
	 * @returns 0 on fail, 1 on success
	 */
	public setDisplayName(userID: string, displayName: string): 0 | 1 {
		return this.run('UPDATE users SET displayName = ? WHERE userID = ?', displayName, userID);
	}
}
