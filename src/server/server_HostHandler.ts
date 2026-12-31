import { Server } from './server_Server';

/**
 * Handles all host/url related actions within a database
 * @extends Server
 */
export class HostHandler extends Server {

	/**
	 * Adds a host/url to the database
	 * @returns 0 on fail, 1 on success
	 */
	public addHost(url: string): 0 | 1 {
		return this.run('INSERT INTO hosts (url) VALUES (?)', url);
	}

	/**
	 * Deletes a host/url from database
	 * @returns 0 on fail, 1 on success
	 */
	public deleteHost(url: string): 0 | 1 {
		return this.run('DELETE FROM hosts WHERE url = ?', url);
	}

	/**
	 * Replaces old host/url with new host/url
	 * @returns 0 on fail, 1 on success
	 */
	public replaceHost(oldUrl: string, newUrl: string): 0 | 1 {
		return this.run('UPDATE hosts SET url = ? WHERE url = ?', newUrl, oldUrl);
	}

	/**
	 * Gets all the hosts/urls and strips the SQL object
	 * @returns string array of hosts/urls
	 */
	public getHosts(): string[] {
		return this.all<{ url: string }>('SELECT url FROM hosts').map(row => row.url);
	}
}
