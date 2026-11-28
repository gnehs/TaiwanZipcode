import assert from 'node:assert/strict';
import test from 'node:test';

import { robotsText } from '../src/utils/robotsText.js';

// Whether robots.txt lets this crawler read this path, matching as RFC 9309
// does: the longest matching rule wins, and an Allow wins a tie.
function allowed(robots, agent, path) {
  const groups = [];
  let group = null;
  for (const line of robots.split('\n')) {
    const [key, value] = line.split(/:\s*/, 2);
    if (key === 'User-agent') {
      if (!group || group.rules.length) groups.push((group = { agents: [], rules: [] }));
      group.agents.push(value.toLowerCase());
    } else if (key === 'Allow' || key === 'Disallow') {
      group.rules.push({ allow: key === 'Allow', pattern: value });
    }
  }
  const named = groups.find((g) => g.agents.includes(agent.toLowerCase()));
  const rules = (named ?? groups.find((g) => g.agents.includes('*'))).rules;
  const encoded = encodeURI(path);
  const matching = rules.filter(({ pattern }) => {
    const source = pattern.replace(/[.+?^{}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\\\$$/, '$');
    return new RegExp(`^${source}`).test(encoded);
  });
  matching.sort((a, b) => b.pattern.length - a.pattern.length || b.allow - a.allow);
  return matching[0]?.allow ?? true;
}

const robots = robotsText('https://zipcode.gnehs.net');

test('AI crawlers skip house pages in both languages', () => {
  for (const path of [
    '/a/100/重慶南路一段69號',
    '/a/111/下樹林街1-1號',
    '/a/111/下樹林街12巷3弄4號',
    '/en/a/100/重慶南路一段99號',
    '/a/100/重慶南路一段69號.md',
    '/a/100/重慶南路一段69號.json',
  ]) {
    assert.equal(allowed(robots, 'GPTBot', path), false, path);
    assert.equal(allowed(robots, 'ClaudeBot', path), false, path);
  }
});

test('AI crawlers still read cities, districts, roads, lanes and the text for agents', () => {
  for (const path of [
    '/',
    '/a/臺北市',
    '/a/100',
    '/a/100/重慶南路一段',
    '/a/100/重慶南路一段.md',
    '/a/950/渡船巷',
    '/a/950/七號巷',
    '/a/812/第三十號碼頭',
    '/a/100/重慶南路一段122巷',
    '/a/111/下樹林街12巷3弄',
    '/en/a/100/重慶南路一段',
    '/llms.txt',
  ]) {
    assert.equal(allowed(robots, 'GPTBot', path), true, path);
  }
});

test('Chinese AI crawlers read nothing', () => {
  for (const agent of ['Bytespider', 'PetalBot']) {
    for (const path of ['/', '/a/臺北市', '/a/100/重慶南路一段', '/llms.txt']) {
      assert.equal(allowed(robots, agent, path), false, `${agent} ${path}`);
    }
  }
});

test('search engines and other readers keep the whole site', () => {
  assert.equal(allowed(robots, 'Googlebot', '/a/100/重慶南路一段69號'), true);
  assert.equal(allowed(robots, 'ChatGPT-User', '/a/100/重慶南路一段69號'), true);
  assert.match(robots, /^Sitemap: https:\/\/zipcode\.gnehs\.net\/sitemap\.xml$/m);
});
