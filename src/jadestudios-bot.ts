import { Player } from '@jadestudios/discord-music-player';
import { token } from './configs/config.json';
import registerEvents from './events/event_index';
import createClient from './util/util_createClient';

//A message that fails to send, for example due to missing permissions, must not stop the bot
process.on('unhandledRejection', console.error);

const client = createClient();

const player = new Player(client, {
	leaveOnEnd: false,
	leaveOnStop: true,
	leaveOnEmpty: true,
	deafenOnJoin: true,
	timeout: 35000,
});

//Registers all events
registerEvents(client, player);

client.login(token).catch(error => {
	console.error(error);
	process.exit(1);
});
