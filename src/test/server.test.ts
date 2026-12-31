import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, it, mock } from 'node:test';
import { AttributeHandler } from '../server/server_AttributeHandler';
import { HostHandler } from '../server/server_HostHandler';
import { PinHandler } from '../server/server_PinHandler';
import { RoleHandler } from '../server/server_RoleHandler';
import { TimezoneHandler } from '../server/server_TimezoneHandler';
import { UserHandler } from '../server/server_UserHandler';
import { DB_NAME, useTempWorkspace } from './helpers';

useTempWorkspace();
mock.method(console, 'error', () => undefined); //Duplicate inserts are logged on purpose

beforeEach(() => {
	const handler = new UserHandler(DB_NAME);
	handler.removeDB();
	handler.instantiateDB();
	handler.addUser('1', 'Bob', '112', 'Sob');
	handler.addUser('2', 'Nob', '112', 'Shob');
});

describe('UserHandler', () => {
	it('stores the database in prod/configs', () => {
		const filePath = path.normalize(new UserHandler(DB_NAME).getFilePath());
		assert.equal(filePath, path.resolve('prod', 'configs', DB_NAME));
	});

	it('creates and removes the database', () => {
		const handler = new UserHandler('temporary.db');
		handler.instantiateDB();
		assert.ok(fs.existsSync(handler.getFilePath()));
		handler.removeDB();
		assert.ok(!fs.existsSync(handler.getFilePath()));
	});

	it('keeps existing data when instantiated again', () => {
		const handler = new UserHandler(DB_NAME);
		handler.instantiateDB();
		assert.equal(handler.getUsers().length, 2);
	});

	it('rejects a duplicate user', () => {
		assert.equal(new UserHandler(DB_NAME).addUser('1', 'Bob', '112', 'Sob'), 0);
	});

	it('finds users by id, name and display name', () => {
		const handler = new UserHandler(DB_NAME);
		assert.deepEqual({ ...handler.getUser('1') }, { userID: '1', name: 'Bob', discriminator: '112', displayName: 'Sob' });
		assert.equal(handler.getUserWithName('Bob')?.userID, '1');
		assert.equal(handler.getUserWithName('Shob')?.userID, '2');
		assert.equal(handler.getUserWithName('nobody'), undefined);
		assert.equal(handler.getName('0'), undefined);
	});

	it('updates user fields', () => {
		const handler = new UserHandler(DB_NAME);
		handler.setName('1', 'Rob');
		handler.setDiscriminator('1', '111');
		handler.setDisplayName('1', 'Cob');
		assert.equal(handler.getName('1'), 'Rob');
		assert.equal(handler.getDiscriminator('1'), '111');
		assert.equal(handler.getDisplayName('1'), 'Cob');
	});

	it('treats SQL in values as plain text', () => {
		const handler = new UserHandler(DB_NAME);
		handler.setName('1', `x'; DROP TABLE users; --`);
		assert.equal(handler.getName('1'), `x'; DROP TABLE users; --`);
		assert.equal(handler.getUserWithName(`' OR '1'='1`), undefined);
	});

	it('deletes a user, and attributes only when asked', () => {
		const handler = new AttributeHandler(DB_NAME);
		handler.addAttribute('1', 'HOT', 1);
		handler.addAttribute('2', 'HOT', 1);
		handler.deleteUser('1', false);
		handler.deleteUser('2', true);
		assert.equal(handler.hasUser('1'), 0);
		assert.equal(handler.hasAttribute('1', 'HOT'), 1);
		assert.equal(handler.hasAttribute('2', 'HOT'), 0);
	});
});

describe('RoleHandler', () => {
	it('adds, lists and deletes roles', () => {
		const handler = new RoleHandler(DB_NAME);
		assert.equal(handler.addRole('1', '1646'), 1);
		assert.equal(handler.addRole('1', '1645'), 1);
		assert.deepEqual(handler.getRoles('1'), ['1646', '1645']);
		handler.deleteRole('1', '1646');
		assert.equal(handler.hasRole('1', '1646'), 0);
		assert.equal(handler.hasRole('1', '1645'), 1);
	});

	it('rejects duplicate roles and unknown users', () => {
		const handler = new RoleHandler(DB_NAME);
		handler.addRole('1', '1646');
		assert.equal(handler.addRole('1', '1646'), 0);
		assert.equal(handler.addRole('404', '1646'), 0);
	});

	it('succeeds when deleting a role that does not exist', () => {
		assert.equal(new RoleHandler(DB_NAME).deleteRole('1', '1646'), 1);
	});

	it('replaces a member with their roles and keeps attributes', () => {
		const handler = new RoleHandler(DB_NAME);
		new AttributeHandler(DB_NAME).addAttribute('1', 'HOT', 1);
		handler.addRole('1', 'old');
		handler.saveMember({ userID: '1', name: 'Rob', discriminator: '0', displayName: 'Robby', roles: ['a', 'b'] });
		assert.equal(handler.getName('1'), 'Rob');
		assert.deepEqual(handler.getRoles('1'), ['a', 'b']);
		assert.equal(new AttributeHandler(DB_NAME).hasAttribute('1', 'HOT'), 1);
	});

	it('changes nothing when replacing members fails', () => {
		const handler = new RoleHandler(DB_NAME);
		const duplicate = { userID: '7', name: 'x', discriminator: '0', displayName: 'x', roles: [] };
		assert.equal(handler.replaceMembers([duplicate, duplicate]), 0);
		assert.deepEqual(handler.getUsers().map(u => u.userID), ['1', '2']);
	});

	it('does not create a database just by reading', () => {
		const handler = new RoleHandler('missing.db');
		assert.deepEqual(handler.getRoles('1'), []);
		assert.ok(!fs.existsSync(handler.getFilePath()));
	});
});

