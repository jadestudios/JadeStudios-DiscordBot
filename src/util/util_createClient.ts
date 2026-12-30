import { Client, Events, GatewayIntentBits } from "discord.js";

/**
 * Creates the Discord client without logging in
 */
export default function createClient(): Client {
	const client = new Client({
		intents: [
			GatewayIntentBits.Guilds,
			GatewayIntentBits.GuildMembers,
			GatewayIntentBits.GuildVoiceStates,
			GatewayIntentBits.GuildMessages,
			GatewayIntentBits.MessageContent, //Privileged - must be enabled in the Discord Dev Portal
			GatewayIntentBits.DirectMessages,
			GatewayIntentBits.GuildMessageReactions,
			GatewayIntentBits.GuildPresences
		],
		//The bot repeats user text, which must not ping @everyone or roles
		allowedMentions: { parse: ['users'], repliedUser: true }
	});

	client.on(Events.Error, console.error); //Without a listener, connection errors stop the process
	return client;
}
