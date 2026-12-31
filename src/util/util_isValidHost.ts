import { isIP } from "net";

const hostname = /^(?=.{1,253}$)[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)*$/i;

/**
 * Checks if text is a plain hostname or IP address
 * 
 * Hosts come from users and are handed to the ping program, where text such as "-t" would be an option
 */
export default function isValidHost(host: string | undefined): host is string {
	return host !== undefined && (hostname.test(host) || isIP(host) !== 0);
}
