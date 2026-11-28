// AI crawlers that read robots.txt, by the token each obeys. Following every
// road's house links, they fetched hundreds of thousands of pages a day, each a
// Worker run, and used up the Workers Free daily requests. Fetchers that act
// for one person's question (ChatGPT-User, Claude-User and the like) are not
// listed: they read a page when asked, not the whole site.
const AI_CRAWLERS = [
  'GPTBot',
  'OAI-SearchBot',
  'ClaudeBot',
  'Claude-SearchBot',
  'anthropic-ai',
  'PerplexityBot',
  'Google-Extended',
  'GoogleOther',
  'Applebot-Extended',
  'CCBot',
  'Amazonbot',
  'meta-externalagent',
  'DuckAssistBot',
  'cohere-ai',
  'YouBot',
];

// A house's path ends in 號, and no road, city or district's name does
// (七號巷 and 第三十號碼頭 carry it inside). Lanes stay open: their paths end
// in 巷 or 弄 like many roads' do, and crawlers compare percent-encoded paths,
// where a digit before 巷 cannot be told from the hex of the character before.
// Lanes are a few percent of the pages; houses are nearly all of them.
const HOUSE_ENDINGS = ['', '.md', '.json'].map((extension) => `${encodeURIComponent('號')}${extension}$`);

// Chinese AI crawlers read nothing: ByteDance's trains Doubao, and Huawei's
// feeds Petal's AI search. Bytespider is known to ignore robots.txt, so this
// only stops it if it ever starts listening; the firewall has to do the rest.
const BLOCKED_CRAWLERS = ['Bytespider', 'PetalBot'];

/** robots.txt: everything open, except house pages to AI crawlers and the whole site to Chinese ones. */
export function robotsText(origin) {
  return [
    ...BLOCKED_CRAWLERS.map((agent) => `User-agent: ${agent}`),
    'Disallow: /',
    '',
    ...AI_CRAWLERS.map((agent) => `User-agent: ${agent}`),
    ...['/a/', '/en/a/'].flatMap((prefix) => HOUSE_ENDINGS.map((ending) => `Disallow: ${prefix}*${ending}`)),
    '',
    'User-agent: *',
    'Allow: /',
    '',
    `Sitemap: ${origin}/sitemap.xml`,
    '',
  ].join('\n');
}
