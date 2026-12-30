import { TextChannel } from "discord.js";
import { PinHandler } from "../../server/server_PinHandler";
import archivePins from "../../util/util_archivePins";
import createErrorReport from "../../util/util_createErrorReport";
import { withErrorReport } from "../../util/util_logger";
import IEvent from "../event";

export default class ChannelPinsUpdate implements IEvent {
	public readonly name: string = 'channelPinsUpdate';
	public readonly once: boolean = false;
	public async execute(...args: any[]): Promise<void> {
		const channel = <TextChannel>args[0];
		if (!channel.guild) return; //DMs have pins too

		const pinHandler = new PinHandler(`${channel.guild.id}.db`);
		if (!pinHandler.hasChannel(channel.id)) return;

		const archive = <TextChannel | null>channel.guild.channels.resolve(pinHandler.getArchiveChannel());
		if (!archive) return;

		await withErrorReport(
			{ name: 'archiving pins', guildID: channel.guild.id, privateText: [channel.name, channel.guild.name] },
			() => archivePins(channel, archive),
			errors => channel.send({ embeds: [createErrorReport('archiving pins', errors)] })
		);
	}
}
