import { Collection } from "discord.js";
import roleOne from "./845856786941607946";
import { ClocksWord } from "./commands/clocks";
import { HuhWord } from "./commands/huh";
import { RandomCaseWord } from "./commands/randomcase";
import Skyrim from "./skyrim";
import IWord from "./word";

/**
 * Collects all trigger words
 * @returns the words by matched text, and the regex that finds them
 */
export default function getWords(): [Collection<string, IWord>, RegExp] {
	const plainWords: IWord[] = [new Skyrim, new HuhWord, new ClocksWord, new roleOne];
	const words = new Collection(plainWords.map(word => [word.name, word]));

	const randomCase = new RandomCaseWord; //Its name is a regex that matches these two
	words.set('/s', randomCase);
	words.set(' /s', randomCase);

	const names = [...plainWords, randomCase].map(word => word.name);
	return [words, new RegExp(`\\b(${names.join('|')})`, 'i')]; //No g flag since that makes test() and exec() stateful
}
