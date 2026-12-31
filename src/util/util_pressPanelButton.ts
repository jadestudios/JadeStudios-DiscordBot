import { Player, Queue, RepeatMode } from "@jadestudios/jukebox";
import { ButtonInteraction, escapeMarkdown, MessageFlags } from "discord.js";
import createErrorReport from "./util_createErrorReport";
import { QueueData } from "./util_customTypes";
import { withErrorReport } from "./util_logger";
import { PANEL_PREFIX, PanelButton, PlayerPanel } from "./util_PlayerPanel";

const NEXT_LOOP: Record<RepeatMode, [RepeatMode, string]> = {
	[RepeatMode.DISABLED]: [RepeatMode.SONG, 'Looping the song'],
	[RepeatMode.SONG]: [RepeatMode.QUEUE, 'Looping the queue'],
	[RepeatMode.QUEUE]: [RepeatMode.DISABLED, 'Looping turned off'],
};

/**
 * Handles a button of the player message
 */
export default async function pressPanelButton(interaction: ButtonInteraction<'cached'>, player: Player): Promise<void> {
	const queue = player.getQueue(interaction.guildId);
	const panel = (queue?.data as QueueData | undefined)?.panel;

	if (!queue || !panel?.isShownIn(interaction.message.id)) { //For example from before a restart
		await interaction.update({ components: [] });
		return;
	}

	const pressed = interaction.customId.slice(PANEL_PREFIX.length) as PanelButton;
	const refusal = refuse(pressed, interaction, queue);
	if (refusal) {
		await interaction.reply({ content: refusal, flags: MessageFlags.Ephemeral });
		return;
	}

	await interaction.deferUpdate();
	const { user, member, guild } = interaction;
	await withErrorReport(
		{ name: `button ${pressed}`, guildID: guild.id, privateText: [user.username, user.globalName, member.displayName, guild.name] },
		() => act(pressed, queue, panel, `<@${user.id}>`),
		errors => interaction.followUp({ embeds: [createErrorReport(`button ${pressed}`, errors)], flags: MessageFlags.Ephemeral })
	);
}

/**
 * @returns why the button cannot be used, or undefined if it can
 */
function refuse(pressed: PanelButton, { member, guild }: ButtonInteraction<'cached'>, queue: Queue): string | undefined {
	if (pressed === 'previous' || pressed === 'next') return undefined; //Reading the queue is fine for everyone

	const channelID = member.voice.channelId;
	if (!channelID) return 'Please join a voice channel and try again';
	if (channelID !== guild.members.me?.voice.channelId) return "We're not in the same voice channel";
	if (queue.songs.length === 0) return 'There is no music playing';
	if (pressed === 'pause' && !queue.isPlaying) return 'The song is still loading';
	return undefined;
}

async function act(pressed: PanelButton, queue: Queue, panel: PlayerPanel, user: string): Promise<void> {
	switch (pressed) {
		case 'pause': {
			const isPaused = queue.setPaused(!queue.paused);
			return panel.update(`${isPaused ? 'Paused' : 'Resumed'} by ${user}`);
		}
		case 'skip': {
			const skipped = queue.skip();
			return panel.update(`Skipped ${escapeMarkdown(skipped?.name ?? 'the song')} by ${user}`);
		}
		case 'stop':
			queue.stop();
			return panel.update(`Stopped by ${user}`);
		case 'shuffle':
			queue.shuffle();
			return panel.update(`Shuffled by ${user}`);
		case 'loop': {
			const [mode, text] = NEXT_LOOP[queue.repeatMode];
			queue.setRepeatMode(mode);
			return panel.update(`${text}, by ${user}`);
		}
		case 'previous': return panel.turnPage(-1);
		case 'next': return panel.turnPage(1);
	}
}
