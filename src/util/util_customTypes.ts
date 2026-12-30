import { GuildTextBasedChannel } from "discord.js";
import { PlayerPanel } from "./util_PlayerPanel";

export interface QueueData {
	channel: GuildTextBasedChannel
	panel?: PlayerPanel
}
