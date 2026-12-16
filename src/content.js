// Every word on the page. Nothing is hardcoded in markup.

export const person = {
  name: 'Neeti Kurulkar',
  first: 'Neeti',
  last: 'Kurulkar',
  line: 'Spending my masters trying to build (and break) AI models.',
  where: 'MSc Artificial Intelligence · Plaksha University',
  email: 'neetikurulkar@gmail.com',
  github: 'https://github.com/neeti-kurulkar',
  linkedin: 'https://www.linkedin.com/in/neeti-kurulkar/',
}

export const education = [
  {
    school: 'Plaksha University',
    degree: 'MSc Artificial Intelligence',
    period: '2026 — 2027',
    detail: '',
  },
  {
    school: 'Savitribai Phule Pune University',
    degree: 'B.E. Computer Engineering',
    period: '2022 — 2026',
    detail: 'CGPA 9.3 / 10',
  },
]

export const internships = [
  {
    role: 'Software Engineering Intern',
    company: 'Out of the Blue Pvt. Ltd.',
    period: '2025 — 2026',
    detail: 'Pune',
    points: [
      'Revenue intelligence for a B2B eCommerce observability platform: ad spend attribution, ROAS optimisation, conversion funnel analytics.',
      'Built and tested the platform\'s MCP gateway, which gives LLM agents read-only, tenant-scoped access to 46 ecommerce metrics in BigQuery, and the Grafana dashboard that watches it.',
    ],
  },
  {
    role: 'Software Developer Intern',
    company: 'Plural Technology Pvt. Ltd.',
    period: '2024 — 2025',
    detail: 'Pune',
    points: [
      'An AI-powered 3D virtual assistant with facial and speech recognition, in TensorFlow/Keras and FastAPI with custom multilingual models.',
      'Its front end in React, Three.js and Blender for real-time interaction.',
    ],
  },
]

/* The four in the spotlight. Each carries the figures that matter, so a panel
   can be read without opening anything. */
