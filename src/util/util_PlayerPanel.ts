import { setTimeout as sleep } from "timers/promises";
import { Queue, RepeatMode, Song } from "@jadestudios/jukebox";
import { ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder, escapeMarkdown, GuildTextBasedChannel, Message, RESTJSONErrorCodes } from "discord.js";
import createMusicEmbed from "./util_createMusicEmbed";
import { logError } from "./util_logger";

export const PANEL_PREFIX = 'music:'; //Start of the ids of all buttons
export type PanelButton = 'pause' | 'skip' | 'stop' | 'shuffle' | 'loop' | 'previous' | 'next';

const SONGS_PER_PAGE = 5;
const BAR_SIZE = 18;
const REFRESH_INTERVAL = 15_000;
const MAX_AGE = 50 * 60_000; //Discord limits edits of messages that are older than an hour

const LOOP_TEXT: Record<RepeatMode, string> = {
	[RepeatMode.DISABLED]: 'Loop: off',
	[RepeatMode.SONG]: 'Loop: song',
	[RepeatMode.QUEUE]: 'Loop: queue',
};

const isUnknownMessage = (error: unknown) => (error as { code?: unknown }).code === RESTJSONErrorCodes.UnknownMessage;
const shorten = (text: string, length: number) => text.length > length ? `${text.slice(0, length - 1)}…` : text;

/**
 * The one message that shows what a queue is doing, with buttons to control it
 */
export class PlayerPanel {
	private message?: Message;
	private lastAction?: string;
	private page = 0;
	private moveDown = false;
	private closed = false;
	private pending?: Promise<void>;
	private work: Promise<void> = Promise.resolve();
	private refresher?: NodeJS.Timeout;
	private watched?: Queue['connection'];

	/**
	 * @param delay how long to collect changes before showing them, in ms
	 */
	constructor(private readonly queue: Queue, private readonly channel: GuildTextBasedChannel, private readonly delay = 300) { }

	/**
	 * Shows when songs start, which the player only announces for the first one. Needs a joined queue
	 */
	public watch(): void {
		const { connection } = this.queue;
		if (!connection || connection === this.watched) return;
		this.watched = connection;
		connection.on('start', () => { void this.update(); });
	}

	public isShownIn(messageID: string): boolean {
		return this.message?.id === messageID;
	}

	/**
	 * Shows the current state soon. Never rejects
	 * @param lastAction what just happened. Keeps the previous text if left out
	 * @param moveDown true to post the message again if there are newer ones below it
	 */
	public update(lastAction?: string, moveDown = false): Promise<void> {
		if (lastAction) this.lastAction = lastAction;
		this.moveDown ||= moveDown;

		//One action often causes several updates, which are shown together
		this.pending ??= sleep(this.delay).then(() => {
			this.pending = undefined;
			return this.enqueue(() => this.show());
		});
		return this.pending;
	}

	public turnPage(by: number): Promise<void> {
		this.page += by;
		return this.update();
	}

	/**
	 * Removes the buttons when the queue is gone
	 */
	public close(): Promise<void> {
		if (this.closed) return this.work;
		this.closed = true;
		clearInterval(this.refresher);
		return this.enqueue(async () => {
			await this.message?.edit({ embeds: [createMusicEmbed('The player has left the voice channel')], components: [] });
		});
	}

	/**
	 * Changes the message one after another, so that there is never more than one
	 */
	private enqueue(action: () => Promise<void>): Promise<void> {
		this.work = this.work.then(action).catch(error => {
			if (!isUnknownMessage(error)) logError('player message', error);
		});
		return this.work;
	}

	private async show(isRefresh = false): Promise<void> {
		if (this.closed || this.channel.guild.members.me?.isCommunicationDisabled()) return;

		const old = this.message;
		const isBuried = old && BigInt(this.channel.lastMessageId ?? 0) > BigInt(old.id);
		const isOld = old && Date.now() - old.createdTimestamp > MAX_AGE;

		if (old && !isOld && !(this.moveDown && isBuried)) {
			try {
				await old.edit(this.build());
				this.moveDown = false;
				return;
			} catch (error) {
				if (!isUnknownMessage(error)) throw error;
				this.message = undefined; //Someone deleted it, so it only comes back when something happens
				if (isRefresh) return;
			}
		}

		this.message = await this.channel.send(this.build());
		this.moveDown = false;
		this.refresher ??= setInterval(() => this.refresh(), REFRESH_INTERVAL).unref();
		if (old) await old.delete();
	}

