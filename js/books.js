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
    b(`<h2>Hello.</h2><p class="lede">I’m Alec Conti, a quantitative analyst at PNC in Pittsburgh. I model how long customers will keep their accounts, and I build agents that take over the tedious parts of the work.</p>`),
    b(`<p>What I’ve learned from doing both is what to give the agent. It’s good at finding things, like the model code behind a chart in a report. I don’t trust it with the numbers. So I let it search, and keep the arithmetic in code I can test.</p>`),
    b(`<p>Outside work I built <a href="${LEXICON_APP}" target="_blank" rel="noopener">Lexicon</a>, because saving an idea doesn’t teach it to you. Recalling it does. Lexicon shows me the title of something I saved and waits for me to explain it.</p>`),
    chapter('Where to start'),
    ...list([
      '<strong>Agents</strong>, for what I’ve handed over and what I haven’t.',
      '<strong>PNC</strong>, for the statistics.',
      '<strong>AirPod Mouse</strong>, for answering Claude Code by nodding.',
      '<strong>The notebooks</strong>, for what I’m reading. They come straight from Lexicon, so they include the words I had to look up.',
    ]),
    chapter('Pennsylvania State University', 'B.S. Computer Science, minor in Mathematics · May 2025'),
    b(`<p>The courses closest to what I do now are Statistical Inference, Probability Theory and Mathematics of Machine Learning. The retention models in the PNC book are fit by maximum likelihood and compared with likelihood-ratio tests, which is Statistical Inference applied to checking accounts.</p>`),
    b(`<p>I also took Mathematics of Finance, Game Theory, and Data Structures &amp; Algorithms.</p>`),
    chapter('What I can use'),
    b(`<p>Everything in the first two lists was used for something on this shelf.</p>`),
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
    'Tuned the prompts for a language model that sorts service requests into categories. I compared giving it one example with giving it several, and tried different sampling settings (temperature, top-p).',
  ],
  tools: ['Prompt design', 'Few-shot evaluation', 'LLM classification'],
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
    'Won <strong>first place in the intern hackathon</strong>: argued for the problem our team should solve, then built a site that scores the news about a stock, with Python and NewsAPI. It’s in the Projects book.',
    'Worked on the data engineering team’s reports in Python and SQL on Azure Databricks, and learned how a lakehouse and a warehouse run in production.',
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
    b(`<h2>Quantitative Analyst</h2><p class="meta">Aug 2025 – present · Pittsburgh</p><p class="lede">I’m in PNC’s Quantitative Analytics Development Program, which moves you between teams. Mine have been model backtesting, stress testing and, now, marketing growth.</p>`),
    chapter('Marketing growth', 'Current rotation'),
    ...list([
      'Rebuilt the retention model behind marketing’s estimates of customer lifetime value. The old one fit a curve to past retention by least squares. The new ones (shifted beta-geometric and beta discrete Weibull, fit by <strong>maximum likelihood</strong>) start from the customers: each has some chance of leaving, and the chances differ. So there’s a reason for the shape of the curve, and a way to test it.',
      'Checked the new models with likelihood-ratio tests and backtests. They’ve been adopted for checking accounts, and the other asset classes are planned for the next budget cycle.',
      'Designed and own an agent that runs the retention workflow for retail deposit products. It replaced <strong>about 20 Jupyter notebooks</strong> with one tool and a dashboard people can share. The Agents book has more on it.',
      'Worked with product strategy leaders to get recent changes to onboarding into the growth forecasts, after exploring and testing them in the data.',
      'In progress: extending the agent to measure customer and residual lifetime value, and to keep track of how accurate its forecasts turn out to be.',
    ]),
    chapter('Model monitoring'),
    ...list([
      'Built a tool that regenerates the charts and text of <strong>about 10 backtesting reports</strong>, with an agent that finds the model code behind each one. It replaced an unreliable vendor tool, and the reports now take fewer people to produce. I presented it to <strong>about 300 people</strong> at a lunch-and-learn.',
      'Wrote Python and PySpark workflows that reproduce monitoring reports and trace a wrong number back through the systems it came from. In one monitoring run, working with model owners and data teams, we found and fixed <strong>21 data-quality issues</strong>.',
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
  subtitle: 'What I’ve handed over, and what I haven’t',
  cloth: '#c4552d',
  foil: '#f3e6cc',
  height: 2.4,
  width: 1.6,
  thickness: 0.46,
  spec: {
    Binding: 'Clay cloth, cream foil',
    Format: '6 × 9 in, sewn',
    Theme: 'Tool use, orchestration, human approval',
    Contents: 'Two agents at PNC, a head-nod channel for Claude Code, and a model kept on a short leash',
  },
  blocks: () => [
    b(`<h2>Agents</h2><p class="lede">I build agents for work people already do by hand. The part worth thinking about is what not to give them: which calls should stay with a person, and which with plain code.</p>`),
    chapter('The retention agent', 'PNC · designed and owned'),
    b(`<p>Runs marketing’s retention modeling workflow for retail deposit products. It replaced <strong>about 20 Jupyter notebooks</strong> with one tool and a shareable dashboard.</p>`),
    ...list([
      'Prototyped in GitHub Copilot CLI, then moved to Microsoft 365 Copilot so the whole team could use it.',
      'The models it runs are described in the PNC book.',
    ]),
    tags(['GitHub Copilot CLI', 'Microsoft 365 Copilot', 'Python']),
    chapter('The documentation agent', 'PNC · built'),
    b(`<p>A backtesting report needs charts, text, and the exact model code behind them. The agent only does the search: it finds the code. The tool around it regenerates the charts and text for <strong>about 10 reports</strong>.</p>`),
    b(`<p>It replaced an unreliable vendor tool, and the reports now take fewer people to produce.</p>`),
    tags(['Node.js', 'FastAPI', 'GitHub Copilot CLI']),
    chapter('AirPod Mouse', 'Personal · working prototype'),
    b(`<p>Claude Code asks permission, your AirPods read the question aloud, and you nod or shake your head. It has its own book on this shelf.</p>`),
    tags(['Claude Code hooks', 'Claude API', 'Python', 'Swift']),
    chapter('Lexicon’s capture', 'Personal · live'),
    b(`<p>Not an agent, on purpose. You say a quote or an idea out loud, and one model call transcribes it, finds the source, splits it into notes and links them to what is already there.</p>`),
    ...list([
      'Plain rules, not the model, decide when to stop and ask. It asks before creating a source, or when the model is guessing.',
      'The model is told not to paraphrase. Undo takes back everything it just saved.',
      'If one model is slow or fails, the next one starts beside it, and there is a daily cap on calls.',
    ]),
    tags(['TypeScript', 'Gemini', 'Next.js']),
    chapter('What I’ve learned'),
    ...list([
      '<strong>Give the agent the search and keep the arithmetic in code you can test.</strong> The documentation agent finds the code. The tool around it draws the charts.',
      '<strong>Ask only when the answer changes what happens next.</strong> Lexicon files a quote from a book it knows without asking. It asks before adding a new book.',
      '<strong>Prototype where you work, then ship where the team already is.</strong> The retention agent began in my terminal and ended up in Microsoft 365 Copilot.',
      '<strong>When a signal is unsure, don’t guess.</strong> If AirPod Mouse can’t read a nod, it asks once more, then hands the question back to the screen.',
    ]),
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
    b(`<h2>AirPod Mouse</h2><p class="lede">AirPods already know how your head moves. That is enough to answer an agent.</p>`),
    b(`<p>A mouse points at things on a screen. Agents mostly don’t need pointing. They need a yes, a no, or one of a few choices, and they need it while you are away from the keyboard. Here the AirPods read the question aloud and you answer with your head.</p>`),
    chapter('Four signals'),
    b(`<div class="entry"><p><strong>Nod</strong></p><p>Yes, or the first option.</p></div>`),
    b(`<div class="entry"><p><strong>Shake</strong></p><p>No, or the second.</p></div>`),
    b(`<div class="entry"><p><strong>Tilt left</strong></p><p>The third.</p></div>`),
    b(`<div class="entry"><p><strong>Tilt right</strong></p><p>The fourth.</p></div>`),
    b(`<p>Claude Code’s own questions come with two to four options, so four gestures cover them. Calibration takes 45 seconds, once.</p>`),
    chapter('How it works'),
    ...list([
      'A small Swift app streams head motion from the AirPods, up to 50 times a second.',
      'Python tells the four gestures apart, using your own calibration.',
      'Hooks in Claude Code send permission prompts and multiple-choice questions to your ears, and bring the answer back.',
      'If a read is unclear, it asks once more. If it’s still unclear, the normal prompt appears on screen. It never blocks the agent.',
    ]),
    chapter('The decision model'),
    b(`<p>Four gestures can’t answer “what should I do this afternoon?” in one go. So a decision model turns a complex question into a series of simple ones. Claude drafts the possible answers, and a Bayesian engine picks whichever question will narrow them most.</p>`),
    b(`<p>Each answer counts as evidence, not fact, so a misread usually costs another question, not a wrong result. In simulation, choosing among 12 options with gestures read right 80% of the time:</p>`),
    ...list([
      'Yes or no only: 93.1% correct, after 13.6 answers on average.',
      'Four signals: <strong>98.0% correct, after 4.8</strong>.',
    ]),
    b(`<p>The catch is that four options take longer to hear than one question. By my estimate, if everything is read aloud, the two take about the same time. Four signals win when the options are already on a screen you can see.</p>`),
    chapter('Seeing it'),
    b(`<p>A visualizer on the Mac shows a 3D head copying yours, the gesture it detected, and live graphs of the motion. Camera frames are neither saved nor sent anywhere.</p>`),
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
  spec: { Binding: 'Forest cloth, gold foil', Format: '6.5 × 9.5 in, sewn', Theme: 'Memory, attention and markets' },
  blocks: () => [
    b(`<h2>Projects</h2><p class="lede">A tool for remembering more, a tool for watching less YouTube, two experiments with the stock market, and the site you’re on.</p>`),
    chapter('Lexicon', '2026'),
    b(`<p>Saving an idea doesn’t teach it to you. Recalling it does. So Lexicon brings back five ideas at a time, shows only the title of each, and waits for you to explain it. The ones you get right come back less and less often.</p>`),
    b(`<p>To save a quote from a book, you say where it’s from, read it aloud, and Lexicon files it. Ideas about the same thing are linked, and you can see the links on a map.</p>`),
    b(`<p>It’s the source of the notebooks on this shelf. <a href="${LEXICON_APP}" target="_blank" rel="noopener">Try the demo</a>.</p>`),
    tags(['Next.js', 'TypeScript', 'Turso', 'Gemini', 'Vercel']),
    chapter('Alec Tube', '2026'),
    b(`<p>YouTube without the pull. Five good videos a day, from channels you choose, and at most three on the go. To start a fourth, finish one or drop one.</p>`),
    ...list([
      'Picks come only from your channels, sorted by topic. New ones arrive tomorrow.',
      'Remembers your place in every video, and syncs between devices with no account.',
      'Share a link and someone else starts with your channels, then makes the list their own.',
    ]),
    b(`<p>The idea comes from Tristan Hume’s YouTube tier list and Andrej Karpathy’s TristanTube. <a href="https://alec-tube.vercel.app" target="_blank" rel="noopener">Watch something</a>.</p>`),
    tags(['JavaScript', 'YouTube', 'Vercel']),
    chapter('Unsupervised stock trading strategy', 'August 2024'),
    b(`<p>I built this by following a YouTube tutorial. It groups S&amp;P 500 stocks that behave alike, then builds portfolios from the groups. K-Means does the grouping, on technical indicators and Fama-French factor exposures. The weights are the ones with the highest Sharpe ratio on past prices, which is not a promise about future ones.</p>`),
    tags(['Python', 'scikit-learn', 'Pandas', 'NumPy', 'PyPortfolioOpt', 'Matplotlib']),
    chapter('Stock sentiment analysis site', 'July 2023'),
    b(`<p>Scores how the news is talking about a stock. The articles come from NewsAPI and the interface is Streamlit. My team built it for the Federated Hermes intern hackathon, and it took first place.</p>`),
    tags(['Python', 'Streamlit', 'NewsAPI']),
    chapter('This bookshelf', '2026'),
    b(`<p>The site you’re reading: a corner of my room, rebuilt in Three.js. The cloth, foil, wood and leaves are all made in code, and the notebooks are fed live from Lexicon. It replaced a Windows 95 desktop that had Minesweeper.</p>`),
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

export const STATIC_BOOKS = [about, agents, pnc, avanade, federated, letsMeet, airpodMouse, projects, ...FAVORITES];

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
    spineTitle: 'Lexicon',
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