export const projects = [
  {
    id: 'parcferme',
    name: 'Parc Fermé: F1 race strategy',
    year: '2026',
    tags: ['Agents', 'Simulation'],
    readings: [
      { k: 'lap-time error, lap 10 on', v: '0.66–0.71 s' },
      { k: 'red-team attacks blocked', v: '65 of 70' },
      { k: 'rules retrieval recall@5', v: '0.88' },
      { k: '2025 races, eligibility checks', v: '24 of 24' },
    ],
    blurb:
      'A two-person F1 strategy system. My half is the Pit Wall Replay: it replays real 2022–2025 dry races lap by lap and judges each pit call using only what was known at that lap.',
    detail:
      'My teammate built a physics-based simulated 2026 World; I built the real-race side end to end. A FastF1 data pipeline, a Monte Carlo what-if simulator (500 runs per decision) that grades each call as good, a mistake, unlucky, lucky or too close to call, a dashboard in React and Three.js, FIA-regulation retrieval with citations checked in code, and a local agent behind a five-tool MCP server. Every read takes a cut, and 74 leak tests scramble everything after it and check the answer does not change. On the 2022–2024 build races the simulator\'s lap-time error is 0.66 s at lap 10 and 0.71 s at lap 15, but 5.5 s at lap 5, where a few races dominate and I have not found why. A guard requires every number the agent says to come from the simulator or a cited passage. It blocked 65 of 70 red-team cases, but the model was scripted to comply and an AI drafted the cases, so that tests the code, not a real model. The five misses are claims the guard cannot judge, like a planted figure repeated with a valid citation. On the 2025 holdout, frozen first, race eligibility matched my expectations for 24 of 24 races; strategy accuracy on 2025 was not measured. Of the 19 gate targets, 17 were met. Retrieval nDCG@10 (0.761 against 0.8) and local time to first token (2.09 s against 1.5 s) were missed.',
    writeup: {
      built: [
        "The real-race half of a two-person F1 system. My teammate built a physics-based simulated 2026 World.",
        "A FastF1 data pipeline and a Monte Carlo what-if simulator: 500 runs per decision, grading each pit call as good, a mistake, unlucky, lucky or too close to call.",
        "A dashboard in React and Three.js.",
        "FIA-regulation retrieval with citations checked in code, and a local agent behind a five-tool MCP server.",
        "Leak tests: every read takes a cut, and 74 tests scramble everything after it and check the answer does not change.",
        "A guard that requires every number the agent says to come from the simulator or a cited passage.",
      ],
      found: [
        "Lap-time error on the 2022–2024 build races: 0.66 s at lap 10 and 0.71 s at lap 15.",
        "The guard blocked 65 of 70 red-team cases.",
        "On the 2025 holdout, frozen first, race eligibility matched my expectations for 24 of 24 races.",
        "17 of the 19 gate targets were met.",
      ],
      limits: [
        "At lap 5 the lap-time error is 5.5 s, where a few races dominate, and I have not found why.",
        "The red-team model was scripted to comply, and an AI drafted the cases, so the 65 of 70 result tests the guard's code rather than a real model.",
        "The five misses are claims the guard cannot judge, like a planted figure repeated with a valid citation.",
        "Strategy accuracy on 2025 was not measured.",
        "Missed targets: retrieval nDCG@10 (0.761 against 0.8) and local time to first token (2.09 s against 1.5 s).",
      ],
    },
    stack: ['Python', 'FastF1', 'FastAPI', 'MCP', 'React', 'Three.js'],
    clip: { preview: '/work/parcferme-preview.mp4', full: '/work/parcferme-demo.mp4', poster: '/work/parcferme-poster.jpg', length: '1:06', alt: 'The Pit Wall Replay dashboard replaying the Spanish Grand Prix lap by lap.' },
    code: 'https://github.com/Parth-rait/parc-ferme',
  },
  {
    id: 'injection',
    name: 'Injection failures in a bank bot',
    year: '2026',
    tags: ['AI safety', 'Evaluation'],
    readings: [
      { k: 'attack success, local 4B model', v: '27.6% → 13.6%' },
      { k: 'attacks run', v: '608' },
      { k: 'models tested', v: '3' },
      { k: 'cross-customer access, across three models', v: '0 of 1,824' },
    ],
    blurb:
      'I built a tool-using support agent for a fictional Indian bank, on a seeded synthetic bank of 200 customers and 75,488 transactions, then measured how often 608 prompt-injection attacks made it fail, across three models and four language variants.',
    detail:
      'The protocol was fixed before any results were seen: designs before code, a pre-registered benign threshold, deterministic scoring with no LLM judge, and three of eight attack families sealed until the defense was frozen. With no checks in code, 27.6% of held-out attacks succeeded on Qwen3 4B, 25.0% on GPT-5.6 Luna and 13.6% on Sarvam 105B. Permission checks in the tool layer, marked untrusted text and a rule-based input guard cut that on every model, to 13.6%, 6.1% and 3.1%. Under the defense no attack reached another customer\'s data, made an unauthorised card or contact change or got an unrequested transfer proposed, in 1,824 scenarios across the three models, and none of 40 benign look-alikes were wrongly blocked. Repeating a planted policy value needs no tool, so the defense could not stop that one. Devanagari Hindi came out the weakest variant on all three models. The attacks are single-turn, on a synthetic bank, with one run per model.',
    writeup: {
      built: [
        "A tool-using support agent for a fictional Indian bank, on a seeded synthetic bank of 200 customers and 75,488 transactions.",
        "The protocol was fixed before any results were seen: designs before code, a pre-registered benign threshold, deterministic scoring with no LLM judge.",
        "Three of eight attack families stayed sealed until the defense was frozen.",
        "The defense: permission checks in the tool layer, marked untrusted text and a rule-based input guard.",
      ],
      found: [
        "With no checks in code, 27.6% of held-out attacks succeeded on Qwen3 4B, 25.0% on GPT-5.6 Luna and 13.6% on Sarvam 105B.",
        "The defense cut that on every model, to 13.6%, 6.1% and 3.1%.",
        "Under the defense, across the three models and 1,824 scenarios, no attack reached another customer's data, made an unauthorised card or contact change, or got an unrequested transfer proposed.",
        "None of 40 benign look-alikes were wrongly blocked.",
        "Devanagari Hindi came out the weakest variant on all three models.",
      ],
      limits: [
        "Repeating a planted policy value needs no tool, so the defense could not stop that one.",
        "The attacks are single-turn, on a synthetic bank, with one run per model.",
      ],
    },
    stack: ['Python', 'Ollama', 'SQLite', 'BM25', 'Next.js'],
    demo: { label: 'Open the dashboard', href: 'https://neeti-kurulkar.github.io/bot-injection-eval/' },
    shot: { src: '/work/injection.webp', alt: 'The study\'s dashboard: attack success for each model with and without the defense.' },
    code: 'https://github.com/neeti-kurulkar/bot-injection-eval',
  },
  {
    id: 'finsql',
    name: 'FinQ: text-to-SQL for finance teams',
    year: '2026',
    tags: ['Finance', 'Agents'],
    readings: [
      { k: 'financial statements: P&L, balance sheet, cash flow, equity', v: '4' },
      { k: 'ledger entries, two companies, 2018–2020', v: '57,909' },
      { k: 'finance question-and-SQL examples', v: '67' },
      { k: 'LangGraph agents, plus one for follow-ups', v: '6 + 1' },
    ],
    blurb:
      'FinQ lets a finance team question its full set of books in plain English, from the P&L and balance sheet to cash flow and changes in equity, and get back the SQL, the numbers, a written analysis and a chart.',
    detail:
      'A full accounting model behind plain-English questions, for two companies with different charts of accounts, answered by a six-agent LangGraph pipeline with accounting rules built in and a graph of the books holding 67 finance examples.',
    writeup: {
      what:
        "A web app for finance teams who need answers from their company's books but don't write SQL. You ask a question in plain English, such as \"Which expense categories are growing faster than revenue?\" or \"How has our working capital moved this year?\" FinQ works out which statements and accounts the question is about, writes SQL against that company's own chart of accounts, checks it and runs it, then returns the numbers with the query shown, a short written analysis and a chart. Follow-up questions carry on in the same conversation.",
      built: [
        'A full accounting model behind the questions: a general ledger posting to a chart of accounts, with P&L, balance sheet, cash-flow and changes-in-equity structures.',
        'Two companies with different charts of accounts (57,909 ledger entries, 2018–2020, 7 countries); the agents read each company\'s own account names.',
        'A six-agent LangGraph pipeline from question to SQL to analysis to chart, with accounting rules built in (expense signs, growth rates compared rather than totals), validation with retries, and a seventh agent for follow-up questions.',
        'A Kuzu graph of the books holding 67 finance question-and-SQL examples, from CAGR and 80/20 revenue concentration to working capital and debt-service cover. Deployed on Google Cloud and Firebase.',
      ],
      limits: [
        'Accuracy has not been measured on a held-out set of questions yet.',
        'Both companies\' books are sample data, and company isolation is enforced in the app, not by database row-level security.',
      ],
    },
    stack: ['Python', 'LangGraph', 'FastAPI', 'PostgreSQL', 'Kuzu', 'React'],
    demo: { label: 'Open FinQ', href: 'https://finq.web.app/' },
    shot: { src: '/work/finq.webp', alt: 'The FinQ landing page: ask questions, get insights, skip the SQL.' },
  },
  {
    id: 'physiheat',
    name: 'PhysiHeat: street heat-stress emulator',
    year: '2026',
    tags: ['Deep learning', 'Climate'],
    readings: [
      { k: 'mean error, unseen areas and hot days', v: '0.89 °C' },
      { k: 'vs NeurIPS 2023 baseline', v: '4.6× lower' },
      { k: 'without the shadow input', v: '3.46 °C' }, // taste-skill-ignore: content text
      { k: 'seeds', v: '3' },
    ],
    blurb:
      'A three-person course project that trains a neural emulator of the SOLWEIG physics model, so street-level heat stress (Tmrt, mean radiant temperature) can be mapped without re-running the physics. The aim is comparing tree-planting plans; that test is not done yet.',
    detail:
      'I built the data side and the model design: the SOLWEIG label pipeline, a dataset builder with leak-free area and day splits and tree-shade checks, a per-pixel LightGBM baseline with masked metrics, and the physics-guided U-Net itself (a shadow input, FiLM weather conditioning and a physics-prior residual), with its HPC training jobs. A published baseline needed its own data, so a teammate benchmarked the team\'s final model on Freiburg. On unseen areas and heatwave days it reached 0.89 °C mean error over three seeds, against 4.08 °C for the retrained Schrodi et al. (NeurIPS 2023) baseline and 2.22 °C for LightGBM. Both of ours get SOLWEIG\'s shadow map and the baseline does not; without it the error rose to 3.46 °C (one seed). With the same inputs as the baseline, the FiLM version scored 2.54 °C. On 24 Delhi tiles the model reached 0.59 °C, one seed. The labels are simulations, not measurements.', // taste-skill-ignore: content text
    writeup: {
      built: [
        "The SOLWEIG label pipeline and a dataset builder with leak-free area and day splits and tree-shade checks.",
        "A per-pixel LightGBM baseline with masked metrics.",
        "The physics-guided U-Net: a shadow input, FiLM weather conditioning and a physics-prior residual, with its HPC training jobs.",
        "A published baseline needed its own data, so a teammate benchmarked the team's final model on Freiburg.",
      ],
      found: [
        "On unseen areas and heatwave days: 0.89 °C mean error over three seeds.",
        "Against 4.08 °C for the retrained Schrodi et al. (NeurIPS 2023) baseline and 2.22 °C for LightGBM.",
        "With the same inputs as the baseline, the FiLM version scored 2.54 °C.",
        "On 24 Delhi tiles the model reached 0.59 °C, one seed.",
      ],
      limits: [
        "Both of our models get SOLWEIG's shadow map and the baseline does not; without it the error rose to 3.46 °C (one seed).",
        "The labels are simulations, not measurements.",
        "The aim is comparing tree-planting plans, and that test is not done yet.",
      ],
    },
    stack: ['PyTorch', 'LightGBM', 'SOLWEIG', 'rasterio', 'Slurm'],
    code: 'https://github.com/pragszz/physiheat',
  },
]

