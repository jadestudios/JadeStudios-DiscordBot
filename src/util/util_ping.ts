import axios from 'axios';
import { promise } from 'ping';

export type PingResponse = Awaited<ReturnType<typeof promise.probe>>;

export default class RestPing {

	constructor(private readonly apiIP: string) { }

	public async getPingResponse(url: string): Promise<PingResponse> {
		const response = await axios.get<PingResponse>(`/ping/${encodeURIComponent(url)}`, { baseURL: this.apiIP, timeout: 10_000 });
		return response.data;
	}
}
