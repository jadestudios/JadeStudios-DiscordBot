import { UserHandler } from './server_UserHandler';
import { AttributeHandler_Attribute } from '../interfaces/sqlite_interfaces';

/**
 * Handles all attribute related actions within a database
 * @extends UserHandler
 */
export class AttributeHandler extends UserHandler {

	/**
	 * Adds an attribute for a user specified by userID to the database
	 * @returns 0 on fail, 1 on success
	 */
	public addAttribute(userID: string, name: string, value: number): 0 | 1 {
		if (!this.hasUser(userID) || this.hasAttribute(userID, name)) {
			return 0;
		}
		return this.run('INSERT INTO attributes (userID, name, value) VALUES (?,?,?)', userID, name, value);
	}

	/**
	 * Updates an attribute for a user specified by userID to the database
	 * @returns 0 on fail, 1 on success (even if the attribute does not exist)
	 */
	public updateAttribute(userID: string, name: string, value: number): 0 | 1 {
		return this.run('UPDATE attributes SET value = ? WHERE userID = ? AND name = ?', value, userID, name);
	}

	/**
	 * Gets all attributes associated with a user
	 * @returns Array of SQL object
	 * 
	 * Access by __[n].(userID | name | value)
	 */
	public getAttributes(userID: string): AttributeHandler_Attribute[] {
		return this.all('SELECT * FROM attributes WHERE userID = ?', userID);
	}

	/**
	 * Gets a certain attribute of user
	 * @returns SQL object
	 * 
	 * Access by _.(userID | name | value)
	 */
	public getAttribute(userID: string, name: string): AttributeHandler_Attribute | undefined {
		return this.get('SELECT * FROM attributes WHERE userID = ? AND name = ?', userID, name);
	}

	/**
	 * Get all data that matches an attribute in descending order
	 * @returns Array of SQL objects
	 * 
	 * Access by __[n].(userID | name | value)
	 */
	public getAllWithAttribute(name: string): AttributeHandler_Attribute[] {
		return this.all('SELECT * FROM attributes WHERE name = ? ORDER BY value DESC', name);
	}

	/**
	 * Deletes an attribute from user
	 * @returns 0 on fail, 1 on success (even if the attribute does not exist)
	 */
	public deleteAttribute(userID: string, name: string): 0 | 1 {
		return this.run('DELETE FROM attributes WHERE userID = ? AND name = ?', userID, name);
	}

	/**
	 * Checks if user has attribute
	 * @returns 0 on fail, 1 on success
	 */
	public hasAttribute(userID: string, name: string): 0 | 1 {
		return this.getAttribute(userID, name) ? 1 : 0;
	}
}