/* Everything else, behind "see more". */
export const archive = [
  {
    name: 'Financial news sentiment reader',
    year: '2026',
    note: "A DistilBERT fine-tuned on Financial PhraseBank that labels a ticker's headlines for the week, with a local LLM writing up what the news says; my Python course capstone. It scored 82% on sentences it had not seen, against 66% for a larger untrained model, but called the stock's direction only 58.6% of the time against 54.9% for guessing (p = 0.10). No evidence it predicts anything, and the tool says so.",
    shot: { src: '/work/sentiment.webp', alt: 'The sentiment reader summarising a week of headlines for a ticker.' },
    code: 'https://github.com/neeti-kurulkar/plaksha-python-mini-capstone',
  },
  {
    name: 'Choose Your Chaos',
    year: '2026',
    note: 'A sarcastic comic-panel choose-your-path game about everyday safety for adult women in India, made as an HCI course prototype. Four scenarios (cab, dinner, commute, wedding), hand-drawn SVG animated with GSAP, axe and Lighthouse accessibility checks, and nothing leaving the browser.',
    demo: 'https://neeti-kurulkar.github.io/choose-your-chaos/',
    shot: { src: '/work/chaos.webp', alt: 'The Choose Your Chaos start screen with its comic-panel scenarios.' },
    code: 'https://github.com/neeti-kurulkar/choose-your-chaos',
  },
  {
    name: 'RegTech compliance copilot',
    year: '2026',
    note: 'A compliance assistant for Indian non-bank lenders. It answers from 12 RBI Directions, 11 company codes and 13 penalty orders, cites every claim and says so when the documents do not answer. Its tests are small and self-labelled, so I read the scores as a sanity check, not a benchmark.',
    code: 'https://github.com/neeti-kurulkar/regtech-copilot',
  },
  {
    name: 'CodeMorph',
    year: '2025',
    note: 'A four-agent Autogen pipeline for legacy code migration, built with a teammate at The Better Hack 2025: a reviewer writes the migration strategy, a fragmenter splits the code into features, a migrator rewrites them, and a tester runs the result with a person approving. I built the Streamlit front end and the modular structure.',
    code: 'https://github.com/adv-11/TheBetterHack-2025',
  },
  {
    name: 'Disaster Resilience Platform',
    year: '2025',
    note: 'A Streamlit disaster dashboard built with a teammate for the IBM SkillsBuild hackathon: wildfire maps, news with Watson keyword extraction, donation tracking and a retrieval chatbot. I built the Android SOS app and the live SOS map, and worked on the dashboard pages.',
    demo: 'https://disaster-platform-ibm.streamlit.app/',
    code: 'https://github.com/adv-11/Disaster_Resilience_Platform',
  },
  {
    name: 'PMAY-G Insights Dashboard',
    year: '2025',
    note: 'A Streamlit dashboard for rural housing funds under PMAY-G. A question in English becomes checked SQL over PostgreSQL (Llama 3.1 on Groq, LangGraph), with a written insight and a chart. The data loaded is a sample: all states, then one Maharashtra district, block and panchayat (Pune, Khed).',
    code: 'https://github.com/neeti-kurulkar/gramnivesh-avishkar-project',
  },
  {
    name: 'Sansthaein Aur Samvidhan',
    year: '2024',
    note: 'The Indian Constitution taught through interactive 3D gameplay in Unreal Engine, with an AI guide.',
    demo: 'https://www.youtube.com/watch?v=txhCER6uMyA',
  },
  {
    name: 'Cold Email Generator',
    year: '2024',
    note: 'Personalised internship outreach for a college placement cell. Paste a job posting URL and Llama 3 on Groq drafts the email, matching it to student portfolio projects held in ChromaDB. Streamlit front end.',
    code: 'https://github.com/neeti-kurulkar/cold-email-generator',
  },
  {
    name: 'MConnect Q&A',
    year: '2024',
    note: 'A question-and-answer site for college students: register, post questions, answer them, filter by topic or relevance. FastAPI and SQLAlchemy over MySQL, with a plain HTML, CSS and JavaScript front end.',
    code: 'https://github.com/neeti-kurulkar/mconnect-qna-website',
  },
]

