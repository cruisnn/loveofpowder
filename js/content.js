// Every word and link on the page. Quotes are exact, so change them only with the person's say-so.

export const LINKS = {
  instagram: 'https://www.instagram.com/loveofpowder/',
  facebook: 'https://www.facebook.com/loveofpowder',
  threads: 'https://www.threads.com/@loveofpowder',
  blaizeYouTube: 'https://www.youtube.com/@BlaizeKelly',
  blaizeInstagram: 'https://www.instagram.com/blaize2k/',
  blaizeTikTok: 'https://www.tiktok.com/@blaize2k',
  blaizeAll: 'https://linktr.ee/blaize2k',
  blaizeKit: 'https://shopmy.us/shop/blaize2k?Section_id=5487752&tab=collections',
  yoteiStory: 'https://www.instagram.com/blaize2k/p/DhCswJKk5J-/',
  utsuroi: 'https://youtu.be/2_Iuedf7pn8',
  nisekoRules: 'https://www.niseko.ne.jp/en/niseko-rules/',
  avalanche: 'https://niseko.nadare.info/',
  whyNiseko: 'https://www.niseko.ne.jp/en/news/why-does-it-snow-so-much-in-niseko/',
  whyJapan: 'https://weather-jwa.jp/en/news/articles/post9828',
  weather: 'https://open-meteo.com/',
  elevation: 'https://maps.gsi.go.jp/development/ichiran.html',
  typeface: 'https://fonts.google.com/specimen/Zen+Kaku+Gothic+New',
};
const post = (code) => `https://www.instagram.com/p/${code}/`;

export const SIGNS = [
  ['story', 'Story', 'why we do it'],
  ['blaize', 'Blaize', 'climb Yotei'],
  ['film', 'Film', 'Utsuroi'],
  ['snow', 'Snow', 'how deep today'],
  ['lingo', 'Lingo', 'say it, see it'],
];

export const STORY = {
  lead: 'Born from a love of skiing. Connected by a love of powder.',
  began: 'Love of Powder began in 2018 with a simple idea: share the extraordinary feeling of powder snow and celebrate the people, places and experiences that make skiing and snowboarding so addictive.',
  wherever: "Wherever there's powder, there's a story worth sharing.",
  vision: [
    "From the beginning, the vision has been about more than spectacular skiing footage. It's about recognising the talent, creativity and adventures of the people behind it, giving creators a wider audience and celebrating the global snow community.",
    'Today, Love of Powder is evolving into an independent global brand celebrating powder culture in all its forms.',
    "From deep mountain lines and unforgettable destinations to the people who live for their next snowfall, we're here to share the moments that remind us why we love it.",
  ],
  // Real people and posts Love of Powder has shared. `peaks` draws each place in the style of the logo.
  people: [
    { place: 'Niseko', land: 'Japan', name: 'Quinn', at: '@quintessential_21', says: 'First of many for the season', day: '19 Dec', url: post('DhH8X0wqnJ7'), peaks: [[34, 30, 46], [104, 6, 62], [170, 34, 40]] },
    { place: 'Hakuba', land: 'Japan', name: 'Tom Odell', at: '@ttoommooddeell', says: 'Bluebird pow day to get the season going…', day: '20 Dec', url: post('DhM2U8qRhq4'), peaks: [[40, 24, 38], [92, 2, 44], [140, 16, 38], [184, 34, 28]] },
    { place: 'Arlberg', land: 'Austria', name: 'Anton Stano', at: '@st_anton_pow', says: 'Fresh pow in Arlberg', day: '18 Dec', url: post('DhFyJ81gQxv'), peaks: [[30, 34, 30], [78, 12, 36], [124, 0, 34], [172, 20, 38]] },
    { place: 'St Anton', land: 'Austria', name: 'Lisi Tirol', at: '@lisi.tirol', says: 'Powder days are the best days, as long as everyone makes it home safe.', day: '13 Dec', url: post('Dg4l7MPg-RY'), peaks: [[48, 8, 48], [120, 20, 40], [176, 4, 34]] },
    { place: 'Courmayeur', land: 'Italy', name: 'Francesco Salamone', at: '@_fsalamone_', says: '', day: '6 Dec', url: post('DgnSqmIp9mS'), peaks: [[26, 28, 26], [66, 10, 26], [118, 0, 52], [180, 26, 30]] },
    { place: 'Mt. Yotei', land: 'Japan', name: 'Blaize Kelly', at: '@blaize2k', says: 'Skiing with your homies into a volcano crater', day: '17 Dec', url: post('DhFRkguSur9'), peaks: [[104, 2, 96]] },
  ],
};

