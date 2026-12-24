// Every fact here was given by Bishal (23 December 2026) or is on the live site. The headings are drafts for him to approve.
// step: how many screens a chapter lasts. side: where its text sits on a computer.
export const TITLE = ['Ideas are easy.', 'Building them is the work.'];
export const COMPANIES = [
  { slug: 'note-swift', name: 'Note Swift', big: 'Note Swift', stack: ['Note', 'Swift'], role: 'Former COO & current Director', line: 'Making learning more accessible.',
    chapters: [
      { side: 'left', html: '<h3>It began with notes for Class 12 students.</h3><p>In 2023 we started sharing study notes with students who couldn’t easily get extra learning material. Note Swift grew from there into a full digital learning platform.</p>' },
      { side: 'right', html: '<div class="site"><img src="../assets/img/desk/noteswift-site-mobile.webp" width="600" height="1298" alt="The home screen of the Note Swift app, with today’s live classes"><div><h3>One place to learn.</h3><ul class="nums"><li><b>700+</b>academic notes</li><li><b>1,000+</b>daily practice problems</li></ul><a class="out" href="https://noteswift.com.np">noteswift.com.np</a></div></div>' },
      { side: 'left', html: '<h3>From academics to running it.</h3><dl><dt>Now</dt><dd><b>Director</b>On the Board of Directors.</dd><dt>Then</dt><dd><b>Chief Operating Officer</b>Operations, teams and school partnerships.</dd><dt>First</dt><dd><b>Director of Academics</b>Study content and its quality.</dd></dl>' }] },
  { slug: 'mitra', name: 'MITRA Learning Solutions', big: 'MITRA', stack: ['MITRA'], role: 'Founder', line: 'Bringing practical STEM learning into classrooms.',
    chapters: [
      { side: 'left', html: '<h3>Most students read about technology. Few get to build it.</h3><p>Mitra means friend in Nepali. I founded it to be a school’s partner for hands-on robotics, electronics and STEM.</p>' },
      { side: 'low', step: 1.25, html: '<h3>From curiosity to creation.</h3><p>Every project goes from concept to components, connections, coding and testing.</p>', parts: ['Testing', 'Coding', 'Components', 'Connections', 'Concept'] },
      { side: 'left', html: '<h3>I’m building it from the ground up.</h3><ul><li>Two robotics kits in development, for Grades 1–5 and 6–12</li><li>Guidebooks, video tutorials and teacher support</li><li>The business model and school partnerships</li></ul><a class="out" href="https://mitralearning.com.np">mitralearning.com.np</a>' }] },
  { slug: 'vumo', name: 'VUMO Group', big: 'VUMO', stack: ['VUMO'], role: 'Strategic Advisor', line: 'Strategy, decisions and business thinking.',
    chapters: [
      { side: 'left', html: '<h3>A group of companies runs on good decisions.</h3><p>VUMO is a holding company that builds and grows businesses across industries. I advise its Founder and CEO on where the group goes next.</p>' },
      { side: 'right', step: 2.5, html: '<h3>Where I help most.</h3><ol class="turns"><li>Corporate strategy</li><li>New ventures</li><li>Strategic partnerships</li></ol>' },
      { side: 'left', html: '<h3>An advisor rather than an operator.</h3><p>My role is non-executive. I bring an independent view on direction, growth and risk, and the final decisions stay with the leadership.</p>' }] },
  { slug: 'offscript', name: 'OFFSCRIPT', big: 'OFFSCRIPT', stack: ['OFF', 'SCRIPT'], role: 'Co-Founder', line: 'Beyond the obvious. Into the stories that matter.',
    chapters: [
      { side: 'left', html: '<h3>There is always more to a story than what we see.</h3><p>OFFSCRIPT is an independent media and learning platform from Nepal. I co-founded it with Vivaan Bhatt.</p>' },
      { side: 'low', step: 1.2, html: '<h3>First up: The Business Files.</h3><p>One Nepali business at a time, told in short videos in Nepali and English.</p>' },
      { side: 'left', step: 2.2, html: '<ol class="turns big"><li><b>Research.</b><span>How a business really started.</span></li><li><b>Storytelling.</b><span>The decisions that shaped it.</span></li><li><b>Learning.</b><span>What others can take from it.</span></li></ol><p>Business stories come first. Conversations, podcasts and documentaries are planned for later.</p>' }] }
];

