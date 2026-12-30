import { Player } from '@jadestudios/jukebox';
import { token } from './configs/config.json';
import registerEvents from './events/event_index';
import createClient from './util/util_createClient';
import { logError } from './util/util_logger';

//A message that fails to send, for example due to missing permissions, must not stop the bot
process.on('unhandledRejection', error => logError('unhandledRejection', error));
process.on('uncaughtException', error => {
	logError('uncaughtException', error);
	process.exit(1);
});

const client = createClient();

const player = new Player(client, {
	leaveOnEnd: false,
	leaveOnStop: true,
	leaveOnEmpty: true,
	deafenOnJoin: true,
	timeout: 35000,
	crossfade: 6000, //How long songs blend into each other, in ms. 0 turns it off
});

//Without yt-dlp most songs cannot be played
player.on('ytDlpError', error => logError('yt-dlp update', error));

//Registers all events
registerEvents(client, player);

client.login(token).catch(error => {
	logError('login', error);
	process.exit(1);
});
