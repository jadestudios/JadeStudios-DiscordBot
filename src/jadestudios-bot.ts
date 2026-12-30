import { Player } from '@jadestudios/discord-music-player';
import { Client, GatewayIntentBits } from 'discord.js';
import { token } from './configs/config.json';
import registerEvents from './events/event_index';

const client = new Client({
	intents:[
		GatewayIntentBits.Guilds, 
		GatewayIntentBits.GuildMembers, 
		GatewayIntentBits.GuildVoiceStates, 
		GatewayIntentBits.GuildMessages, 
		GatewayIntentBits.MessageContent, //Privileged - must be enabled in the Discord Dev Portal
		GatewayIntentBits.DirectMessages, 
		GatewayIntentBits.GuildMessageReactions,
		GatewayIntentBits.GuildPresences]
});

const player = new Player(client, {
	leaveOnEnd: false,
	leaveOnStop: true,
	leaveOnEmpty: true,
	deafenOnJoin: true,
	timeout: 35000,
});

//Registers all events
registerEvents(client, player);

client.login(token);
