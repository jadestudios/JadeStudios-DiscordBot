import Database from 'better-sqlite3';
import { UserHandler } from './server_UserHandler';
import { RoleHandler_Member, RoleHandler_Role } from '../interfaces/sqlite_interfaces';

/**
 * Handles all role related actions within a database
 * @extends UserHandler
 */
export class RoleHandler extends UserHandler {

	/**
	 * Adds a role for a user specified by userID to the database
	 * @returns 0 on fail, 1 on success
	 */
	public addRole(userID: string, role: string): 0 | 1 {
		if (!this.hasUser(userID) || this.hasRole(userID, role)) {
			return 0;
		}
		return this.run('INSERT INTO roles (userID, role) VALUES (?,?)', userID, role);
	}

	/**
	 * Gets all roles associated with userID
	 * @returns string array of roles
	 */
	public getRoles(userID: string): string[] {
		return this.all<RoleHandler_Role>('SELECT role FROM roles WHERE userID = ?', userID).map(row => row.role);
	}

	/**
	 * Deletes a role associated with userID
	 * @returns 0 on fail, 1 on success (even if the role does not exist)
	 */
	public deleteRole(userID: string, role: string): 0 | 1 {
		return this.run('DELETE FROM roles WHERE userID = ? AND role = ?', userID, role);
	}

	/**
	 * Checks if a user has a role
	 * @returns 0 on fail, 1 on success
	 */
	public hasRole(userID: string, role: string): 0 | 1 {
		return this.get('SELECT 1 FROM roles WHERE userID = ? AND role = ?', userID, role) ? 1 : 0;
	}

	/**
	 * Adds or replaces one member and their roles. Attributes are kept
	 * @returns 0 on fail, 1 on success
	 */
	public saveMember(member: RoleHandler_Member): 0 | 1 {
		return this.withDB<0 | 1>(db => {
			db.transaction(() => {
				db.prepare('DELETE FROM users WHERE userID = ?').run(member.userID);
				db.prepare('DELETE FROM roles WHERE userID = ?').run(member.userID);
				this.insertMembers(db, [member]);
			})();
			return 1;
		}, 0);
	}

	/**
	 * Replaces all users and roles with the given members
	 * 
	 * Users who are not in the list also lose their attributes
	 * @returns 0 on fail (nothing is changed), 1 on success
	 */
	public replaceMembers(members: RoleHandler_Member[]): 0 | 1 {
		const current = new Set(members.map(member => member.userID));

		return this.withDB<0 | 1>(db => {
			db.transaction(() => {
				const deleteAttributes = db.prepare('DELETE FROM attributes WHERE userID = ?');
				(db.prepare('SELECT userID FROM users').all() as { userID: string }[])
					.filter(user => !current.has(user.userID))
					.forEach(user => deleteAttributes.run(user.userID));

				db.exec('DELETE FROM users; DELETE FROM roles;');
				this.insertMembers(db, members);
			})();
			return 1;
		}, 0);
	}

	private insertMembers(db: Database.Database, members: RoleHandler_Member[]) {
		const insertUser = db.prepare('INSERT INTO users (userID, name, discriminator, displayName) VALUES (?,?,?,?)');
		const insertRole = db.prepare('INSERT INTO roles (userID, role) VALUES (?,?)');

		for (const { userID, name, discriminator, displayName, roles } of members) {
			insertUser.run(userID, name, discriminator, displayName);
			roles.forEach(role => insertRole.run(userID, role));
		}
	}
}
