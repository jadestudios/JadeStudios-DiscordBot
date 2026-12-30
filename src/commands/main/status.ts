import { APIEmbedField, Colors, EmbedBuilder, SlashCommandBuilder } from "discord.js";
import { HostHandler } from "../../server/server_HostHandler";
import ICommand from "../command";
import { CommandContext } from "../context";
import { promise } from "ping";
import { exec } from "child_process"
import RestPing from "../../util/util_ping";
import { logError } from "../../util/util_logger";
import isValidHost from "../../util/util_isValidHost";
import { pingAPIaddress } from "../../configs/config.json"

const MAX_HOSTS = 24; //An embed has up to 25 fields and one is used for the Discord API

export default class Status implements ICommand {
	public readonly name: string = 'status';
	public readonly description: string = 'Pings a host';
	private isInDocker = false;

	constructor() {
		inDocker().then((v) => this.isInDocker = v);
	}

	public addOptions(builder: SlashCommandBuilder): void {
		builder.addSubcommand(sub => sub.setName('check').setDescription('Pings all hosts'));
		builder.addSubcommand(sub => sub.setName('hosts').setDescription('Lists all hosts'));
		builder.addSubcommand(sub => sub.setName('change').setDescription('Replaces a host')
			.addStringOption(option => option.setName('original').setDescription('Current host').setRequired(true))
			.addStringOption(option => option.setName('new').setDescription('New host').setRequired(true)));
		builder.addSubcommand(sub => sub.setName('add').setDescription('Adds a host')
			.addStringOption(option => option.setName('host').setDescription('Hostname or IP address').setRequired(true)));
		builder.addSubcommand(sub => sub.setName('remove').setDescription('Removes a host')
			.addStringOption(option => option.setName('host').setDescription('Hostname or IP address').setRequired(true)));
	}

	public async execute(prefix: string, command: string, context: CommandContext, args: string[]): Promise<void> {

		const invalidMessage = `***Invalid, must be:*** ${prefix}${command} hosts
								${prefix}${command} change <Original Host> <New Host>
								${prefix}${command} add <Host>
								${prefix}${command} remove <Host>`;


		const hostHandler = new HostHandler(`${context.guild.id}.db`);

		if (args.length === 0 || args[0].toLowerCase() === 'check') {
			const restAPI = this.isInDocker ? new RestPing(pingAPIaddress) : null;
			const results = await Promise.all(hostHandler.getHosts().slice(0, MAX_HOSTS).map(host => this.checkHost(host, restAPI)));
			const isDead = results.some(result => result.isDead);

			const currentEmbed = new EmbedBuilder()
				.setColor(isDead ? Colors.Red : Colors.Green)
				.setTitle('STATUS')
				.setDescription(isDead ? 'Partially Online' : 'Fully Online')
				.addFields({ name: 'Discord API', value: 'Connected', inline: false }, ...results.map(result => result.field))
				.setTimestamp();

			await context.send({ embeds: [currentEmbed] });

		} else {
			switch (args[0].toLowerCase()) {
				case 'hosts': {

					let toPrint = 'Currently pinging to the following:\n';
					hostHandler.getHosts().forEach(host => {
						toPrint += `${host}\n`;
					});
					await context.send(toPrint);

					break;
				}

				case 'change': {
					if (args.length < 3) {
						await context.send('Please indicate new/ old hosts');
						return
					}

					if (!isValidHost(args[2])) {
						await context.send('Hosts must be a plain hostname or IP address');
						return;
					}

					if (hostHandler.replaceHost(args[1], args[2])) {
						await context.send(`Changed host ${args[1]} to ${args[2]}`);
					} else {
						await context.send(`Failed to change host`);
					}

					break;
				}

				case 'add': {
					if (!isValidHost(args[1])) {
						await context.send('Hosts must be a plain hostname or IP address');
						return;
					}

					if (hostHandler.getHosts().length >= MAX_HOSTS) {
						await context.send(`Only ${MAX_HOSTS} hosts are supported`);
						return;
					}

					if (hostHandler.addHost(args[1])) {
						await context.send(`Added host: ${args[1]}`);
					} else {
						await context.send(`Failed to add host`);
					}

					break;
				}

				case 'remove': {
					if (hostHandler.deleteHost(args[1])) {
						await context.send(`Deleted host: ${args[1]}`);
					} else {
						await context.send(`Failed to delete host`);
					}

					break;
				}

				default:
					await context.send(invalidMessage);
					break;
			}
		}

	}

	/**
	 * Pings one host
	 */
	private async checkHost(host: string, restAPI: RestPing | null): Promise<{ field: APIEmbedField, isDead: boolean }> {
		const field = (value: string) => ({ name: `Connection to: ${host}`, value, inline: false });
		if (!isValidHost(host)) return { field: field(' Invalid host '), isDead: false }; //Saved before hosts were checked
		try {
			const res = restAPI ? await restAPI.getPingResponse(host) : await promise.probe(host);
			return res.alive
				? { field: field(` Success -> ${res.avg} ms`), isDead: false }
				: { field: field(' Failed '), isDead: true };
		} catch (error) {
			logError('ping', error, [host]);
			return { field: field(' Error '), isDead: false };
		}
	}
}

function inDocker(): Promise<boolean> {
	return new Promise((resolve) => {
		exec(`grep -E -o 'docker|lsc' /proc/1/mounts | head -n 1`, (error, stdout) => { //Finds first match in linux
			const found = !error && /docker|lsc/.test(stdout);
			if (found) console.log('In Docker - Using RestPing');
			resolve(found);
		});
	});
}
