// Everything the visitor reads lives in this file. Edit it, save, done.
// `sample: true` shows a small "Sample" tag on the site. Delete that line once the text is really yours.

export const site = {
  name: 'Ashutosh Ramteke',
  hello: 'Hello, I’m',
  role: 'Design Engineer',
  tag: 'Design + build', // the little label that follows the cursor around the role
  // Words in [brackets] become the soft chips.
  intro: 'I turn [complex problems] into [simple, delightful products] for [web and mobile].',
  resume: 'https://drive.google.com/file/d/17qOHrOcVzKW27q8wTo97eRMjbcQ_PUzK/view', // or './resume.pdf' (put the file in /public)
};

export { folders } from './projects.js'; // the four folders on the computer

export const journey = {
  title: 'My journey so far', range: '2024 to present', line: 'From intern to design engineer.',
  stops: [
    { field: 'Internship', year: '2024', place: 'Yuva Care', role: 'Design intern', when: '2024', where: 'User research, wireframes and my first client screens' },
    { field: 'Learning', year: '2024', place: 'Certification courses', role: 'UI/UX design', when: '2024', where: '' },
    { field: 'UI/UX design', year: '2024', place: 'Proco hat', role: 'UI/UX Designer', when: '2024 to 2025', where: 'Web and mobile interfaces, user flows, reusable components' },
    { field: 'Product design', year: '2024', place: 'Proco hat', role: 'Product Designer', when: '2024 to 2025', where: 'Promoted. Owned features from research to shipped interface' },
    { field: 'Design engineering', year: 'Now', place: 'Win Design', role: 'Design Engineer', when: '2026 to present', where: 'Interfaces, design systems and production sites', now: true },
  ],
  path: ['Intern', 'UI/UX designer', 'Product designer', 'Design engineer'],
};

// Pictures live in /public/me.
export const photos = [
  { title: 'That’s me', src: './me/ashutosh.webp' },
  { title: 'First place, design hackathon', src: './me/hackathon.webp' },
  { title: 'Design judge at IIIM Nagpur', src: './me/judge.webp' },
  { title: 'Running a UI/UX session', src: './me/session.webp' },
];

export const notes = [
  { top: 'First place', title: 'Design hackathon', text: 'From a blank canvas to a tested, working prototype, against the clock.', color: '#eeb066' },
  { top: 'On the jury', title: 'Design judge at IIIM Nagpur', text: 'Reviewed student projects and their process, not just final screens.', color: '#c3cc8b' },
  { top: 'Sharing', title: 'UI/UX design session', text: 'Guided students through design thinking, research and wireframes.', color: '#ee8f84' },
  { top: 'Right now', title: 'Open to full-time roles', text: 'Based in Nagpur, India. Remote or hybrid.', color: '#cfa6d8' },
];

