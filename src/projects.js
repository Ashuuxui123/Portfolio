// The work, copied from ashutoshramteke.framer.website. Pictures are in /public/work:
//   <slug>.webp is the card picture (760 x 570), <slug>-0.webp, -1.webp ... are the ones inside the case study.
// A picture is [file name, width, height]. The first is shown big at the top, the rest go under the sections in order.
const base = './work/';
const make = (slug, title, sub, lead, facts, shots, sections, more = {}) => {
  const pics = shots.map(([n, w, h]) => ({ src: `${base}${slug}-${n}.webp`, w, h }));
  return { slug, title, sub, lead, facts, image: `${base}${slug}.webp`, hero: pics[0], sections: sections.map(([h, p], i) => ({ h, p, pic: pics[i + 1] })), color: '#15151f', ...more };
};
const see = (link, linkNote, linkText = 'Visit website') => ({ link, linkNote, linkText });

const template = (slug, title, sub, lead, when, tools, link, shots, sections) => make(slug, title, sub, lead, [['role', 'Designed and built by me'], ['timeline', when], ['platform', 'Framer'], ['tools', tools]], shots, sections, see(link, 'Framer template, 2026', 'Live preview'));
const four = (n) => Array.from({ length: n }, (_, i) => [i, 1600, 1200]);

const templates = [
  template('ironveil', 'Ironveil', 'AI security SaaS template', 'A dark, technical template for [AI security, compliance and trust products], with a cursor-reactive particle orb and dashboard-style visuals.', 'Published 2026', 'Framer, Framer CMS', 'https://ironveill.framer.website/', four(4), [
    ['Overview', 'Ironveil is a Framer template for products that keep AI use safe: security, compliance and trust platforms. It pairs a deep navy grid with green accents and leans into the feeling of a live security console.'],
    ['What’s inside', 'Home, About, Agents, Blog, Blog post, Contact, Policy and 404 pages. The blog and policies run on the CMS with post categories, so new articles and legal pages are added without touching the layout.'],
    ['Interactive details', 'The hero centres on a 3D particle orb that morphs and reacts to the cursor. Further down, a threat dashboard, a data-flow grid and a cipher field demo show what monitoring AI activity looks like, instead of describing it.'],
    ['Design system', 'Ironveil ships with 46 colour styles and 20 text styles, so rebranding means changing styles rather than individual layers. Navigation, buttons, stat cards, team cards, FAQs and the footer are all reusable components.'],
    ['Built for editing with AI', 'The template includes eight agent skills, covering the design system, personalisation, CMS content, the hero orb, motion and forms, plus a user guide, so it can be edited with Framer’s agent directly on the canvas.'],
    ['Who it’s for', 'AI security start-ups, compliance tools and any product that needs to look precise and trustworthy from the first scroll. It is fully responsive across desktop, tablet and phone.'],
  ]),
  template('clodesign', 'Clodesign', 'Bold design studio template', 'A bold template for [design studios, creative agencies and freelancers], with oversized uppercase type, mono labels and warm photography.', 'Published Nov 2026', 'Framer, Framer CMS', 'https://blessed-jaguar-110717.framer.app/', [[0, 1448, 1086], [1, 1448, 1086], [2, 1448, 1086]], [
    ['Overview', 'Clodesign is a Framer template for design studios, creative and digital agencies and freelancers who want their site to feel as confident as their work. It uses large uppercase headlines, bracketed mono labels and warm, cinematic photography on a black, white and grey palette.'],
    ['What’s inside', 'Ten pages: Home, About, Services, Projects, Project detail, Insights, Insight article, Contact, Policies and 404. Six sample case studies and a set of insight articles live in the CMS, each with its own page.'],
    ['Sections that sell the studio', 'A parallax hero opens into an agency intro, services, stats, process, testimonials and an FAQ accordion. Team, brands and story sections give the studio a face, and a contact form with clear calls to action closes every page.'],
    ['Design decisions', 'Oversized type and a restrained palette let the photography carry the mood, while the bracketed mono labels add a precise, editorial rhythm. Scroll reveals and hover effects keep the pages lively without getting in the way of the work.'],
    ['Built to be edited', 'A built-in design system page and five agent skills (design system, personalisation, CMS content, motion and a template check) make it quick to rebrand. Layouts are tuned for desktop, tablet and phone.'],
    ['Who it’s for', 'Studios, agencies and freelancers who want a striking portfolio site that is easy to keep up to date.'],
  ]),
  template('pawbloom', 'Pawbloom', 'Premium pet care template', 'A friendly, minimal template for pet care businesses: [grooming salons, vet clinics and pet spas].', 'Published 2026', 'Framer', 'https://pawbloom.framer.website/', four(3), [
    ['Overview', 'Pawbloom is a Framer template for pet care businesses such as grooming salons, vet clinics and pet spas. It is built to show services clearly, earn the trust of pet parents and make booking a visit effortless.'],
    ['What’s inside', 'A complete landing page with services, process, team, gallery, testimonials and insights sections, plus a privacy policy and a custom 404 page.'],
    ['Designed for trust', 'Soft gradients, rounded shapes and warm photography of pets and their people make the brand feel caring and approachable. Social proof, a clear care process and a friendly team section answer the questions pet parents ask before they book.'],
    ['Design decisions', 'Every section ends with a path to action, from “Book a visit” in the hero to the closing call to action, so visitors never have to hunt for the next step. Subtle animations add life without distracting from the content.'],
    ['Easy to make your own', 'Reusable components, an SEO-friendly structure and a responsive layout mean no code is needed to launch. Swap in your services, photos and contact details and the site is ready.'],
    ['Who it’s for', 'Groomers, vets, pet spas and other pet care services that want a warm, professional website quickly.'],
  ]),
];

