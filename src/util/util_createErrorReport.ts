import { EmbedBuilder } from "discord.js";
import createErrorEmbed from "./util_createErrorEmbed";
import { LoggedError } from "./util_logger";

const MAX_ERRORS = 5;

/**
 * Creates the message that tells users about errors
 * @param during what failed, for example a command
 * @param errors from the logger, which are already anonymized
 */
export default function createErrorReport(during: string, errors: LoggedError[]): EmbedBuilder {
	const lines = errors.slice(0, MAX_ERRORS).map(({ code, name, message }) => {
		const text = `${name}: ${message}`.replaceAll('`', "'").slice(0, 500);
		return `Code: **${code}**\`\`\`\n${text}\n\`\`\``;
	});
	if (errors.length > MAX_ERRORS) lines.push(`and ${errors.length - MAX_ERRORS} more in the log`);

	return createErrorEmbed(`Something went wrong during **${during}**\n${lines.join('\n')}`);
}
