# Jade Studios - Discord Bot

This is a Discord bot written solely for Jade Studios, so with that, this bot is **not** a one size fit all solution.

## 1.x.x Update
---
Rewritten in Typescript. Runs on DiscordJS v14.

* Major differences from v0.3.1
    * Higher modularity
    * Higher data resiliency via SQL
    * Faster data access speeds via SQL
    * Faster feature implementations
    * Better readability

## Starting out:
---

Do !help or /help to get a full help page.

Every command works with the prefix and as a slash command. The bot registers the slash commands when it starts. If they do not show up, invite the bot again with the scopes bot and applications.commands.

## Note:
---

The config.json file will build during tsc, so you can put token there.

DB files need to be copied over to prod.

There is a timezone file in /configs. It has been pruned of DST locations. 

## Dependencies
---
* Node.js v26 LTS or newer (includes npm 11)
* External Node modules:
    * discord.js v14
    * axios
    * better-sqlite3
    * @jadestudios/jukebox and @jadestudios/walkie. jukebox installs yt-dlp by itself, and needs no FFmpeg
    * ping

## Functionality
---
This bot has the following functionalities:
* Command Driven
    * Able to send help page via DM
    * Addes attributes to users and prints a table if needed
    * Finds where in the world it is noon 
    * Check the status of different website domains
    * Move pinned messages to a dedicated channel
    * Reminds user within a certain time frame
    * Pongs your Ping
    * Shows its version and release date
    * Sends the catJam gif
    * Music in your VC
    * Makes your sentences random cased
* Event Driven
    * Core:
        * Creates a local server file on join with custom user objects
        * Creates a local server config file on join as well
        * Updates a local server file when any changes are made User or Server
        * Moves pinned messages to a dedicated channel and unpins it
        * Deletes local server fils if bot is removed
    * Music:
        * Keeps one player message up to date, with the progress, the queue and buttons to pause, skip, stop, shuffle, loop and turn pages. !player moves it to the end of the chat
        * Blends songs into each other for 6 seconds. !crossfade changes that until the bot leaves the voice channel, and 0 turns it off
        * Responds to any errors from the Music side
* Word Driven - Keyword is found in your message
    * Responds with line from Skyrim if you say Skyrim
    * Also commands: 
        * Plays Clocks when you are in VC
        * Plays Metal Gear Alert when you are in VC
## Running the bot
---
Get the dependencies from above via npm i

Get your bot token from the Discord Dev Portal and shove it into the config.json in ./src/configs. 

In the Dev Portal under Bot, enable all three Privileged Gateway Intents (Presence, Server Members and Message Content). The bot cannot log in without them.

Create a bot URL with the permissions: 2436099136 . 

Do npm run build and copy the timezones_compact.db to ./prod/configs

Start the bot via Node.js using npm run start

Add the bot to your server.

## Releasing
---
Raise the version with npm run bump 1.8.1, which also sets the release date that !version shows. Commit it and merge it into main. If the checks pass, GitHub Actions creates the tag and the release. Without a new version, nothing is released.

## Errors
---
When something fails, the bot answers with a report that has a code such as E-1A2B3C. The same bug always has the same code in one build, so search for it in ./prod/logs/errors.log to find the command, the Discord request and the stack trace. Errors without a channel, for example during startup, are only in the log.

The log and the reports are anonymized: ids are replaced by aliases that change with every restart, and names, command arguments, links, emails, IP addresses, tokens and account paths are removed. The log is one JSON object per line. At about 1 MB it becomes errors.old.log, which replaces the one before.

## Testing
---
`npm test` runs the tests, `npm run lint` runs ESLint and `npm run typecheck` checks the types. The tests never log in to Discord or touch the databases in ./prod.

## Docker Pinging
---
This bot is written so that an external REST api must be used to handle pings inside docker,so use https://github.com/jadestudios/RestPing

Add the ip address that it is being hosted from into the config, and the bot will take care of it.

## Cautions:
---
It's not bug free. I have scanned it with SonarQube for any vulnerabilites.

Please tell me how I can fix any bugs and possibly point me to some reading material as well. 


## References/ Attributions
---
* <div>Icons made by <a href="https://www.freepik.com" title="Freepik">Freepik</a> from <a href="https://www.flaticon.com/" title="Flaticon">www.flaticon.com</a></div>
* https://discordjs.guide/
* https://github.com/ZerioDev/Music-bot
    * I opted to use discord-music-player since there is a memory leak from discord-player. 
