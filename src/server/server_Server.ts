import ServerFrame from './server_ServerFrame';

/**
 * Handles basic server database actions
 * @extends ServerFrame
 */
export class Server extends ServerFrame {

	/**
	 * Creates a new pre-defined database at the file path if it doesn't exist
	 */
	public instantiateDB() {
		if (this.foundDB()) return;

		this.withDB(db => {
			db.exec(`
				CREATE TABLE IF NOT EXISTS users (userID TEXT UNIQUE, name TEXT, discriminator TEXT, displayName TEXT);
				CREATE TABLE IF NOT EXISTS attributes (userID TEXT, name TEXT, value INT);
				CREATE TABLE IF NOT EXISTS roles (userID TEXT, role TEXT);
				CREATE TABLE IF NOT EXISTS toBePinned (channelID TEXT UNIQUE);
				CREATE TABLE IF NOT EXISTS archive (channelID TEXT UNIQUE);
				CREATE TABLE IF NOT EXISTS hosts (url TEXT UNIQUE);
				INSERT INTO hosts VALUES ('google.com'), ('yahoo.com');
			`);
		}, undefined, true);
	}
}
