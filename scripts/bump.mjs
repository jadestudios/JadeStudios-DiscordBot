// Raises the version and sets its release date to today: npm run bump <major|minor|patch|1.2.3>
import { execSync } from 'node:child_process';

const [version = ''] = process.argv.slice(2);
if (!/^(major|minor|patch|\d+\.\d+\.\d+)$/.test(version)) {
	console.error('Usage: npm run bump <major|minor|patch|1.2.3>');
	process.exit(1);
}

const now = new Date();
const today = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map(part => String(part).padStart(2, '0')).join('-');
execSync(`npm version ${version} --no-git-tag-version`, { stdio: 'inherit' });
execSync(`npm pkg set releaseDate=${today}`, { stdio: 'inherit' });