const web = 'Web (desktop, tablet, phone)';
const clients = [
  make('protium', 'Protium Clean Energy', 'Clean energy corporate website', 'A new corporate website for a tungsten and clean energy explorer, built to help [investors understand the opportunity at a glance].',
    [['role', 'Designed and developed by me'], ['timeline', 'Launched Oct 2026'], ['platform', web], ['tools', 'Figma, Framer, Framer CMS']], [[1, 1440, 860], [2, 900, 675], [3, 1600, 879], [4, 1600, 1103]], [
      ['Overview', 'Protium Clean Energy is a critical minerals exploration company listed on the CSE and the Frankfurt exchange. Its focus is tungsten in Nevada’s historic Gabbs district, alongside hydrogen and lithium properties in Ontario. I designed and developed their new corporate website, which launched in October 2026.'],
      ['The brief', 'The site had to speak to investors first: explain why tungsten matters, show where the projects are, and make disclosures and contact details easy to reach. It also needed to feel credible to defence and industrial readers without turning into a wall of technical text.'],
      ['My role', 'I handled the whole site, from information architecture and visual design in Figma to the build in Framer, including the CMS for news and the responsive layouts.'],
      ['A story told in order', 'The home page moves from the big idea to the proof: the opportunity, the Gabbs district on a map, the two tungsten projects, why demand is rising, the key numbers, the hydrogen and lithium properties, the industries tungsten serves, and finally the latest news and a contact form.'],
      ['A calm, serious look', 'Dramatic Nevada landscape photography, a restrained palette with a single red accent, and small uppercase labels marked with “//” give each section a clear, editorial rhythm that suits a listed company.'],
      ['Built for investors', 'Both stock tickers sit in the top bar on every page, and investor links, SEDAR+ filings and stock information are always one click away. News posts live in the CMS, so the team can publish disclosures themselves.'],
      ['What I delivered', 'Home, About, Tungsten, Clean Energy, Investors, Newsroom and Contact pages, plus the legal pages, all responsive across desktop, tablet and phone.'],
    ], see('https://protium.ca/', 'Client project, 2026')),
  make('matchmove', 'MatchMove', 'Embedded finance website', 'A website for an embedded finance platform, explaining [payments, cards and payouts] clearly to fintechs, banks and businesses.',
    [['role', 'Website design and Framer build'], ['team', 'Solo project'], ['platform', web], ['tools', 'Figma, Framer']], [[0, 1440, 860], [1, 1600, 1067], [2, 1600, 1066], [3, 1600, 1066]], [
      ['Overview', 'MatchMove is a Singapore-based embedded finance company. Its API-first platform lets businesses add virtual accounts, card issuing, cross-border payouts and FAST payments to their own apps, serving fintechs, digital banks, payroll platforms and lenders across Singapore and the Philippines. I worked on their website, which runs on Framer.'],
      ['The brief', 'Embedded finance is hard to explain in a sentence, and the people reading the site range from founders and product teams to compliance and finance leads. The site had to make the offer clear fast, then give each audience a route to the solution or industry that fits them, while making trust and regulation impossible to miss.'],
      ['Clear structure', 'Navigation is split into Solutions, Industry and Company. The home page moves from the headline promise to what can be embedded, global reach, the four core solutions, a track record, industries, and then the security and licensing story, before closing on partner testimonials and a “Go Live With Us” call to action.'],
      ['Trust up front', 'Regulation and security get their own sections rather than footnotes: MAS licensing, PCI DSS certification, industry memberships and awards are presented as proof points, alongside partner logos and testimonials.'],
      ['Pages for every audience', 'Each solution, such as Virtual Accounts, Card Issuing and Global Payouts, and each industry, from digital banking and BNPL to payroll and maritime, has its own page, so visitors land on content written for their use case.'],
      ['What I delivered', 'A responsive Framer website with solution, industry and company pages, built so the MatchMove team can keep content up to date.'],
    ], see('https://www.matchmove.com/', 'Client project, 2026')),
  make('togather', 'Togather', 'Business platform website', 'A website for a business exhibition and ecosystem platform that helps [startups and SMEs scale from local to global].',
    [['role', 'Website design and Framer build'], ['team', 'Solo project'], ['platform', web], ['tools', 'Figma, Framer']], [[0, 1440, 860], [1, 1600, 1066], [2, 1600, 715], [3, 1600, 440]], [
      ['Overview', 'Togather is a business platform that helps startups, SMEs and brands grow from local to global markets through immersive business exhibitions, an international ecosystem and hands-on execution support, with a presence across Hong Kong, Macao, Taiwan, Malaysia and Portugal. I worked on their website, which runs on Framer.'],
      ['The brief', 'Togather brings sourcing, marketing, events and a members’ community under one roof, so the site had to show how these pieces work together without overwhelming visitors. Founders, brands, buyers and manufacturers each needed a clear reason to get in touch.'],
      ['One promise, four pillars', 'The home page opens on a single promise, helping businesses scale from local to global, then breaks it into focus areas and four service pillars: Sourcing, Marketing, Events and the SMEs Union community.'],
      ['Proof of reach', 'A global presence section, partner and brand logos and a “why choose us” block show that the network is real, before visitors are asked to commit.'],
      ['A clear path to act', 'Pricing tiers sit right on the home page and every section leads to a “Join our growing network” call to action, so moving from interest to enquiry takes as few steps as possible.'],
      ['What I delivered', 'A responsive Framer website with Home, About, Ecosystem, Pricing and Contact pages, designed for desktop, tablet and phone.'],
    ], see('https://www.togather.ltd/', 'Client project, 2026')),
];