export const BLAIZE = {
  joins: 'That vision has since expanded to include original mountain storytelling and video content, with Blaize Kelly bringing his own passion for powder skiing and experiences in Japan to the Love of Powder platform.',
  bio: "“I spend winter seasons living in Niseko, Japan, sharing the stories, snow, and spirit of the world's powder capital for you to enjoy. When the snow melts, I trade skis for two wheels: riding trails, pump tracks, and downhill lines across Australia's East Coast.”",
  // `s` is how far up the drawn line each stop sits. `hour` runs over the five and a half hours he says it took.
  climb: [
    { s: 0, hour: 6.35, when: 'Winter one', says: '“Why the hell would you want to climb that when there are ski lifts on the mountain next to it?”' },
    { s: 0.4, hour: 7.5, when: 'Winter two', says: '“I spent much of my second winter being pushed by Max to get into shape. … Yet when he took me on my first backcountry tour, I absolutely hated it.”' },
    { s: 0.63, hour: 8.8, when: 'Winter three', says: "“Somewhere during my third winter, that changed. Perhaps I'd become fit enough to enjoy the climb, or perhaps I'd grown tired of the crowds.”" },
    { s: 0.79, hour: 10.2, when: 'Getting ready', says: '“And all the while, Yotei sat there on the horizon.”', note: 'He completed two avalanche courses, AST 1 and AST 2, before he tried it.' },
    { s: 1, hour: 11.85, when: 'Winter five', says: '“I spent 5 and a half hours climbing almost 1,900 vertical metres for what was arguably one of the worst skis down of my life.”' },
  ],
};

// Mood is how the mountain looks while you read: hour of the day, cloud, snowfall and wind.
export const FILM = {
  id: '2_Iuedf7pn8',
  title: 'Utsuroi: A Hokkaido Winter',
  chapters: [
    { at: 0, name: 'Utsuroi', mood: { hour: 16.4, cloud: 0.25, snow: 0.22, wind: 0.1 } },
    { at: 165, name: 'December: The Beginning', mood: { hour: 14.2, cloud: 0.4, snow: 0.35, wind: 0.15 } },
    { at: 769, name: 'January: The Storms Arrive', mood: { hour: 12.5, cloud: 0.95, snow: 1, wind: 0.9 } },
    { at: 1828, name: 'February: A Wake-up Call', mood: { hour: 6.6, cloud: 0.3, snow: 0.05, wind: 0.2 } },
    { at: 2398, name: 'When Winter Stopped', mood: { hour: 11, cloud: 0, snow: 0, wind: 0 } },
    { at: 2549, name: 'March: The Final Chapter', mood: { hour: 15.4, cloud: 0.15, snow: 0, wind: 0.1 } },
    { at: 2958, name: 'The Last Frontier', mood: { hour: 16.05, cloud: 0.2, snow: 0, wind: 0.2 } },
    { at: 3193, name: 'The Passing of Time', mood: { hour: 21, cloud: 0, snow: 0.06, wind: 0 } },
  ],
  about: [
    ['“Utsuroi (', 'うつろい', ') is a Japanese aesthetic and philosophical concept centred around transience and impermanence. It describes the gradual, inevitable transition from one state to another, and the beauty found in the passing of time.”'],
    ["“This isn't just a ski film about powder. It's a record of five months of our lives in Hokkaido and everything that made them worth remembering.”"],
  ],
  places: 'Filmed by Blaize Kelly over five months, from a small town at the bottom of Mt. Yotei. Look out for Grand Hirafu, Hanazono, Rusutsu, Kiroro, Otaru Tenguyama, Sapporo Kokusai and Kurodake.',
  latest: [
    ['HngMKdx2_3g', 'What Super El Niño? Skiing deep powder in Niseko'],
    ['XFl0ioJY_EE', "Into a complete whiteout on Hokkaido's highest mountain"],
    ['7uJZti4IbE4', "Carrying avalanche gear isn't enough"],
    ['Bz-1xNAZUJg', '35+ minutes of powder, first person'],
  ],
};

export const SNOW = {
  why: [
    ['Siberia', 'Cold, dry air blows off Siberia all winter long.'],
    ['The sea', 'It crosses the Sea of Japan. The water is warmer, so the air soaks up moisture and builds snow clouds.'],
    ['Hokkaido', "The mountains push those clouds up into colder air, and they let go of light, dry snow. Niseko gets roughly 10 to 15 metres of it a season."],
  ],
  safe: {
    quote: '“Powder days are the best days, as long as everyone makes it home safe.”', who: 'Lisi Tirol, St Anton',
    rules: ['Always use gates when entering backcountry areas.', 'Do not duck boundary ropes.', 'Backcountry skiing/snowboarding is prohibited when gates are closed.'],
  },
};

export const LINGO = [
  ['bluebird', 'Bluebird', 'Clear blue sky the morning after a snowfall.'],
  ['face', 'Face shot', "A turn so deep the snow flies up and hits you in the face. Yes, that's a good thing."],
  ['first', 'First tracks', 'The first line down untouched snow. Worth the early alarm.'],
  ['yard', 'Yard sale', 'A fall that leaves your skis, poles and dignity all over the hill.'],
  ['skin', 'Skin track', 'The zigzag trail climbers leave on the way up, named for the grippy skins under their skis.'],
  ['japow', 'Japow', 'Japan plus powder. The light, dry, deep snow Hokkaido is famous for.'],
];
