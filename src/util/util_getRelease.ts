import axios from "axios";

const RELEASES = 'https://api.github.com/repos/jadestudios/JadeStudios-DiscordBot/releases/tags';

export interface Release {
	readonly url: string;
	readonly date: Date;
}

const found = new Map<string, Release>();

/**
 * Looks up the GitHub release of a version, or returns null if it has not been released.
 * Releases are remembered, since GitHub limits how often it can be asked
 */
export default async function getRelease(version: string): Promise<Release | null> {
	const known = found.get(version);
	if (known) return known;

	const { status, data } = await axios.get<{ html_url: string, published_at: string }>(`${RELEASES}/${encodeURIComponent(version)}`, {
		timeout: 5_000,
		validateStatus: status => status === 200 || status === 404
	});
	if (status === 404) return null;

	const release = { url: data.html_url, date: new Date(data.published_at) };
	found.set(version, release);
	return release;
}