/* The second half of the desk. Same scenes as the companies: the opening, the words, then the photos and films. */
export const TITLE2 = ['Achievements', 'and projects'];
const PLAY = '<i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg></i>', yt = v => `https://www.youtube.com/watch?v=${v}`;
const film = (v, img, label) => `<figure class="film-card"><a href="${yt(v)}" data-yt="${v}" aria-label="${label}"><img src="../assets/img/desk/${img}.webp" width="1280" height="720" alt="">${PLAY}</a></figure>`;
const pic = (n, w, h, alt) => `<img src="../assets/img/desk/${n}.webp" width="${w}" height="${h}" alt="${alt}">`;
const facts = (...f) => `<dl>${f.map(([t, d]) => `<dt>${t}</dt><dd><b>${d}</b></dd>`).join('')}</dl>`;
const session = (n, v, t) => `<li><a href="${yt(v)}">${pic('session-' + n, 640, 360, '')}<span><small>Session ${n}</small><b>${t}</b></span></a></li>`;
export const MORE = [
  { slug: 'yantra', name: 'Yantra 9.0', big: 'Yantra 9.0', stack: ['Yantra', '9.0'], role: 'Winner, Teens', line: 'A robotics and technology competition.',
    chapters: [
      { side: 'left', html: '<h3>We came from Sudurpashchim and won.</h3><p>Yantra 9.0 is a robotics and technology competition. Our team was called the Roborangers.</p>' + facts(['Result', 'Winner, Teens category'], ['Date', '11–12 February 2024']) },
      { side: 'show', html: `<div class="tall">${pic('yantra-me', 1200, 1600, 'Bishal Bhatta holding the team’s robot in front of the Yantra 9.0 banner')}${pic('yantra-team', 1200, 1600, 'The Roborangers team celebrating beside the results screen')}</div>` }] },
  { slug: 'hult-prize', name: 'Hult Prize', big: 'Hult Prize', stack: ['Hult', 'Prize'], role: 'Second runner-up', line: 'Pitching MITRA as a business.',
    chapters: [
      { side: 'left', html: '<h3>We pitched MITRA and finished third of nine teams.</h3><p>Over six sessions we turned it into a business plan for practical STEM and robotics in schools.</p>' + facts(['Result', 'Second runner-up'], ['Place', 'King’s College'], ['Year', '2026']) },
      { side: 'show', html: `<div class="tall">${pic('hult-pitch', 1200, 1600, 'Bishal Bhatta pitching MITRA with a microphone in front of the slides')}${pic('hult-team', 1200, 1600, 'Two members of the MITRA team at their table, with the MITRA name plate')}</div>` }] },
  { slug: 'edtech-roundtable', name: 'Nepal’s First EdTech Roundtable', big: 'Nepal’s First EdTech Roundtable', lines: ['Nepal’s First', 'EdTech Roundtable'], stack: ['Nepal’s', 'First EdTech', 'Roundtable'], role: 'Event Coordinator', line: 'How technology can reach rural schools.',
    chapters: [
      { side: 'left', html: '<h3>Educators from across Nepal, at one table.</h3><p>We talked about how technology and AI can reach rural schools. Organised by Note Swift.</p>' + facts(['Role', 'Event Coordinator'], ['Place', 'Mahendranagar'], ['Date', '8 April 2025']) },
      { side: 'show', html: `<div class="one panel">${pic('round-panel', 1280, 593, 'All seven panelists seated on the stage of Nepal’s First EdTech Roundtable')}</div>` },
      { side: 'show', html: film('v1naN9ubvs4', 'teaser', 'Play the teaser') },
      { side: 'right', html: `<h3>Three sessions to watch.</h3><ol class="list">${session(1, 'KST1DOhvrL0', 'Understanding the current educational landscape of Nepal')}${session(2, 'sjZ4zmFNsbA', 'The role of EdTech')}${session(3, 'x4ueHza4ND8', 'The future of education')}</ol>` },
      { side: 'show', html: `<div class="one">${pic('round-me', 1500, 844, 'Bishal Bhatta speaking into a microphone at the roundtable')}</div>` }] },
  { slug: 'sapanako-udaan', name: 'सपनाको उडान २०८२', big: 'सपनाको उडान', lines: ['Where Dreams', 'Take Off'], stack: ['Where', 'Dreams', 'Take Off'], tag: 1, line1: 'Where Dreams Take Off', en: 'Where Dreams Take Off', role: 'Event Director', line: 'A day for students finishing SEE and +2.',
    chapters: [
      { side: 'left', html: '<h3>About 600 students came to explore careers.</h3><p>A day in Sudurpashchim for students finishing SEE and +2, and a stage to show what they can do. Organised by Note Swift with SARC Education Foundation.</p>' + facts(['Role', 'Event Director'], ['Place', 'Bhimdatta, Kanchanpur'], ['Date', '4 July 2025']) },
      { side: 'show', html: `<div class="one">${pic('udaan-crowd', 1800, 1200, 'A volunteer in a Sapanako Udaan 2082 shirt watching a full hall')}</div>` },
      { side: 'show', html: `<div class="one">${pic('udaan-award', 1400, 933, 'Bishal Bhatta and a police officer holding a certificate on the stage')}</div>` }] },
  { slug: 'research', name: 'Published research', big: 'Research', stack: ['Research'], role: 'First author', line: 'Embark Research Review, Volume 2.',
    chapters: [
      { side: 'left', html: '<h3>Bringing digital learning to rural schools.</h3><p>A case study on Note Swift, written with three co-authors, about schools with little internet and few devices.</p>' + facts(['Role', 'First author'], ['Date', 'April 2026']) + '<button class="out" type="button" data-read>Read the case study</button>' },
      { side: 'show', html: `<div class="one near">${pic('growth-forum', 1000, 1117, 'Bishal Bhatta in front of the Growth Forum Nepal backdrop, when the review was published')}</div>` }] },
  { slug: 'sangat', name: 'सङ्गत', big: 'सङ्गत', stack: ['सङ्गत'], ne: 1, en: 'Sangat, a documentary', role: 'Director', line: 'एक जनचेतनामूलक वृत्तचित्र', line2: 'Sangat, an awareness documentary',
    chapters: [
      { side: 'left', html: '<h3>A documentary about drug abuse.</h3><p>I wrote, directed and led this awareness film, made with Sachetana Bal Club.</p>' + facts(['Role', 'Script Writer, Director and Project Lead'], ['Year', '2022']) },
      { side: 'show', html: film('WqgNwSobvoI', 'sangat', 'Play the documentary') }] }
];
// the last words on the page, on a note under the lamp
export const NEXT = 'next…';
export const SPLIT = COMPANIES.length, ITEMS = [...COMPANIES, ...MORE];
