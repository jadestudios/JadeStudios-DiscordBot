import path from 'path';
import fs from 'fs';
import Database from 'better-sqlite3';
import { logError } from '../util/util_logger';

/**
 * Basic class for server handlers
 * 
 * Handles path creation, file deletion/ checks and database access
 */
export default class ServerFrame {

	private readonly filePath: string;

	/**
	 * 
	 * @constructor Creates a valid file path to be used later
	 * @param fileName name of file with extension
	 */
	constructor(fileName: string) {
		this.filePath = path.resolve('prod', 'configs', fileName);
	}

	/**
	 * Gets file path
	 * @returns filePath
	 */
	public getFilePath(): string {
		return this.filePath
	}

	/**
	 * Removes the database
	 */
	public removeDB() {
		fs.rmSync(this.filePath, { force: true });
	}

	/**
	 * Checks if database exists
	 */
	protected foundDB(): boolean {
		return fs.existsSync(this.filePath);
	}

	/**
	 * Opens the database, runs an action and always closes the database again
	 * @param action what to do with the open database
	 * @param fallback returned if the action throws. The error is logged
	 * @param create true to create a missing database, which is otherwise an error
	 */
	protected withDB<T>(action: (db: Database.Database) => T, fallback: T, create = false): T {
		let db: Database.Database | undefined;
		try {
			db = new Database(this.filePath, { fileMustExist: !create });
			return action(db);
		} catch (error) {
			//Duplicates are expected and callers handle them
			if (!String((error as { code?: unknown }).code).startsWith('SQLITE_CONSTRAINT')) logError('database', error);
			return fallback;
		} finally {
			db?.close();
		}
	}

	/**
	 * Runs a single statement that changes data
	 * @returns 0 on fail, 1 on success (even if no rows changed)
	 */
	protected run(sql: string, ...params: unknown[]): 0 | 1 {
		return this.withDB<0 | 1>(db => {
			db.prepare(sql).run(...params);
			return 1;
		}, 0);
	}

	/**
	 * Gets the first row of a query
	 * @returns SQL object or undefined if nothing matches
	 */
	protected get<T>(sql: string, ...params: unknown[]): T | undefined {
		return this.withDB(db => db.prepare(sql).get(...params) as T | undefined, undefined);
	}

	/**
	 * Gets all rows of a query
	 * @returns Array of SQL objects
	 */
	protected all<T>(sql: string, ...params: unknown[]): T[] {
		return this.withDB(db => db.prepare(sql).all(...params) as T[], []);
	}
}