describe('AttributeHandler', () => {
	it('adds, reads, updates and deletes attributes', () => {
		const handler = new AttributeHandler(DB_NAME);
		assert.equal(handler.addAttribute('1', 'HOT', 100), 1);
		assert.equal(handler.addAttribute('1', 'LAME', 5), 1);
		assert.deepEqual(handler.getAttributes('1').map(a => a.name), ['HOT', 'LAME']);
		handler.updateAttribute('1', 'HOT', 7);
		assert.equal(handler.getAttribute('1', 'HOT')?.value, 7);
		handler.deleteAttribute('1', 'HOT');
		assert.equal(handler.hasAttribute('1', 'HOT'), 0);
	});

	it('rejects duplicate attributes and unknown users', () => {
		const handler = new AttributeHandler(DB_NAME);
		handler.addAttribute('1', 'HOT', 100);
		assert.equal(handler.addAttribute('1', 'HOT', 100), 0);
		assert.equal(handler.addAttribute('404', 'HOT', 100), 0);
	});

	it('sorts holders of an attribute by value, highest first', () => {
		const handler = new AttributeHandler(DB_NAME);
		handler.addAttribute('1', 'LAME', 54);
		handler.addAttribute('2', 'LAME', 100);
		assert.deepEqual(handler.getAllWithAttribute('LAME').map(a => a.userID), ['2', '1']);
	});
});

describe('PinHandler', () => {
	it('adds, lists and deletes channels', () => {
		const handler = new PinHandler(DB_NAME);
		assert.deepEqual(handler.getChannels(), []);
		assert.equal(handler.addChannel('123'), 1);
		assert.equal(handler.addChannel('123'), 0);
		assert.equal(handler.addChannel('133'), 1);
		assert.deepEqual(handler.getChannels(), ['123', '133']);
		handler.deleteChannel('123');
		assert.equal(handler.hasChannel('123'), 0);
	});

	it('sets and replaces the archive channel', () => {
		const handler = new PinHandler(DB_NAME);
		assert.equal(handler.hasArchiveChannel(), 0);
		assert.equal(handler.setArchiveChannel('143'), 1);
		assert.equal(handler.setArchiveChannel('153'), 1);
		assert.equal(handler.hasArchiveChannel(), 1);
		assert.equal(handler.getArchiveChannel(), '153');
	});

	it('does not archive to a channel that is being archived', () => {
		const handler = new PinHandler(DB_NAME);
		handler.addChannel('133');
		assert.equal(handler.setArchiveChannel('133'), 0);
	});
});

describe('HostHandler', () => {
	it('starts with the default hosts', () => {
		assert.deepEqual(new HostHandler(DB_NAME).getHosts().sort(), ['google.com', 'yahoo.com']);
	});

	it('adds, replaces and deletes hosts', () => {
		const handler = new HostHandler(DB_NAME);
		assert.equal(handler.addHost('fast.com'), 1);
		assert.equal(handler.replaceHost('google.com', 'bing.com'), 1);
		assert.equal(handler.deleteHost('yahoo.com'), 1);
		assert.deepEqual(handler.getHosts().sort(), ['bing.com', 'fast.com']);
	});

	it('rejects duplicate hosts', () => {
		const handler = new HostHandler(DB_NAME);
		assert.equal(handler.addHost('google.com'), 0);
		assert.equal(handler.replaceHost('google.com', 'yahoo.com'), 0);
	});
});

describe('TimezoneHandler', () => {
	it('returns a place with a Google Maps link', () => {
		assert.match(new TimezoneHandler().getRandomPlace(-660)?.url ?? '', /^https:\/\/www\.google\.com\/maps/);
	});

	it('returns nothing for an unknown offset', () => {
		assert.equal(new TimezoneHandler().getRandomPlace(1), undefined);
	});
});