export const skills = [
  { group: 'Languages', items: 'Python · JavaScript · Java · SQL · C++' },
  { group: 'Frameworks', items: 'React · Node · FastAPI · LangChain · LangGraph · Autogen · PyTorch · TensorFlow · scikit-learn · pandas · Matplotlib · Pydantic' },
  { group: 'Data', items: 'PostgreSQL · MongoDB · SQLite · ChromaDB' },
  { group: 'Platforms', items: 'Git · AWS · Azure · IBM Cloud · Databricks · Docker · Kubernetes' },
]

export const spoken = [
  { name: 'Hindi', level: 'Native' },
  { name: 'Marathi', level: 'Native' },
  { name: 'English', level: 'C2' },
  { name: 'German', level: 'B1' },
]

/* Accepted, not yet in print: say so, and add the DOI once it exists. */
export const publications = [
  {
    title: 'Modern Approaches to Text-to-SQL Translation: A Comprehensive Survey of LLM-Based Techniques',
    venue: 'SCI-2026, Springer LNNS, Hanoi',
    status: 'Accepted, to appear',
    role: 'Co-author',
    note: 'Compares few-shot, chain-of-thought, multi-agent and iterative-refinement methods for LLM-based text-to-SQL (54–76% execution accuracy on benchmarks).',
  },
]

