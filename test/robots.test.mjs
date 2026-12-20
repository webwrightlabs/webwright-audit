import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseRobots, blocksRoot } from '../src/analyse.mjs';
import { run, status, good, GOOD_HEADERS } from './helpers.mjs';

const robots = (text) => run(good(), { headers: GOOD_HEADERS, robots: { status: 200, text } });

test('empty Disallow allows everything', () => assert.equal(blocksRoot(parseRobots('User-agent: *\nDisallow:'), 'GPTBot'), false));
test('Disallow / for * blocks a crawler with no group of its own', () => assert.equal(blocksRoot(parseRobots('User-agent: *\nDisallow: /'), 'GPTBot'), true));
test('a named group overrides the * group', () => assert.equal(blocksRoot(parseRobots('User-agent: *\nDisallow: /\n\nUser-agent: GPTBot\nAllow: /'), 'GPTBot'), false));
test('agent names are case insensitive', () => assert.equal(blocksRoot(parseRobots('User-agent: gptbot\nDisallow: /'), 'GPTBot'), true));
test('consecutive user-agent lines share one group', () => {
  const g = parseRobots('User-agent: GPTBot\nUser-agent: ClaudeBot\nDisallow: /');
  assert.equal(blocksRoot(g, 'ClaudeBot'), true);
  assert.equal(blocksRoot(g, 'GPTBot'), true);
  assert.equal(blocksRoot(g, 'PerplexityBot'), false);
});
test('blocking a folder does not block the home page', () => assert.equal(blocksRoot(parseRobots('User-agent: *\nDisallow: /admin/'), 'GPTBot'), false));
test('Allow wins a tie with Disallow', () => assert.equal(blocksRoot(parseRobots('User-agent: *\nDisallow: /\nAllow: /'), 'GPTBot'), false));
test('comments are ignored', () => assert.equal(blocksRoot(parseRobots('User-agent: * # all\nDisallow: / # everything'), 'GPTBot'), true));

test('blocking some AI crawlers is reported as information, not a failure', () => {
  const f = robots('User-agent: GPTBot\nDisallow: /\n\nUser-agent: *\nAllow: /');
  assert.equal(status(f, 'ai.crawler-access'), 'info');
  assert.match(f.find((x) => x.id === 'ai.crawler-access').detail, /GPTBot/);
});
test('blocking every crawler is a failure', () => assert.equal(status(robots('User-agent: *\nDisallow: /'), 'ai.crawler-access'), 'fail'));
test('no robots.txt means nothing is blocked', () => {
  const f = run(good(), { headers: GOOD_HEADERS, robots: { status: 404, text: '' } });
  assert.equal(status(f, 'ai.crawler-access'), 'pass');
  assert.equal(status(f, 'seo.robots-txt'), 'warn');
});