	/**
	 * Moves the progress bar
	 */
	private refresh(): void {
		if (!this.message || !this.queue.isPlaying || this.queue.paused || this.queue.nowPlaying?.isLive) return;
		void this.enqueue(() => this.show(true));
	}

	private build(): { embeds: EmbedBuilder[], components: ActionRowBuilder<ButtonBuilder>[] } {
		const song = this.queue.songs.length > 0 ? this.queue.nowPlaying : undefined;
		if (!song) {
			const text = [this.lastAction, 'Nothing is playing. Add a song to continue.'].filter(Boolean).join('\n\n');
			return { embeds: [createMusicEmbed(text)], components: [] };
		}

		const waiting = this.queue.songs.slice(1);
		const pages = Math.max(1, Math.ceil(waiting.length / SONGS_PER_PAGE));
		this.page = Math.min(Math.max(this.page, 0), pages - 1);

		return {
			embeds: [this.buildEmbed(song, waiting, pages)],
			components: [this.buildControls(waiting.length), ...(pages > 1 ? [this.buildPages(pages)] : [])],
		};
	}

	private buildEmbed(song: Song, waiting: Song[], pages: number): EmbedBuilder {
		const first = this.page * SONGS_PER_PAGE;
		const list = waiting.slice(first, first + SONGS_PER_PAGE)
			.map((next, i) => `**${first + i + 1}.** ${escapeMarkdown(shorten(next.name, 80))} \`${next.isLive ? 'Live' : next.duration}\``);

		const embed = createMusicEmbed(this.describeProgress(song))
			.setTitle(shorten(song.name || 'Unknown', 256))
			.setURL(song.url || null)
			.setThumbnail(song.thumbnail || null)
			.addFields(
				{ name: 'Channel', value: escapeMarkdown(shorten(song.author || 'Unknown', 200)), inline: true },
				{ name: 'Requested by', value: song.requestedBy ? `<@${song.requestedBy.id}>` : 'Unknown', inline: true },
				{ name: `Up next (${waiting.length})`, value: list.join('\n') || 'Nothing' },
			)
			.setFooter({ text: LOOP_TEXT[this.queue.repeatMode] + (pages > 1 ? ` • Page ${this.page + 1}/${pages}` : '') });
		if (this.lastAction) embed.addFields({ name: 'Last action', value: shorten(this.lastAction, 1024) });
		return embed;
	}

	private describeProgress(song: Song): string {
		if (!this.queue.isPlaying) return '⏳ Loading';
		const state = this.queue.paused ? '⏸️' : '▶️';
		if (song.isLive) return `${state} 🔴 Live`;
		const { bar, times } = this.queue.createProgressBar({ size: BAR_SIZE, block: '▬', arrow: '🔘' });
		return `${state} ${bar.replaceAll(' ', '─')} \`${times}\``;
	}

	private buildControls(waiting: number): ActionRowBuilder<ButtonBuilder> {
		const { isPlaying, repeatMode } = this.queue;
		const isPaused = isPlaying && this.queue.paused;
		return new ActionRowBuilder<ButtonBuilder>().addComponents(
			button('pause', isPaused ? '▶️' : '⏸️', isPaused ? 'Resume' : 'Pause', isPaused ? ButtonStyle.Success : ButtonStyle.Primary).setDisabled(!isPlaying),
			button('skip', '⏭️', 'Skip'),
			button('stop', '⏹️', 'Stop', ButtonStyle.Danger),
			button('shuffle', '🔀', 'Shuffle').setDisabled(waiting < 2),
			button('loop', repeatMode === RepeatMode.SONG ? '🔂' : '🔁', LOOP_TEXT[repeatMode], repeatMode === RepeatMode.DISABLED ? ButtonStyle.Secondary : ButtonStyle.Success),
		);
	}

	private buildPages(pages: number): ActionRowBuilder<ButtonBuilder> {
		return new ActionRowBuilder<ButtonBuilder>().addComponents(
			button('previous', '◀️', 'Previous').setDisabled(this.page === 0),
			button('next', '▶️', 'Next').setDisabled(this.page === pages - 1),
		);
	}
}

function button(id: PanelButton, emoji: string, label: string, style = ButtonStyle.Secondary): ButtonBuilder {
	return new ButtonBuilder().setCustomId(PANEL_PREFIX + id).setEmoji(emoji).setLabel(label).setStyle(style);
}