const app = (slug, title, sub, lead, year, size = [1600, 1200]) => make(slug, title, sub, lead, [['role', 'UI/UX design'], ['timeline', `Concept project, ${year}`], ['platform', 'Mobile (iOS)'], ['tools', 'Figma']], [[0, ...size]], [['Overview', 'I designed it in Figma as a personal concept project and shared the screens on Dribbble.']]);
const apps = [
  app('travel-mate', 'Travel-Mate', 'Travel guide app', 'A travel guide app concept for [discovering destinations, saving trips] and planning what to see next.', 2024),
  app('we-care', 'WE-Care', 'Ayurveda health care app', 'An Ayurveda health care app concept for [finding practitioners], reading their profiles and booking a consultation.', 2025),
  app('finano-passbook', 'FINANO Passbook', 'Digital passbook and payments', 'A dark, minimal banking app concept with [a digital passbook, recent transactions] and quick transfers.', 2023, [917, 677]),
  app('smart-home', 'Smart Home', 'Smart home control app', 'A smart home app concept for controlling lights, air purifiers and other devices from [one bold dashboard].', 2024),
  app('xe-money-transfer', 'Xe Money Transfer', 'International money transfer', 'A money transfer app concept for [sending money abroad], tracking transfers and checking rates.', 2024),
  app('foody', 'Foody', 'Food delivery app', 'A food delivery app concept covering [restaurant browsing, dish details] and a simple cart.', 2024),
  app('fit-me', 'Fit-Me', 'Fitness and yoga app', 'A fitness app concept with [workout progress, activity charts] and guided yoga sessions.', 2024),
  app('cointrackr', 'CoinTrackr', 'Expense and card manager', 'A dark-theme expense tracker concept for [managing several cards] and sorting spending into categories.', 2024),
  app('pennypal', 'PennyPal', 'Money management app', 'A money management app concept with [balance overviews, spending insights] and illustrated onboarding.', 2024),
  app('soul-mate', 'Soul-Mate', 'Dating app', 'A dating app concept with [swipe-style profile cards], matches and chat.', 2024),
  app('bloom', 'Bloom', 'Plant and flower care app', 'A plant and flower care app concept for [browsing plants] and ordering them to your door.', 2024),
  app('taskit', 'TaskIt', 'Task management app', 'A task management app concept for [organising projects] and keeping track of several tasks at once.', 2024),
  app('smart-link', 'Smart-Link', 'Smart device controller', 'A smart device app concept for [adding devices over Bluetooth] and controlling them room by room.', 2024),
  app('wonderwings', 'WonderWings', 'Child care and play school app', 'A child care app concept for finding [day care, babysitters and play school events].', 2024),
  app('bill-craft', 'Bill Craft', 'Invoice maker app', 'An invoice-making app concept with [clean, illustrated onboarding screens].', 2024),
  app('sales-flow', 'Sales-Flow', 'Sales management app', 'A sales management app concept for a fashion business, with a dashboard of [orders and top products].', 2024),
  app('design-buddy', 'Design Buddy', 'An app for designers', 'An app concept that helps designers [plan their work, track tasks] and stay organised.', 2024),
];

