// Every visible string of the redesign lives here (case studies: cases.json, fun page: travel/music/games.ts).
// Assumptions (owner to confirm): single light theme; the NDA credit and its link are not shown;
// the unannounced Bandai Namco title is revealed in the browser at reveal.at (its title ships in the HTML).
import casesJson from './cases.json';

const base = import.meta.env.BASE_URL.replace(/\/?$/, '/');
/** Internal URL that respects the GitHub Pages `/portfolio/` base. */
export const href = (path = '') => base + path.replace(/^\//, '');

export const site = {
  name: 'Francesco Gerbasio',
  first: 'Francesco',
  last: 'Gerbasio',
  role: 'UX/UI Designer & LQA Specialist',
  url: 'https://gerbas.io',
  description:
    'Francesco Gerbasio designs interfaces and tests game localization in Italian. UX/UI designer and LQA tester based in Madrid.',
  email: 'francesco.gerbasio00@gmail.com',
  city: 'Madrid',
  country: 'Spain',
  coords: { lat: 40.4168, lon: -3.7038 },
  socials: [
    { label: 'LinkedIn', href: 'https://www.linkedin.com/in/francesco-gerbasio' },
    { label: 'Instagram', href: 'https://www.instagram.com/gerbasio_francesco/' },
  ],
  // CV PDFs removed (they named the NDA credit). Add redacted files under public/Assets/CV/ and list
  // them here, e.g. { label: 'English', lang: 'en', href: href('Assets/CV/Francesco_Gerbasio_CV_EN.pdf') };
  // every CV link and the header CV button render only while this list is non-empty.
  cv: [] as { label: string; lang: string; href: string }[],
  languages: [
    { name: 'Italian', level: 'Native', code: 'it-IT' },
    { name: 'English', level: 'Fluent', code: 'en-US' },
    { name: 'Spanish', level: 'Fluent', code: 'es-ES' },
  ],
  designSince: '2024-03-01',
};

export const nav = [
  { label: 'Work', path: '' },
  { label: 'Career', path: 'career.html' },
  { label: 'About', path: 'about.html' },
  { label: 'Fun', path: 'fun.html' },
];

export type Credit = {
  title: string;
  studio: string;
  year: number;
  href?: string;
  cover?: string; // file in src/assets/images (src/assets/unannounced for credits with `reveal`)
  /** NDA: title, studio, link and cover ship only encrypted (src/pages/nda/[id].json.ts) and unlock with the password. */
  nda?: { id: string };
  /** Unannounced: shown redacted with a countdown; the browser reveals it at this date. */
  /** id names its reveal/<id>.json, which only builds on or after `at`. No `at`: stays redacted, no countdown. */
  reveal?: { id: string; at?: string; label: string };
};

// Credited in-game: Italian Localization QA.
export const credited: Credit[] = [
  // NDA: title, studio, link and cover come only from the NDA_CREDITS build secret.
  { title: 'Under NDA', studio: '', year: 0, nda: { id: 'c1' } }, // year ships inside the payload too
  { title: 'Kiln', studio: 'Double Fine Productions', year: 2026, href: 'https://www.doublefine.com/games/kiln', cover: 'Kiln' },
  { title: 'Dead Take', studio: 'Surgent Studios', year: 2025, href: 'https://www.surgentstudios.com/projects/dead-take', cover: 'DeadTake' },
  {
    title: 'GUNDAM ROGUE ORBIT',
    studio: 'Bandai Namco Studios Inc.',
    year: 2027,
    href: 'https://www.bandainamcoent.eu',
    cover: 'GundamRogueOrbit',
    reveal: { id: 'u1', at: '2027-03-05T00:00:00+01:00', label: 'Unannounced project' },
  },
  // No release date yet: title, studio and link stay out of the repo until it is announced.
  {
    title: 'Tales of the Abyss Reprise',
    studio: 'Bandai Namco',
    year: 2027,
    href: 'https://en.bandainamcoent.eu/tales-of/tales-of-the-abyss-reprise',
    cover: 'TalesoftheAbyss',
    reveal: { id: 'u2', label: 'Unannounced project' }, // no date yet: blurred cover, no countdown
  },
  { title: 'Unannounced project', studio: '', year: 0, reveal: { id: 'u3', label: 'Unannounced project' } },
];

// Worked on as Italian LQA tester, not credited in-game.
export const workedOn: Credit[] = [
  { title: "Elden Ring", studio: "FromSoftware", year: 2026, href: "https://en.bandainamcoent.eu/elden-ring/elden-ring" },
  { title: "Civilization VII", studio: "Firaxis Games", year: 2026, href: "https://civilization.2k.com/civ-vii/" },
  { title: "NBA 2K26", studio: "Visual Concepts", year: 2026, href: "https://nba.2k.com/en-US/2k26/" },
  { title: "Saros: Zenith", studio: "Housemarque", year: 2026, href: "https://www.playstation.com/en-us/games/saros/" },
  { title: "RuneScape: Dragonwilds", studio: "Jagex", year: 2026, href: "https://dragonwilds.runescape.com/" },
  { title: "PGA Tour 2K25", studio: "HB Studios", year: 2026, href: "https://pgatour.2k.com/2k25/" },
  { title: "The Seven Deadly Sins: Origin", studio: "Netmarble", year: 2026, href: "https://7origin.netmarble.com/en/update" },
  { title: "Little Nightmares VR: Altered Echoes", studio: "Iconik Studio", year: 2026, href: "https://en.bandainamcoent.eu/little-nightmares/little-nightmares-vr-altered-echoes" },
  { title: "Hillthorn", studio: "Fool Moon, Finnegan Motors", year: 2026, href: "https://store.steampowered.com/app/3504050/Hillthorn/" },
  { title: "Farever", studio: "Shiro Games", year: 2026, href: "https://store.steampowered.com/app/3672400/Farever/" },
  { title: "Dragon Ball: Sparking! Zero", studio: "Spike Chunsoft", year: 2025, href: "https://en.bandainamcoent.eu/dragon-ball/dragon-ball-sparking-zero" },
  { title: "Payday 3", studio: "Starbreeze Studios", year: 2025, href: "https://www.paydaythegame.com/payday3/" },
  { title: "Game of Thrones: Kingsroad", studio: "netmarbleNeo", year: 2025, href: "https://gameofthrones.netmarble.com/en" },
  { title: "BLEACH Rebirth of Souls", studio: "Tamsoft", year: 2025, href: "https://en.bandainamcoent.eu/bleach/bleach-rebirth-of-souls" },
  { title: "The Seven Deadly Sins: Grand Cross", studio: "Netmarble", year: 2025, href: "https://7dsgc.netmarble.com/en" },
  { title: "Tamagotchi Plaza Nintendo Switch™ 2 Edition", studio: "Hyde, Inc.", year: 2025, href: "https://en.bandainamcoent.eu/tamagotchi/tamagotchi-plaza" },
  { title: "SHADOW LABYRINTH", studio: "Bandai Namco Studio Inc.", year: 2025, href: "https://en.bandainamcoent.eu/pac-man/shadow-labyrinth" },
  { title: "SYNDUALITY Echo of Ada", studio: "Game Studio", year: 2025, href: "https://en.bandainamcoent.eu/synduality/synduality" },
  { title: "DRAGON BALL: THE BREAKERS", studio: "Dimps", year: 2025, href: "https://en.bandainamcoent.eu/dragon-ball/dragon-ball-the-breakers" },
  { title: "Cartoon Network Games", studio: "Roblox Corporation", year: 2025, href: "https://www.roblox.com/communities/5544719/Cartoon-Network-Games#!/about" },
  { title: "Bō: Path of the Teal Lotus", studio: "Squid Shock Studios, Christopher Stair, Trevor Youngquist", year: 2025, href: "https://store.steampowered.com/app/1614440/B_Path_of_the_Teal_Lotus/" },
];

export const creditedCount = credited.length;

/** An unannounced credit ships its title, studio, link and cover only in builds made on or after its date. */
export const isAnnounced = (c: Credit, now = Date.now()) => !c.reveal || (!!c.reveal.at && now >= Date.parse(c.reveal.at));

/** Whole years since site.designSince, counted at build time (every deploy rebuilds). */
export const yearsDesigning = (now = new Date()) => {
  const since = new Date(site.designSince);
  return now.getFullYear() - since.getFullYear() - (now.getMonth() < since.getMonth() ? 1 : 0);
};
export const workedCount = credited.length + workedOn.length;

export type CaseStudy = (typeof casesJson)[number] & {
  summary: string;
  discipline: string;
  year: number;
  cover: string;
};

const caseMeta: Record<string, { summary: string; discipline: string; year: number; cover: string }> = {
  callao: {
    summary:
      'A mobile-first redesign for a Madrid landmark cinema. Dual-entry navigation, screens built on Apple’s design system components, and a digital ticket people trust.',
    discipline: 'iOS app',
    year: 2025,
    cover: 'CinesCallao',
  },
  abruzzo: {
    summary:
      'One app connecting residents and visitors to activities across Italy’s most underrated region. Dual-persona onboarding, offline-first detail.',
    discipline: 'Travel app',
    year: 2024,
    cover: 'AbruzzoExperience',
  },
  dicarlobus: {
    summary:
      'A regional bus company rebuilt from a shared template into its own identity, with schedules and tickets redesigned and contrast and text size checked against WCAG.',
    discipline: 'Transport app',
    year: 2024,
    cover: 'DicarlobusRedesign',
  },
  quickcheckout: {
    summary:
      'A self-checkout kiosk designed from observation in supermarkets. Error recovery first, card-first payment.',
    discipline: 'Kiosk',
    year: 2024,
    cover: 'QuickCheckout',
  },
};

export const cases: CaseStudy[] = casesJson.map((c) => ({ ...c, ...caseMeta[c.slug] }));

export const about = {
  headline: 'Designing clarity from chaos.',
  bio: [
    'I grew up in Abruzzo, Italy, a region most people can’t place on a map, which probably explains why I’ve always been drawn to making things clearer. I got into design the hard way: by using software that frustrated me until I figured out how to fix it myself. No epiphany. Just a low tolerance for bad interfaces and a Computer Science background that made me dangerous with code.',
    'I moved to Madrid and built a career at the crossroads of two disciplines: UX/UI design and Localization QA. One asks me to think in systems and empathy; the other asks me to think in precision and edge cases. Together, they make me unusually good at catching what shouldn’t ship.',
    'Outside the screen, I’m producing music, replaying the games I’ve loved for fifteen years, and photographing corners of cities most people walk past.',
  ],
  principles: [
    { key: 'details', title: 'Details are the design.', body: 'The best interfaces are the ones people don’t notice. They just work, and work beautifully. I obsess over the things most people skip: spacing, micro-copy, transition timing, error states.' },
    { key: 'questions', title: 'Questions before answers.', body: 'Great design starts with asking why three more times than feels comfortable. A clear problem statement is worth more than a hundred wireframes.' },
    { key: 'ship', title: 'Ship early, learn faster.', body: 'Perfection is a moving target. I’d rather get something real in front of people and iterate than spend months refining something no one’s validated yet.' },
    { key: 'context', title: 'Context is everything.', body: 'A good solution in one language, culture, or context can be a bad one in another. My multilingual background has taught me to always ask: for whom, and where?' },
  ],
  now: [
    { label: 'Based in', value: 'Madrid, Spain. Open to remote and relocation.' },
    { label: 'Playing', value: 'Stray, Pokémon Legends: Z-A' },
    { label: 'On repeat', value: 'Italian rap and Latin urbano: Lazza, Bad Bunny, Rauw Alejandro' },
    { label: 'Last trip', value: 'Wrocław, Poland' },
  ],
};

export const timeline = [
  { years: '2025', role: 'Localization QA Tester', org: 'Universally Speaking', place: 'Madrid', body: 'Italian LQA on console, PC and mobile titles. Bugs logged in JIRA, strings checked in Bonsai.' },
  { years: '2024', role: 'UX/UI Designer', org: 'Independent projects', place: 'Italy', body: 'Three app redesigns and one kiosk, from research to prototype.' },
  { years: '2024', role: 'UX/UI Design', org: 'Talent Garden', place: 'Italy', body: 'Formal UX training, followed by the Google UX and W3C accessibility courses.' },
  { years: '2019 to 2022', role: 'Music Producer', org: 'BeatStars, independent', place: 'Italy', body: 'Original tracks, one official release. SAE Urban Music Production certificate.' },
  { years: '2014 to 2019', role: 'Computer Science & Telecommunications', org: 'I.I.S. E. Alessandrini', place: 'Abruzzo', body: 'Where the habit of opening things up to see how they work started.' },
];

export const skills = [
  { group: 'UX & product design', items: ['UX research', 'Heuristic evaluation', 'Competitive analysis', 'Personas & journey maps', 'Wireframing & prototyping', 'Figma, FigJam', 'Information architecture', 'Design systems', 'Responsive design'] },
  { group: 'Quality & localization', items: ['Localization QA', 'Functional QA', 'JIRA, Bonsai', 'WCAG 2.1 accessibility', 'Italian ↔ English', 'Spanish', 'Multilingual UX'] },
  { group: 'Development & AI', items: ['HTML, CSS', 'JavaScript', 'Prompt engineering', 'AI workflow design', 'Design thinking'] },
];

export const certifications = [
  { year: 2026, title: 'AI Foundations', issuer: 'OpenAI', href: 'https://oaiacademy.credential.net/ba4a982e-3f34-4b11-85e5-4a9bf053b270' },
  { year: 2026, title: 'Claude Code in Action', issuer: 'Anthropic', href: 'https://verify.skilljar.com/c/ofmedfi8drx2' },
  { year: 2026, title: 'AI Fluency: Framework & Foundations', issuer: 'Anthropic', href: 'https://verify.skilljar.com/c/6xugt8e5ypmg' },
  { year: 2026, title: 'Claude 101', issuer: 'Anthropic', href: 'https://verify.skilljar.com/c/xtz5jmetku9d' },
  { year: 2026, title: 'Introduction to Web Accessibility', issuer: 'edX', href: 'https://courses.edx.org/certificates/527babc16eb744c2862a58c73f4c6267' },
  { year: 2025, title: 'Google UX Design', issuer: 'Google, Coursera', href: 'https://coursera.org/share/88ca0ac7c867b3ec6d35d9daf85cefdd' },
  { year: 2024, title: 'Introduction to UX/UI Design', issuer: 'Talent Garden', href: 'https://certificates.talentgarden.com/30a9f83b-e966-417a-a7a3-563c1a39467f#acc.Fom4xjda' },
  { year: 2021, title: 'Certificate in Urban Music Production', issuer: 'SAE Institute Milan', href: href('Assets/Certificates/SAE-Urban-Music-Production.pdf') },
];
