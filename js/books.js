// Every book on the shelf. The work books are written here by hand. The
// notebooks and the reading shelf are built from Lexicon's public feed, so
// they change as new ideas, quotes, words and books are saved there.

export const LEXICON_FEED = 'https://lexicon-dusky-kappa.vercel.app/api/public/shelf';
export const LEXICON_APP = 'https://lexicon-dusky-kappa.vercel.app';

export const SECTIONS = {
  about: 'About',
  agents: 'Agents',
  work: 'Work',
  projects: 'Personal projects',
  notebooks: 'Notebooks · live from Lexicon',
  reading: 'Reading now',
  read: 'Finished',
  favorites: 'My favorite books ever',
};
export const SECTION_ORDER = Object.keys(SECTIONS);

export function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

const b = (html, opts = {}) => ({ html, ...opts });
const chapter = (title, meta) =>
  b(`<h2>${esc(title)}</h2>${meta ? `<p class="meta">${esc(meta)}</p>` : ''}`, { breakBefore: true });
const list = (items) => items.map((item) => b(`<p class="item">${item}</p>`));
const tags = (items) => b(`<p class="tags">${items.map((t) => `<span>${esc(t)}</span>`).join('')}</p>`);

function fmtDate(ms) {
  return new Date(ms).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

/* ---------- Written by hand ---------- */

const about = {
  id: 'about',
  section: 'about',
  title: 'J. Alec Conti',
  subtitle: 'Who keeps this shelf',
  cloth: '#26272b',
  foil: '#d9b871',
  height: 2.45,
  width: 1.62,
  thickness: 0.42,
  spec: {
    Binding: 'Charcoal cloth, gold foil',
    Format: '6 × 9 in, sewn',
    Contents: 'What I do, what I studied, what I can use, how to reach me',
  },
  blocks: () => [
    b(`<h2>Hello.</h2><p class="lede">I’m Alec Conti, a quantitative analyst at PNC in Pittsburgh. I model how long customers will keep their accounts, and I build AI agents that take over the tedious parts of the work.</p>`),
    b(`<p>AI agents are good at finding things, but I don’t trust them with the numbers. So I let them search, and keep the arithmetic in code I can test.</p>`),
    b(`<p>Outside work I built <a href="${LEXICON_APP}" target="_blank" rel="noopener">Lexicon</a>, because saving an idea doesn’t teach it to you. Recalling it does. Lexicon shows me the title of something I saved and waits for me to explain it.</p>`),
    chapter('Where to start'),
    ...list([
      '<strong>Agents</strong>, for the work I’ve handed to AI, and what I kept.',
      '<strong>PNC</strong>, for my day job: predicting when customers leave.',
      '<strong>AirPod Mouse</strong>, for answering an AI by nodding.',
      '<strong>The notebooks</strong>, for what I’m reading. They update themselves, and include the words I had to look up.',
    ]),
    chapter('Pennsylvania State University', 'B.S. Computer Science, minor in Mathematics · May 2025'),
    b(`<p>The courses closest to what I do now are Statistical Inference, Probability Theory and Mathematics of Machine Learning.</p>`),
    b(`<p>I also took Mathematics of Finance, Game Theory, and Data Structures &amp; Algorithms.</p>`),
    chapter('What I can use'),
    b(`<h3>At work</h3>`), tags(['Python', 'SQL', 'PySpark', 'Azure Databricks', 'Node.js', 'FastAPI', 'GitHub Copilot CLI', 'Microsoft 365 Copilot agents']),
    b(`<h3>In my own projects</h3>`), tags(['Claude Code', 'Claude API', 'TypeScript', 'JavaScript', 'Next.js', 'Three.js', 'Swift', 'Pandas', 'NumPy', 'scikit-learn', 'Matplotlib', 'Streamlit']),
    b(`<h3>Also</h3>`), tags(['Java', 'C', 'Docker', 'TensorFlow', 'Power BI', 'GitHub Copilot SDK']),
    chapter('Get in touch'),
    b(`<p class="item"><a href="mailto:johnalecconti@gmail.com">johnalecconti@gmail.com</a></p>`),
    b(`<p class="item"><a href="https://linkedin.com/in/alecconti" target="_blank" rel="noopener">linkedin.com/in/alecconti</a></p>`),
    b(`<p class="item"><a href="https://github.com/alecconti" target="_blank" rel="noopener">github.com/alecconti</a></p>`),
  ],
};

function internship({ id, company, role, years, period, location, blurb, did, tools, cloth, foil, theme, thickness }) {
  return {
    id,
    section: 'work',
    title: company,
    subtitle: `${role}, ${years}`,
    cloth,
    foil,
    height: 2.3,
    width: 1.55,
    thickness,
    spec: { Binding: theme.binding, Format: '6 × 9 in, sewn', Theme: theme.theme, Period: period, Location: location },
    blocks: () => [
      b(`<h2>${esc(role)}</h2><p class="meta">${esc(period)} · ${esc(location)}</p><p class="lede">${esc(blurb)}</p>`),
      chapter('What I did'),
      ...list(did),
      chapter('Tools'),
      tags(tools),
    ],
  };
}

const avanade = internship({
  id: 'avanade',
  company: 'Avanade',
  role: 'Data Analytics Intern',
  years: '2024',
  period: 'May – Aug 2024',
  location: 'Philadelphia',
  blurb: 'A consulting firm that builds on Microsoft software, started by Accenture and Microsoft.',
  did: [
    'Worked on an AI model that sorts service requests into categories. I tested which instructions worked best: whether to show it one example or several, and how much randomness to allow.',
  ],
  tools: ['Prompt design', 'Few-shot evaluation', 'Temperature and top-p', 'LLM classification'],
  cloth: '#5a6b3c',
  foil: '#efe3c2',
  theme: { binding: 'Olive cloth, cream foil', theme: 'Prompts, measured' },
  thickness: 0.4,
});

const federated = internship({
  id: 'federated',
  company: 'Federated Hermes',
  role: 'Data Engineering Intern',
  years: '2023',
  period: 'May – Aug 2023',
  location: 'Pittsburgh',
  blurb: 'An investment manager based in Pittsburgh.',
  did: [
    'Won <strong>first place in the intern hackathon</strong>: my team built a site that scores whether the news about a stock is good or bad. I argued for the problem we should solve.',
    'Worked on the data engineering team’s reports, and learned how a company’s data is stored and kept running.',
  ],
  tools: ['Python', 'SQL', 'Azure Databricks', 'NewsAPI'],
  cloth: '#1d2d4f',
  foil: '#c9ced8',
  theme: { binding: 'Navy cloth, silver foil', theme: 'Pipelines and markets' },
  thickness: 0.46,
});

const pnc = {
  id: 'pnc',
  section: 'work',
  title: 'PNC',
  subtitle: 'Quantitative Analyst, since 2025',
  cloth: '#3e5a66',
  foil: '#e39a5c',
  height: 2.3,
  width: 1.55,
  thickness: 0.5,
  spec: {
    Binding: 'Slate cloth, copper foil',
    Format: '6 × 9 in, sewn',
    Theme: 'Why customers leave, and when',
    Period: 'Aug 2025 – present',
    Location: 'Pittsburgh',
  },
  blocks: () => [
    b(`<h2>Quantitative Analyst</h2><p class="meta">Aug 2025 – present · Pittsburgh</p><p class="lede">I predict how long customers will keep their accounts. Before that, I checked whether the bank’s models were getting things right.</p><p>I’m in the Quantitative Analytics Development Program, which moves you between teams. Mine have been model backtesting, stress testing and, now, marketing growth.</p>`),
    chapter('Predicting when customers leave', 'Marketing growth · current rotation'),
    b(`<p>To know what a customer is worth, marketing has to know how long they’ll stay.</p>`),
    b(`<p>The old model drew a curve through past data. It couldn’t say why the curve had that shape.</p>`),
    b(`<p>I rebuilt it around the customers: each has some chance of leaving, and some are likelier to leave than others. That explains the shape of the curve, and can be tested. I checked the new models against past data, and they’ve been <strong>adopted for checking accounts</strong>. Other account types are planned next.</p>`),
    b(`<p>I also built the agent that runs this work, and helped get recent changes to customer onboarding into the growth forecasts.</p>`),
    chapter('Checking the bank’s models', 'Model monitoring · earlier rotation'),
    b(`<p>A bank has to keep checking its models: did what they predicted actually happen? The answers go into reports.</p>`),
    b(`<p>The vendor tool that made those reports was unreliable, and when a number looked wrong, someone had to find out where it came from.</p>`),
    ...list([
      'I built a replacement that makes <strong>about 10 reports</strong> with fewer people, and presented it to <strong>about 300 people</strong>.',
      'I wrote code that traces a wrong number back to its source. In one round of checks, working with other teams, we found and fixed <strong>21 data problems</strong>.',
    ]),
    chapter('Tools & methods'),
    b(`<h3>Tools</h3>`),
    tags(['Python', 'PySpark', 'SQL', 'Node.js', 'FastAPI', 'GitHub Copilot CLI', 'Microsoft 365 Copilot', 'Jupyter']),
    b(`<h3>Methods</h3>`),
    tags(['Maximum likelihood', 'Shifted beta-geometric', 'Beta discrete Weibull', 'Likelihood-ratio tests', 'Backtesting', 'Customer lifetime value']),
  ],
};

const agents = {
  id: 'agents',
  section: 'agents',
  title: 'Agents',
  subtitle: 'Two I built at PNC',
  cloth: '#c4552d',
  foil: '#f3e6cc',
  height: 2.4,
  width: 1.6,
  thickness: 0.46,
  spec: {
    Binding: 'Clay cloth, cream foil',
    Format: '6 × 9 in, sewn',
    Theme: 'What to give an AI, and what to keep',
    Contents: 'Two agents I built at PNC',
  },
  blocks: () => [
    b(`<h2>Agents</h2><p class="lede">An agent is AI that carries out a task, not just answers a question. I build them for tedious work people already do by hand.</p>`),
    b(`<p>My rule: let the agent search, keep the arithmetic in code I can test, and decide which calls should stay with a person.</p>`),
    chapter('The retention agent', 'PNC · designed and owned'),
    b(`<p>Marketing needs to know how long customers will keep their accounts.</p>`),
    b(`<p>Working that out took <strong>about 20 separate notebooks</strong> of code.</p>`),
    b(`<p>I designed an agent that runs the work. Now it’s <strong>one tool</strong>, with a dashboard people can share. I started it in my terminal, then moved it to Microsoft 365 Copilot so the whole team could use it. Next, it will also estimate what a customer is worth, and track how accurate its forecasts turn out to be.</p>`),
    tags(['GitHub Copilot CLI', 'Microsoft 365 Copilot', 'Python']),
    chapter('The report agent', 'PNC · built'),
    b(`<p>The bank checks its models’ past predictions against what happened, and writes up the results.</p>`),
    b(`<p>Each report needs charts, text and the exact code behind them. The vendor tool that made them was unreliable.</p>`),
    b(`<p>I built a tool where the agent finds the code, and ordinary software makes the charts and text. It covers <strong>about 10 reports</strong>, and they take fewer people to produce.</p>`),
    tags(['Node.js', 'FastAPI', 'GitHub Copilot CLI']),
  ],
};

const airpodMouse = {
  id: 'airpod-mouse',
  section: 'projects',
  title: 'AirPod Mouse',
  subtitle: 'Answer an agent by nodding',
  cloth: '#e9e8e5',
  foil: '#5d6066',
  finish: 'lacquer',
  emblem: 'earbuds',
  height: 2.3,
  width: 1.58,
  thickness: 0.4,
  spec: {
    Binding: 'White lacquer, graphite foil',
    Format: '6 × 9 in, sewn',
    Theme: 'Head motion as an input for agents',
    Needs: 'A Mac and AirPods with motion sensors',
    Status: 'Working prototype, 2026',
  },
  blocks: () => [
    b(`<h2>AirPod Mouse</h2><p class="lede">Answer an AI by nodding.</p>`),
    b(`<p>AI coding assistants like Claude Code work on their own, but stop to ask before doing something important.</p>`),
    b(`<p>If you’ve walked away from the keyboard, they just wait.</p>`),
    b(`<p>AirPods already know how your head moves. So they read you the question, you nod or shake your head, and the work carries on. It’s a working prototype.</p>`),
    chapter('Four signals'),
    b(`<div class="entry"><p><strong>Nod</strong></p><p>Yes, or the first option.</p></div>`),
    b(`<div class="entry"><p><strong>Shake</strong></p><p>No, or the second.</p></div>`),
    b(`<div class="entry"><p><strong>Tilt left</strong></p><p>The third.</p></div>`),
    b(`<div class="entry"><p><strong>Tilt right</strong></p><p>The fourth.</p></div>`),
    b(`<p>Claude Code’s questions have two to four options, so four signals cover them. It learns your movements once, in 45 seconds.</p>`),
    chapter('How it works'),
    ...list([
      'A small Mac app reads your head motion from the AirPods.',
      'A program works out which of the four signals you made.',
      'Your answer goes back to Claude Code.',
      'If it’s unclear, it asks once more. If it’s still unclear, the question appears on screen as usual.',
    ]),
    b(`<p>You can also watch a 3D head on the Mac copy yours.</p>`),
    chapter('Bigger questions'),
    b(`<p>“What should I do this afternoon?” has more than four answers.</p>`),
    b(`<p>So it plays Twenty Questions. Claude lists the possible answers, and the program asks whichever question narrows them down most. One misread nod usually costs an extra question, not a wrong answer.</p>`),
    b(`<p>In a simulation with 12 possible answers and one signal in five misread, it was <strong>right 98% of the time, after about five questions</strong>. With only yes and no, it took about 14. Four options take longer to hear, though, so they save time only when you can see them on a screen.</p>`),
    tags(['Python', 'Swift', 'Claude Code hooks', 'Claude API', 'Bayesian inference', 'JavaScript']),
  ],
};

const letsMeet = {
  id: 'lets-meet',
  section: 'projects',
  title: 'Let’s Meet',
  subtitle: 'A time that works for everyone',
  cloth: '#0b7f52',
  foil: '#f4efe2',
  emblem: 'grid',
  height: 2.3,
  width: 1.58,
  thickness: 0.4,
  spec: {
    Binding: 'Green cloth, white foil',
    Format: '6 × 9 in, sewn',
    Theme: 'Finding a time with friends',
    Needs: 'A phone and a group chat',
    Status: 'Live, 2026',
  },
  blocks: () => [
    b(`<h2>Let’s Meet</h2><p class="lede">A simpler when2meet for friends, built for phones. Send one link, and see when everyone is free.</p>`),
    b(`<p>There are no accounts and nothing to install. <a href="https://lets-meet-wine.vercel.app" target="_blank" rel="noopener">Plan something</a>.</p>`),
    chapter('Three steps'),
    b(`<div class="entry"><p><strong>Ask</strong></p><p>Name the plan, tap the dates that could work, and send the link.</p></div>`),
    b(`<div class="entry"><p><strong>Paint</strong></p><p>Everyone types their name and drags over the times they’re free.</p></div>`),
    b(`<div class="entry"><p><strong>Meet</strong></p><p>The page shows the best time, and who can make it.</p></div>`),
    b(`<p>It works for a dinner, where you need a day and a time, or for a trip, where you only need the days.</p>`),
    chapter('Painting'),
    ...list([
      'There are two brushes: <strong>Free</strong> and <strong>If needed</strong>. Anything left blank means you can’t.',
      'Drag across several days at once. Start on a time you’ve already marked, and the same stroke clears it.',
      'On a phone, a finger on the grid paints. There’s room on both sides for a thumb to scroll.',
      'Answers save as you go. If the connection drops, it keeps trying while the page is open.',
    ]),
    chapter('What “best” means'),
    b(`<p>The best time is the one the most people can make <strong>from start to finish</strong>. For a two-hour dinner, being free for the first half hour doesn’t count.</p>`),
    ...list([
      'Ties go to the time with the fewest “if needed” answers, then to the longest opening, then to the soonest.',
      'It also names who can’t come, and offers up to two other times.',
      'Tap any square to see who is free then.',
    ]),
    chapter('Small things'),
    ...list([
      'The link’s preview in a group chat is a picture of the possible days. Once there’s a best time, a new preview shows that instead.',
      'Whoever made the plan can add days later. People who already answered are asked only about the new ones, and until they reply they count as “no reply”, not “can’t”.',
      'If you’re in another time zone, your own time appears in brackets beside the plan’s.',
      'An evening can run until 2 AM and still belong to the day it started.',
    ]),
    chapter('How it’s built'),
    ...list([
      'A Next.js app on Vercel, with a Postgres database.',
      'Each half hour is stored as a single number, the day and the time together.',
      'The link is the only key. It’s random and hidden from search engines, but anyone who has it can answer, or change an answer. That suits friends, not secrets.',
    ]),
    tags(['Next.js', 'React', 'TypeScript', 'Postgres', 'Vercel']),
  ],
};

const lexicon = {
  id: 'lexicon',
  section: 'projects',
  title: 'Lexicon',
  subtitle: 'Save an idea, then explain it back',
  cloth: '#1d1d20',
  foil: '#e9e8e5',
  finish: 'lacquer',
  emblem: 'recall',
  height: 2.36,
  width: 1.58,
  thickness: 0.44,
  spec: {
    Binding: 'Black lacquer, white foil',
    Format: '6 × 9 in, sewn',
    Theme: 'Remembering what I read',
    Needs: 'A phone or a browser',
    Status: 'In use, 2026',
  },
  blocks: () => [
    b(`<h2>Lexicon</h2><p class="lede">Save an idea, then explain it back.</p>`),
    b(`<p>Saving an idea doesn’t teach it to you. Recalling it does.</p>`),
    b(`<p>So Lexicon keeps the ideas, quotes and words I want to remember, and later asks me to explain them. I built it for my phone.</p>`),
    b(`<p>You can <a href="${LEXICON_APP}" target="_blank" rel="noopener">try the demo</a> without signing up. It gives you your own copy of some sample ideas for a week.</p>`),
    chapter('A review'),
    ...list([
      'Lexicon picks five ideas, starting with the ones that have waited longest.',
      'It shows only the title of each. You say what you remember.',
      'Then it shows your note, and you mark whether you got it.',
    ]),
    b(`<p>A new idea comes up the next day. Each time you get it right, the wait grows: 4 days, then 7, 14 and 30. Miss it, and it’s back in 2.</p>`),
    b(`<p>If you answer aloud, AI can grade you against your own note. You can overrule it.</p>`),
    chapter('Saving something'),
    b(`<p>You say where it’s from, then the line: “From Impro by Keith Johnstone. Quote…”</p>`),
    b(`<p>A single AI call writes it down, finds the source and links it to other ideas about the same thing. It keeps your words, minus the ums.</p>`),
    b(`<p>Plain rules, not the AI, decide when to stop and ask you. It asks before adding a new book, or when it isn’t sure which one you meant.</p>`),
    b(`<p>A single word needs no AI to define it. Lexicon looks it up in a dictionary.</p>`),
    chapter('Where it all goes'),
    b(`<p>Onto a map, where you can see which ideas are linked. And onto this shelf: Field Notes, Commonplace, A Private Lexicon and the books I’m reading are all printed from it. Anything I mark private stays off.</p>`),
    chapter('Thinking aloud'),
    b(`<p>Lexicon also has short speaking games, based on Keith Johnstone’s <em>Impro</em>. They’re practice at answering before you can second-guess yourself. <a href="${LEXICON_APP}/play" target="_blank" rel="noopener">Play one</a>.</p>`),
    tags(['Next.js', 'TypeScript', 'Turso', 'Gemini', 'Vercel']),
  ],
};

const projects = {
  id: 'projects',
  section: 'projects',
  title: 'Projects',
  subtitle: 'Things I built',
  cloth: '#2f4a3a',
  foil: '#d9b871',
  height: 2.5,
  width: 1.65,
  thickness: 0.55,
  spec: { Binding: 'Forest cloth, gold foil', Format: '6.5 × 9.5 in, sewn', Theme: 'Attention and markets' },
  blocks: () => [
    b(`<h2>Projects</h2><p class="lede">A tool for watching less YouTube, two experiments with the stock market, and the site you’re on.</p>`),
    chapter('Alec Tube', '2026'),
    b(`<p>YouTube is good at keeping you there. Alec Tube gives you five videos a day, from channels you choose, and then stops. You can have three unfinished at once. To start a fourth, finish one or drop one.</p>`),
    ...list([
      'Remembers your place in every video, on all your devices, with no account.',
      'Share a link and someone else starts with your channels.',
    ]),
    b(`<p>The idea comes from Tristan Hume’s YouTube tier list and Andrej Karpathy’s TristanTube. <a href="https://alec-tube.vercel.app" target="_blank" rel="noopener">Watch something</a>.</p>`),
    tags(['JavaScript', 'YouTube', 'Vercel']),
    chapter('Grouping stocks that move alike', 'August 2024'),
    b(`<p>I built this by following a YouTube tutorial. It sorts S&amp;P 500 stocks into groups that behave alike, then picks the mix that would have had the best return for its risk. That’s on past prices, which is not a promise about future ones.</p>`),
    tags(['K-Means', 'Fama-French factors', 'Python', 'scikit-learn', 'Pandas', 'NumPy', 'PyPortfolioOpt', 'Matplotlib']),
    chapter('Is the news good for this stock?', 'July 2023'),
    b(`<p>This site reads the news about a stock and scores how good or bad it sounds. My team built it for the Federated Hermes intern hackathon, and it took <strong>first place</strong>.</p>`),
    tags(['Python', 'Streamlit', 'NewsAPI']),
    chapter('This bookshelf', '2026'),
    b(`<p>The site you’re reading: a corner of my room, in 3-D. The cloth, foil, wood and leaves are all made in code. It replaced a Windows 95 desktop that had Minesweeper.</p>`),
    tags(['Three.js', 'JavaScript', 'CSS']),
  ],
};

/* ---------- The two favorites, dressed like the paperbacks ---------- */

const favorite = ({ id, title, author, cover, cloth, foil, height, width, thickness, spec, opening }) => ({
  id, section: 'favorites', title, subtitle: author, byline: author, cover, cloth, foil, height, width, thickness,
  finish: 'jacket',
  press: 'One of my favorite books ever',
  spec: { Author: author, ...spec, Shelf: 'My favorite books ever' },
  blocks: () => [
    b(`<h2>${esc(title)}</h2><p class="lede">${esc(author)}</p><p>One of my favorite books ever.</p>`),
    b(`<h3>How it opens</h3>`),
    b(`<figure class="quote"><blockquote>${esc(opening)}</blockquote></figure>`),
  ],
});
const FAVORITES = [
  favorite({
    id: 'anna-karenina', title: 'Anna Karenina', author: 'Leo Tolstoy', cover: 'violets',
    cloth: '#4d2f52', foil: '#f1e6d2', height: 2.62, width: 1.74, thickness: 0.74,
    spec: { Cover: 'Violets on plum', Published: '1878', Translated: 'From the Russian' },
    opening: 'Happy families are all alike; every unhappy family is unhappy in its own way.',
  }),
  favorite({
    id: 'infinite-jest', title: 'Infinite Jest', author: 'David Foster Wallace', cover: 'sky',
    cloth: '#4f93cc', foil: '#10203c', height: 2.8, width: 1.84, thickness: 0.92,
    spec: { Cover: 'Blue sky, white clouds', Published: '1996' },
    opening: 'I am seated in an office, surrounded by heads and bodies.',
  }),
];

export const STATIC_BOOKS = [about, agents, pnc, avanade, federated, letsMeet, airpodMouse, lexicon, projects, ...FAVORITES];

/* ---------- The paperbacks from home, for company ---------- */

const home = (title, byline, cloth, foil, thickness, height, width, sans) => ({
  id: `home-${title}`, section: 'library', title, byline, cloth, foil, thickness, height, width, sans, finish: 'jacket',
});
export const LIBRARY = [
  [
    home('Superforecasting', 'Tetlock & Gardner', '#e8e2d2', '#b3642a', 0.27, 2.12, 1.42, true),
    home('A Briefer History of Time', 'Hawking & Mlodinow', '#17181c', '#eceae4', 0.2, 2.42, 1.6, true),
    home('Tuesdays with Morrie', 'Mitch Albom', '#c9883b', '#2c1a10', 0.18, 1.92, 1.3),
    home('Cicero', 'Anthony Everitt', '#2b1f2e', '#d9b98a', 0.33, 2.1, 1.4),
    home('Ego Is the Enemy', 'Ryan Holiday', '#1f3f63', '#f1efe8', 0.25, 2.0, 1.36, true),
    home('A Calendar of Wisdom', 'Leo Tolstoy', '#4f9c9a', '#1f2a2c', 0.36, 2.25, 1.42),
  ],
  [
    home('Shakespeare: The Invention of the Human', 'Harold Bloom', '#b9ad99', '#5a231c', 0.46, 2.28, 1.52),
    home('The Laws of Human Nature', 'Robert Greene', '#b5171c', '#f3ece0', 0.6, 2.36, 1.6),
    home('Napoleon: A Life', 'Andrew Roberts', '#1c1517', '#e6d3b0', 0.56, 2.2, 1.46),
  ],
];

/** The same book, whoever typed the title. */
export const sameBook = (a, z) => a.title.trim().toLowerCase() === z.title.trim().toLowerCase();

/* ---------- Built from Lexicon ---------- */

const READ_CLOTHS = [
  ['#7a2e2e', '#e8cf95'], ['#3b3f6b', '#d9b871'], ['#5b6b3a', '#efe3c2'], ['#8c6a2c', '#1f1a12'],
  ['#2c5a63', '#e7c38a'], ['#6b3a5b', '#e8d3b0'], ['#4a4a4a', '#d6a15a'], ['#a0712f', '#2a1d10'],
  ['#2e3f2f', '#cdb27a'], ['#874a2b', '#f0dcbc'],
];

function hash(text) {
  let h = 2166136261;
  for (const ch of text) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return h >>> 0;
}

const thick = (count, min, max, per) => Math.min(max, min + count * per);

export function liveBooks(feed) {
  const books = [];
  const updated = feed ? `Updated ${fmtDate(feed.updatedAt)}` : 'Waiting on Lexicon';

  const learning = feed?.learning ?? [];
  const byTopic = new Map();
  for (const idea of learning) {
    const topic = idea.topics[0] ?? 'Unfiled';
    if (!byTopic.has(topic)) byTopic.set(topic, []);
    byTopic.get(topic).push(idea);
  }
  books.push({
    id: 'field-notes',
    section: 'notebooks',
    title: 'Field Notes',
    subtitle: 'What I’m learning',
    cloth: '#22379a',
    foil: '#d08a54',
    height: 2.55,
    width: 1.7,
    thickness: thick(learning.length, 0.42, 0.78, 0.012),
    live: true,
    spec: {
      Binding: 'Ultramarine cloth, copper foil',
      Format: '6.5 × 9.5 in, sewn',
      Theme: (feed?.stats.topics ?? []).slice(0, 4).map((t) => t.name).join(', ') || 'Everything',
      Entries: String(learning.length),
      Printed: updated,
    },
    blocks: () => [
      b(`<h2>Field Notes</h2><p class="lede">The newest ideas I’ve saved in Lexicon, mostly as I said them out loud. Some stay close to the author’s wording, so check the source underneath. The dots show how well each one has stuck.</p>`),
      ...(learning.length ? [] : [empty(feed)]),
      ...[...byTopic.entries()].flatMap(([topic, ideas]) => [
        chapter(topic),
        ...ideas.map((idea) =>
          b(`<div class="note"><h4>${esc(idea.title)}</h4><p>${esc(idea.note)}</p><p class="note-meta">${dots(idea.box)}${idea.source ? ` · from <em>${esc(idea.source.title)}</em>` : ''} · ${fmtDate(idea.addedAt)}</p></div>`),
        ),
      ]),
    ],
  });

  const quotes = feed?.quotes ?? [];
  books.push({
    id: 'quotes',
    section: 'notebooks',
    title: 'Commonplace',
    subtitle: 'Favorite quotes',
    cloth: '#6e1f2a',
    foil: '#e2c27d',
    height: 2.35,
    width: 1.55,
    thickness: thick(quotes.length, 0.36, 0.7, 0.012),
    live: true,
    spec: { Binding: 'Oxblood cloth, gold foil', Format: '6 × 9 in, sewn', Theme: 'Lines worth keeping', Entries: String(quotes.length), Printed: updated },
    blocks: () => [
      b(`<h2>Commonplace</h2><p class="lede">Lines I wanted to keep, saved in Lexicon as I read or listened.</p>`),
      ...(quotes.length ? [] : [empty(feed)]),
      ...quotes.map((q) =>
        b(`<figure class="quote"><blockquote>${esc(q.quote)}</blockquote><figcaption>${q.source ? `${esc(q.source.author ?? '')}${q.source.author ? ', ' : ''}<em>${esc(q.source.title)}</em>` : esc(q.title)}</figcaption></figure>`),
      ),
    ],
  });

  const words = feed?.words ?? [];
  books.push({
    id: 'words',
    section: 'notebooks',
    title: 'A Private Lexicon',
    subtitle: 'Favorite words',
    cloth: '#c08d2a',
    foil: '#1d1a14',
    height: 2.2,
    width: 1.5,
    thickness: thick(words.length, 0.34, 0.66, 0.008),
    live: true,
    spec: { Binding: 'Ochre cloth, black foil', Format: '5.5 × 8.5 in, sewn', Theme: 'Words I looked up and kept', Entries: String(words.length), Printed: updated },
    blocks: () => [
      b(`<h2>A Private Lexicon</h2><p class="lede">Words I looked up, liked, and am trying to use.</p>`),
      ...(words.length ? [] : [empty(feed)]),
      ...words
        .slice()
        .sort((a, z) => a.word.localeCompare(z.word))
        .map((w) =>
          b(`<div class="entry"><p><strong>${esc(w.word)}</strong>${w.partOfSpeech ? ` <em>${esc(w.partOfSpeech)}</em>` : ''}</p><p>${esc(w.meaning)}</p>${w.example ? `<p class="example">“${esc(w.example)}”</p>` : ''}</div>`),
        ),
    ],
  });

  for (const book of feed?.books ?? []) {
    const [cloth, foil] = READ_CLOTHS[hash(book.title) % READ_CLOTHS.length];
    const h = hash(book.title + (book.author ?? ''));
    const mine = LIBRARY.flat().find((p) => sameBook(p, book)); // if I own it, it looks like my copy
    books.push({
      id: `book-${book.id}`,
      section: book.status === 'reading' ? 'reading' : 'read',
      title: book.title,
      subtitle: book.author ?? '',
      byline: book.author ?? '',
      cloth,
      foil,
      height: 2.05 + (h % 7) * 0.07,
      width: 1.4 + (h % 5) * 0.06,
      thickness: thick(book.notes, 0.26, 0.6, 0.03),
      ...(mine && { cloth: mine.cloth, foil: mine.foil, height: mine.height, width: mine.width, thickness: mine.thickness, sans: mine.sans, finish: mine.finish }),
      ribbon: book.status === 'reading',
      live: true,
      spec: {
        Author: book.author ?? 'Unknown',
        Status: book.status === 'reading' ? 'Reading now' : 'Finished',
        Notes: `${book.notes} in Lexicon`,
        'Last note': fmtDate(book.lastAddedAt),
      },
      blocks: () => [
        b(`<h2>${esc(book.title)}</h2>${book.author ? `<p class="lede">${esc(book.author)}</p>` : ''}<p class="meta">${book.status === 'reading' ? 'Reading now' : 'Finished'}</p>`),
        b(`<p class="meta">My notes from this book, as saved in Lexicon.</p>`),
        ...(book.highlights.length ? [] : [b(`<p class="meta">No notes yet.</p>`)]),
        ...book.highlights.map((n) =>
          n.quote
            ? b(`<figure class="quote"><blockquote>${esc(n.text)}</blockquote><figcaption>${esc(n.title)}</figcaption></figure>`)
            : b(`<div class="note"><h4>${esc(n.title)}</h4><p>${esc(n.text)}</p></div>`),
        ),
      ],
    });
  }
  return books;
}

function dots(box) {
  const filled = Math.max(1, Math.min(5, box || 1));
  return `<span class="dots" aria-label="Recall strength ${filled} of 5">${'●'.repeat(filled)}${'○'.repeat(5 - filled)}</span>`;
}

function empty(feed) {
  return b(
    feed
      ? `<p class="meta">Nothing here yet. It fills in as I save things in Lexicon.</p>`
      : `<p class="meta">Lexicon didn’t answer just now, so these pages are blank. Try again in a minute.</p>`,
  );
}