const built = 'I designed the interaction and built it in Framer by vibe coding with AI tools, ';
const effect = (slug, title, sub, lead, shots, idea, behaves, made) => make(slug, title, sub, lead, [['role', 'Design and build'], ['timeline', 'Personal project, 2026'], ['platform', 'Web (Framer)'], ['tools', 'Framer, Claude, ChatGPT, Gemini']], shots, [['The idea', idea], ['How it behaves', behaves], ['How I made it', made]], { play: slug });
const interactions = [
  effect('particle-scatter', 'Particle Scatter', 'Cursor-reactive particle field', 'An interactive Framer effect that turns a shape or a word into [thousands of particles]. Move the cursor through it and they swirl away, then drift back into place.', [[0, 1200, 760], [1, 1200, 500]],
    'I wanted a hero effect that feels alive without video. Particle Scatter turns a 3D sculpture or any word into thousands of points and lets the cursor push them around.',
    'Every particle returns to its place after the cursor passes, so the shape always settles again. Count, point size, colours, glow and the type of force are all controls in Framer, so it can be restyled without touching code.',
    'I designed the behaviour and built it in Framer by vibe coding with AI tools, then tuned the motion by eye until it felt calm rather than chaotic.'),
  effect('blueprint-reveal', 'Blueprint Reveal', 'A photo that draws itself as a blueprint', 'An interactive Framer effect that redraws any photo as a [hand-drawn blueprint]. Hover over the drawing and the real photo shows through under the cursor.', [[0, 1200, 760], [1, 1600, 1062]],
    'Architecture sites often show the finished house first. I wanted to show the line drawing first, then let the visitor uncover the real building.',
    'The photo is traced into drafting lines on a blueprint sheet. A soft brush follows the cursor and reveals the photo underneath, then the drawing heals back. Paper, ink, grid, brush size and the title block are all controls in Framer.',
    built + 'then tuned line detail and brush softness by eye.'),
  effect('fluid-cursor', 'Fluid Cursor', 'Ink that follows your cursor', 'An interactive Framer effect where the cursor stirs [coloured ink through a live fluid simulation]. Swirls curl, fold and slowly fade.', [[0, 1256, 617]],
    'I wanted a hero background that reacts to people without asking them to do anything. Just moving the mouse leaves a trace.',
    'Each cursor stroke pushes coloured ink through a real fluid simulation, so it curls, folds into itself and fades away. When nobody is moving, it keeps swirling on its own. Ink colours, brush, force, swirl and fade are all controls in Framer.',
    built + 'then tuned the swirl and fade by eye so it stays calm behind text.'),
  effect('text-pressure', 'Text Pressure', 'Letters that swell under the cursor', 'An interactive Framer effect where thin, condensed headline letters [swell wider and bolder] as the cursor passes, then relax back.', [[0, 1256, 617]],
    'Big type is often the loudest thing on a portfolio. I wanted the headline itself to respond, so reading it becomes a small game.',
    'Letters near the cursor grow wider and bolder and pick up an accent colour, then ease back when it moves on. It uses variable font axes, so it stays real, accessible text. Font, weights, widths, radius and colours are controls in Framer.',
    built + 'then tuned the falloff so only a few letters react at once.'),
  effect('carousel-ring', 'Carousel Ring', 'A 3D ring of portraits you can spin', 'An interactive Framer effect where photos stand on a [slowly turning 3D ring]. Drag or flick to spin it, and panels at the back fade into the dark.', [[0, 1256, 617]],
    'A flat gallery grid is easy to scroll past. Putting the photos on a ring gives them depth and invites people to grab it.',
    'The ring turns on its own. Drag or flick to spin it, and it glides to a stop. Panels at the back dim so the front photo stays the focus. Photos, size, tilt, spin speed, direction and reflection are controls in Framer.',
    built + 'using pure CSS 3D so it stays light.'),
  effect('image-trail', 'Image Trail', 'A trail of faces behind the cursor', 'An interactive Framer effect where moving the cursor drops [a trail of photos] that pop in, tilt with the direction of travel, then shrink and fade away.', [[0, 800, 600]],
    'I wanted a playful way to show many faces without a grid. The visitor draws the gallery themselves by moving the mouse.',
    'Each bit of cursor travel drops a photo that pops in, leans toward the direction you move, then shrinks and fades. It can follow the cursor or only trail while dragging. Photos, size, spacing, lifetime and tilt are controls in Framer.',
    built + 'reusing a small pool of elements so it stays smooth.'),
  effect('cloth-flag', 'Cloth Flag', 'A flag that ripples in the wind', 'An interactive Framer effect where a printed flag ripples on a pole in gusty wind, [simulated as real cloth]. Poke it with the cursor and it reacts.', [[0, 1256, 617]],
    'I wanted a friendly hello that feels physical. A flag catching the wind is a simple image everyone reads instantly.',
    'The flag is simulated as real cloth, so gusts and ripples move through it naturally, and the cursor can push it around. It prints your own image or a poster made from its text fields. Wind, gusts, ripple, weight and colours are controls in Framer.',
    built + 'then tuned the cloth so it never crumples or folds over.'),
  effect('metaball-lava', 'Metaball Lava', 'Glossy blobs that melt together', 'An interactive Framer effect where glossy 3D blobs [drift, stretch and melt into each other] like a lava lamp. One blob follows the cursor.', [[0, 1256, 617]],
    'I wanted a soft, hypnotic background that still feels alive. A lava lamp is calm to watch but never quite repeats.',
    'Glossy blobs drift around and merge when they meet. One follows the cursor and melts into the rest. Colours, blob count, size, speed, melt and gloss are controls in Framer.',
    built + 'rendering the blobs in 3D and tuning the edges by eye.'),
  effect('dot-wordmark', 'Dot Wordmark', 'Dot-matrix name you can brush', 'The giant dot-matrix name from the bottom of my site. Brush the cursor through it and [the dots scatter, glow lime], leave a soft green trail and spring back into place.', [[0, 1600, 1260]],
    'Every page on my site ends with my name, so I wanted it to be something you can play with rather than a plain logo. The wordmark is drawn from thousands of small dots, like an LED sign.',
    'The cursor works like a brush. Dots it touches are pushed aside, light up lime to green, leave a pale green trail that fades back to white, then spring home. Dot grid, brush size, push strength, letter thickness and colours are all controls in Framer.',
    built + 'then tuned the spring and the trail colours by eye until it felt playful but calm.'),
];

export const folders = [
  { name: 'Templates', kind: 'Framer websites', badge: 'Framer', dot: '#3d6bff', cta: 'View template', projects: templates },
  { name: 'Client Projects', kind: 'Websites for real clients', badge: 'Live', dot: '#43b35c', cta: 'View case study', projects: clients },
  { name: 'Mobile App', kind: 'iOS and Android', badge: 'Design', dot: '#e8895c', cta: 'View app', projects: apps },
  { name: 'Interactions', kind: 'Built with AI', badge: 'Play', dot: '#a45ce8', cta: 'View effect', projects: interactions },
];