// Each chapter is one spread. Left: title, lead line and an optional picture. Right: text, or a list of [heading, line].
export const book = {
  title: 'About me', sub: 'A small book in 8 chapters.',
  chapters: [
    { title: 'My story', lead: 'I started by redrawing the apps I used every day. Now I design and build products people understand the first time.', pic: './me/ashutosh.webp', alt: 'Portrait of Ashutosh Ramteke', focus: '50% 15%', text: ['I kept asking why one screen felt easy and another didn’t. That question turned into an internship, certification courses and then a career in UI/UX and product design.', 'Along the way I learned to build what I design, in Framer and with AI tools. Today I’m a design engineer, so the idea, the prototype and the live product come from the same hands.'] },
    { title: 'What I do', lead: 'Research, design, prototype and build, all done by the same person, so nothing gets lost along the way.', list: [['Research', 'Interviews, flows and a clear structure.'], ['Design', 'Interfaces, brand and visual balance.'], ['Prototype', 'Interactions you can click and feel.'], ['Build', 'Live sites in Framer, and coded sites built with AI.']] },
    { title: 'My path', lead: 'From intern to design engineer.', list: [['2024', 'Design intern at Yuva Care, then UI/UX design certification courses.'], ['2024 to 2025', 'UI/UX Designer at Proco hat. Web and mobile interfaces, user flows and reusable components.'], ['2024 to 2025', 'Promoted to Product Designer at Proco hat. Owned features end to end.'], ['2026 to present', 'Design Engineer at Win Design. Interfaces, design systems and production sites.']] },
    { title: 'How I work', lead: 'One person, one process. On a team, I own a feature from the first conversation to launch.', list: [['Discover', 'The product, its users and what success looks like.'], ['Plan', 'Research, user flows and a clear structure.'], ['Design', 'Interfaces and prototypes, tested with real people.'], ['Build', 'In Framer or with AI tools, so live matches the design.'], ['Launch and care', 'Launch, measure, improve, and stay for the next version.']] },
    { title: 'What I value', lead: 'The rules I follow on every project, big or small.', pic: './me/writing.webp', alt: 'Ashutosh writing notes while judging student work', focus: '50% 60%', list: [['Clarity first', 'If people need a manual, the design isn’t done.'], ['Design that works', 'Beautiful is the start, not the goal.'], ['Design and build together', 'I build what I design, so details survive.'], ['Honest results', 'If something isn’t working, the team hears it from me first.']] },
    { title: 'The wins', lead: 'Judging student projects at IIIM Nagpur.', pic: './me/judge.webp', alt: 'Ashutosh going through a student’s project with them as a design judge', focus: '58% 60%', list: [['Design judge at IIIM Nagpur', 'Reviewed student projects and gave feedback on their process, not just their final screens.'], ['First place, design hackathon', 'From a blank canvas to a tested, working prototype, against the clock.'], ['UI/UX design session', 'Guided students through design thinking, research and wireframing.']] },
    { title: 'My toolkit', lead: 'Design, build and AI, all in one kit.', list: [['Design', 'Figma, Sketch, Adobe XD, Photoshop'], ['Websites and motion', 'Framer, Webflow, LottieFiles'], ['AI builds', 'Claude, ChatGPT, Gemini'], ['Teamwork', 'Notion, Miro, Jira, Slack']] },
    { title: 'What’s next', lead: 'Open to full-time roles.', text: ['I’m looking for a Product Designer or Design Engineer role on a team that ships.', 'I’m based in Nagpur, India, and open to remote or hybrid work.', 'Hiring a designer? Grab my résumé for the full story, or send a message. I reply within 24 hours.'] },
  ],
};

export const letters = [
  { text: 'Ashutosh turned a messy brief into a product our users actually enjoy. Clear thinking, fast iterations and beautiful detail.', name: 'Wasudev Mishra', role: 'Founder, Procohat' },
  { text: 'Every decision came with a reason. Our onboarding completion went up and the team finally has a design system they love.', name: 'Natwar', role: 'Head of Product, Uvah Care' },
  { text: 'Calm, curious and incredibly fast. The prototypes made it easy to sell the idea to our investors.', name: 'Imran Shiekh', role: 'Founder, Haytham' },
];

export const links = [
  { icon: 'in', title: 'LinkedIn', text: 'Ashutosh Ramteke', href: 'https://www.linkedin.com/in/ashutosh-ramteke-560a32251/' },
  { icon: 'web', title: 'Dribbble', text: 'Ashutosh_UiUx', href: 'https://dribbble.com/Ashutosh_UiUx' },
  { icon: 'web', title: 'Behance', text: 'Ashu_Ramteke', href: 'https://www.behance.net/Ashu_Ramteke' },
  { icon: 'mail', title: 'Message', text: 'Contact form', href: 'https://ashutoshramteke.framer.website/contact' },
];

export const stops = [
  { id: 'welcome', nav: 'Welcome' },
  { id: 'work', nav: 'Work' },
  { id: 'experience', nav: 'Experience', top: 'Experience', title: 'My journey so far', text: 'Where I’ve worked, pinned to the wall.' },
  { id: 'beyond', nav: 'Beyond work', top: 'Beyond work', title: 'The notice board', text: 'A few wins, and what I’m looking for.' },
  { id: 'shelf', nav: 'Bookshelf', top: 'Bookshelf', title: 'One book is mine', text: 'Look for the one that glows.' },
  { id: 'about', nav: 'About me' },
  { id: 'letters', nav: 'Kind words', top: 'Kind words', title: 'Letters', text: 'Notes from people I’ve worked with.' },
  { id: 'say-hi', nav: 'Say hi' },
];