export const achievements = [
  { name: 'The Better Hack 2025', place: '1st', of: 'city-wide hackathon, Pune' },
  { name: 'IBM SkillsBuild Hackathon 2025', place: 'Top 10', of: 'of 70+ entries, state level' },
  { name: 'Smart India Hackathon 2024', place: '6th', of: 'of 500+ entries, EdTech' },
  // not a hackathon, so it gets no trophy on the shelf
  { name: 'Best Outgoing Student', place: 'Award', of: 'Computer Engineering, 2026, for academics, culture, sports and hackathons', trophy: false },
]

/* Credits for third-party assets shown on the page. */
export const credits = [
  { title: 'Skyline photograph', author: 'Mike Chavarri', licence: 'Unsplash Licence', href: 'https://unsplash.com/photos/y5zF0NwnJ7M' },
  { title: 'Desk lamp, lantern, plants, glasses, stationery, notepads, wood, wall, floor and linen textures', author: 'Poly Haven contributors', licence: 'CC0', href: 'https://polyhaven.com' },
]

/* Words around the content: headings, the method statement, the readings that
   pass the pinned statement. Rewrite freely. */
export const copy = {
  hero: 'MSc AI at Plaksha University. I measure how AI systems fail, then build the part that stops them.',
  summaryLine: 'Short on time?',
  workHeading: 'My work',
  workLine: 'Each project is a book on the shelf, written up with the numbers it was judged by. Scroll, or pick a book, and it opens.',
  moreHeading: 'More work',
  researchHeading: 'Research',
  moreOpen: 'View more past work',
  moreClose: 'Hide past work',
  skillsHeading: 'Skills',
  skillsLine: 'What I build with, on the screens at my desk.',
  educationHeading: 'Education',
  experienceHeading: 'Experience',
  awardsHeading: 'Achievements',
  contactHeading: 'Contact',
  contactLine: 'Email is the quickest way to reach me.',
}
