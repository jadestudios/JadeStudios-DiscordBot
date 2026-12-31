import { BaseMessageOptions, ChatInputCommandInteraction, Guild, GuildMember, GuildTextBasedChannel, Message, User } from "discord.js";

export type Answer = string | Pick<BaseMessageOptions, 'content' | 'embeds' | 'files' | 'components'>;

/**
 * What a command knows about its caller, whether it was a message or a slash command
 */
export interface CommandContext {
	readonly guild: Guild;
	readonly member: GuildMember | null;
	readonly user: User;
	readonly channel: GuildTextBasedChannel;
	/** Discord shows slash commands as pending until they are answered */
	readonly needsAnswer: boolean;
	/** Sends to the channel */
	send(answer: Answer): Promise<void>;
	/** Answers the user directly */
	reply(answer: Answer): Promise<void>;
	/** Notifies the user, even long after the command */
	notify(text: string): Promise<void>;
}

export class MessageContext implements CommandContext {
	public readonly needsAnswer = false;

	constructor(private readonly message: Message<true>) { }

	public get guild() { return this.message.guild; }
	public get member() { return this.message.member; }
	public get user() { return this.message.author; }
	public get channel() { return this.message.channel; }

	public async send(answer: Answer): Promise<void> {
		await this.message.channel.send(answer);
	}

	public async reply(answer: Answer): Promise<void> {
		await this.message.reply(answer);
	}

	public async notify(text: string): Promise<void> {
		await this.message.reply(text);
	}
}

/**
 * Needs an interaction that is already deferred
 */
export class InteractionContext implements CommandContext {
	public readonly needsAnswer = true;
	private answered = false;

	constructor(private readonly interaction: ChatInputCommandInteraction<'cached'>, public readonly channel: GuildTextBasedChannel) { }

	public get guild() { return this.interaction.guild; }
	public get member() { return this.interaction.member; }
	public get user() { return this.interaction.user; }

	public async send(answer: Answer): Promise<void> {
		if (this.answered) {
			await this.interaction.followUp(answer);
			return;
		}

		this.answered = true; //Set before waiting, so that a second answer does not replace this one
		try {
			await this.interaction.editReply(answer);
		} catch (error) {
			this.answered = false;
			throw error;
		}
	}

	public async reply(answer: Answer): Promise<void> {
		await this.send(answer);
	}

	public async notify(text: string): Promise<void> {
		await this.channel.send(`<@${this.user.id}> ${text}`); //Interactions can only be answered for 15 minutes
	}

	/**
	 * Ends the pending state if the command had nothing to say
	 */
	public async finish(): Promise<void> {
		if (!this.answered) await this.send('Done');
	}
}
