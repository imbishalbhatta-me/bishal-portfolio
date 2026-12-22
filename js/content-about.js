/* ==========================================================================
   ABOUT & MEDIA CONTENT
   --------------------------------------------------------------------------
   Everything on /about and /media comes from here. Edit text, add photos,
   add links. Rules used throughout:
     - Only verified facts (from Bishal's Media & Professional Fact Sheet).
     - Leave a field null to hide it. Nothing is shown as a placeholder.
     - Image paths are written from the site root (assets/...); the pages
       add the right prefix themselves.
   ========================================================================== */

window.SITE = window.SITE || {};

window.SITE.about = {

  /* ---------- 02 · Story: five chapters ---------- */
  /* Text only: this part of the page carries no images (2026-12-21 brief). */
  story: [
    {
      title: "The Beginning",
      text: [
        "I grew up in a small village in Sudurpashchim, Nepal.",
        "Looking back, the place I come from taught me how much depends on exposure: on what you get to see, who you get to meet, and which opportunities happen to reach you. That thought has stayed with me ever since."
      ],
      image: null
    },
    {
      title: "Finding Curiosity",
      text: [
        "Somewhere along the way, curiosity turned into direction. Education, technology, leadership, and entrepreneurship stopped being separate subjects and started to look like different ways of asking the same question: how do things work, and how could they work better?"
      ],
      image: null
    },
    {
      title: "Learning Through Experience",
      text: [
        "Most of what I know, I learned by doing. Robotics took me to Yantra 9.0 Teens in 2024 with the Roborangers of Sudurpashchim. I contributed to an anti-drug awareness documentary through scriptwriting and acting.",
        "Youth leadership, educational initiatives, and community work kept teaching me the same lesson: an idea only starts to matter once people become part of it."
      ],
      image: null
    },
    {
      title: "Building and Contributing",
      text: [
        "Over time, learning turned into responsibility. At Note Swift I served as Director of Academics and Chief Operating Officer, working on academic leadership, educational operations, and accessible learning resources. Today I serve on its Board of Directors.",
        "I advise VUMO Group on business strategy and organisational decision-making, and I'm building MITRA Learning Solutions, focused on practical STEM education, and OFFSCRIPT, a media platform for business stories and entrepreneurship. Along the way, I also published a research case study in the Embark Research Review."
      ],
      image: null
    },
    {
      title: "Still Becoming",
      text: [
        "Right now I'm thinking about learning accessibility, product development, technology-enabled learning, youth leadership, and how to build initiatives and learning ecosystems that last.",
        "I haven't figured it all out, and I don't expect to. Not done yet. Not even close."
      ],
      image: null
    }
  ],

  /* ---------- 03 · What I do ---------- */
  areas: [
    {
      title: "Education",
      image: "assets/img/drives-education.webp",
      alt: "Three students working together with a laptop and notes",
      text: "Making learning more accessible, practical, and meaningful.",
      involvement: "Academic leadership and accessible learning resources at Note Swift, and practical STEM learning through MITRA Learning Solutions."
    },
    {
      title: "Entrepreneurship",
      image: "assets/img/drives-business.webp",
      alt: "A presenter talking a team through a sales chart in a meeting room",
      text: "Exploring business models, strategy, and opportunities.",
      involvement: "Business strategy and organisational decision-making as a Strategic Advisor to VUMO Group, and building new initiatives from the ground up."
    },
    {
      title: "Innovation",
      image: "assets/img/drives-innovation.webp",
      alt: "Three children building a small robot car with exposed wiring",
      text: "Turning ideas into practical initiatives and real-world solutions.",
      involvement: "Robotics and electronics, project-based learning, and telling the stories behind business and innovation through OFFSCRIPT."
    }
  ],

  /* Organisations (fact-sheet wording). Add `url` when a public link exists.
     logo / logoDark: official logo files only (light-theme and dark-theme
     versions), with logoW/logoH. Without a logo the name is set in type. */
  organisations: [
    {
      id: "note-swift", name: "Note Swift",
      role: "Director, Board of Directors",
      category: "Education | EdTech",
      text: "An online learning platform focused on making educational resources and digital learning more accessible. Previously Director of Academics and Chief Operating Officer.",
      logo: "assets/img/logos/note-swift-mark.png", logoDark: "assets/img/logos/note-swift-mark-white.png", logoW: 312, logoH: 206,
      url: "https://noteswift.in", urlLabel: "noteswift.in"
    },
    {
      id: "mitra", name: "MITRA Learning Solutions", wordmark: "MITRA", wordmarkLight: "Learning Solutions",
      role: "Founder",
      category: "STEM Education",
      text: "An initiative focused on practical STEM education through robotics, electronics, project-based learning, and teacher support.",
      logo: "assets/img/logos/mitra-logo.png", logoDark: "assets/img/logos/mitra-logo-white.png", logoW: 584, logoH: 96,
      url: "https://mitra-learning.vercel.app", urlLabel: "mitra-learning.vercel.app"
    },
    {
      id: "vumo-group", name: "VUMO Group", wordmark: "VUMO", wordmarkLight: "Group",
      role: "Strategic Advisor",
      category: "Business | Strategy",
      text: "Business strategy development, organisational decision-making, and business advisory work.",
      url: null
    },
    {
      id: "offscript", name: "OFFSCRIPT",
      role: "Founder",
      category: "Media | Business | Innovation",
      text: "A developing media platform focused on business stories, entrepreneurship, innovation, experiences, and learning.",
      url: null
    }
  ],

  /* ---------- 04 · Experience & milestones ----------
     year: a year or "Now". When unknown, leave null and the `kind` label
     shows in its place. Add `url` and `image` when available. */
  milestones: [
    {
      year: "Now", kind: "Leadership",
      title: "Board of Directors",
      org: "Note Swift Pvt. Ltd.",
      text: "Serving on the Board after leading academics and operations.",
      contribution: "Previously Director of Academics and Chief Operating Officer: academic leadership, educational operations, and the development of accessible learning resources.",
      url: null
    },
    {
      year: "Now", kind: "Advisory",
      title: "Strategic Advisor",
      org: "VUMO Group",
      text: "Advisory work across strategy and organisational decisions.",
      contribution: "Business strategy development and organisational decision-making.",
      url: null
    },
    {
      year: "2024", kind: "Robotics",
      title: "Yantra 9.0 Teens",
      org: "Roborangers of Sudurpashchim",
      text: "A national-level robotics event for young builders.",
      contribution: "Participated with the Roborangers of Sudurpashchim, whose team achieved recognition at the event.",
      url: null
    },
    {
      year: null, kind: "STEM",
      title: "Hult Prize",
      org: "MITRA Learning Solutions",
      text: "Involvement with the Hult Prize through MITRA Learning Solutions.",
      contribution: null,
      url: null
    },
    {
      year: null, kind: "Research",
      title: "Research case study",
      org: "Embark Research Review (ERR)",
      text: "Published a research case study.",
      contribution: null,
      url: null
    },
    {
      year: null, kind: "Film",
      title: "Anti-drug awareness documentary",
      org: "Documentary",
      text: "An awareness documentary on drug abuse.",
      contribution: "Contributed through scriptwriting and acting.",
      url: null
    }
  ],

  /* ---------- 05 · Perspectives ----------
     The questions Bishal keeps returning to. Add `text` (his own view, in
     his words) and optionally `url` to a post or article on the topic. */
  perspectiveQuote: "I believe meaningful work begins with curiosity, grows through action, and improves through continuous learning.",
  perspectives: [
    { topic: "Education", question: "What would it take for learning to feel practical, accessible, and worth showing up for?", text: null, url: null },
    { topic: "Entrepreneurship", question: "How does a good idea become an initiative that lasts, and that people trust enough to join?", text: null, url: null },
    { topic: "Learning through experimentation", question: "Why do we often learn more from building something imperfect than from waiting for the perfect plan?", text: null, url: null },
    { topic: "Innovation and problem-solving", question: "How can technology solve real problems close to home instead of only looking impressive?", text: null, url: null },
    { topic: "Lessons from building", question: "What changes when an idea meets real people, real budgets, and real deadlines?", text: null, url: null },
    { topic: "Still figuring out", question: "How do you keep many interests alive without losing depth in any of them?", text: null, url: null }
  ],

  /* ---------- 06 · Visual journal ----------
     Only real photographs of Bishal's life and work. Add entries as photos
     arrive: provide `src` without extension (both .webp and .jpg needed),
     `w` and `h` in pixels, and a category from `galleryCategories`. */
  galleryCategories: ["Portraits", "Events & Speaking", "Projects & Activities", "Work & Collaborations", "Behind the Scenes"],
  gallery: [
    {
      src: "assets/img/about/street-portrait", w: 800, h: 1336,
      category: "Portraits",
      alt: "Black-and-white full-length portrait of Bishal Bhatta in a checked blazer, smiling on a street",
      caption: "Portrait", date: null, event: null
    },
    {
      src: "assets/img/about/studio-portrait", w: 822, h: 845,
      category: "Portraits",
      alt: "Black-and-white studio portrait of Bishal Bhatta against a dark backdrop",
      caption: "Studio portrait", date: null, event: null
    }
  ]
};

window.SITE.media = {
  /* ---------- Biographies (copy-ready) ---------- */
  bios: [
    {
      id: "short", label: "Short bio", hint: "about 50 words",
      text: "Bishal Bhatta is an education professional and entrepreneur from Nepal working across education, entrepreneurship, and innovation. He serves on the Board of Directors of Note Swift Pvt. Ltd., advises VUMO Group on business strategy, and is building MITRA Learning Solutions, a practical STEM education initiative, and OFFSCRIPT, a developing media platform."
    },
    {
      id: "standard", label: "Standard bio", hint: "about 130 words",
      text: "Bishal Bhatta is an education professional and entrepreneur from Nepal whose work sits at the intersection of education, entrepreneurship, and innovation. He is interested in building initiatives, developing educational solutions, exploring business ideas, and creating opportunities through learning.\n\nHe serves on the Board of Directors of Note Swift Pvt. Ltd., an online learning platform focused on making educational resources more accessible, where he previously served as Director of Academics and Chief Operating Officer. He is also a Strategic Advisor to VUMO Group, contributing to business strategy and organisational decision-making.\n\nAlongside these roles, he is building MITRA Learning Solutions, an initiative focused on practical STEM education through robotics and project-based learning, and OFFSCRIPT, a developing media platform for business stories, entrepreneurship, and innovation."
    },
    {
      id: "extended", label: "Extended bio", hint: "about 300 words",
      text: "Bishal Bhatta is an education professional and entrepreneur from Nepal working across education, entrepreneurship, and innovation. Having grown up in a small village in Sudurpashchim, he is interested in how exposure and opportunity shape what young people believe is possible, and in building initiatives, educational solutions, and business ideas that widen those opportunities through learning and innovation.\n\nBishal serves on the Board of Directors of Note Swift Pvt. Ltd., an online learning platform focused on making educational resources and digital learning more accessible. Before joining the Board, he served as Director of Academics and Chief Operating Officer, contributing to academic leadership, educational operations, and the development of accessible learning resources. He is also a Strategic Advisor to VUMO Group, where he is involved in business strategy development, organisational decision-making, and advisory work.\n\nHe is building MITRA Learning Solutions, an initiative focused on practical STEM education through robotics, electronics, project-based learning, and teacher support, and OFFSCRIPT, a developing media platform focused on business stories, entrepreneurship, innovation, experiences, and learning.\n\nBishal has published a research case study in the Embark Research Review (ERR) and contributed to an anti-drug awareness documentary through scriptwriting and acting. In 2024 he took part in Yantra 9.0 Teens with the Roborangers of Sudurpashchim, whose team achieved recognition at the event.\n\nHis interests include learning accessibility, entrepreneurship and business development, organisational strategy, product development, practical STEM education and robotics, technology-enabled learning, youth leadership, and business storytelling. He speaks Nepali and English, and believes meaningful work begins with curiosity, grows through action, and improves through continuous learning."
    }
  ],

  /* ---------- Fact sheet ---------- */
  facts: [
    { k: "Full name", v: "Bishal Bhatta" },
    { k: "Professional description", v: "Education professional and entrepreneur working across education, entrepreneurship, and innovation. His interests include building initiatives, developing educational solutions, exploring business ideas, and creating opportunities through learning and innovation." },
    { k: "Primary areas of work", list: ["Education and Learning", "Entrepreneurship and Business Strategy", "Innovation and Technology", "STEM Education and Robotics", "Youth Development and Leadership", "Digital Learning and Educational Initiatives", "Media and Business Storytelling"] },
    { k: "Current professional roles", list: ["Director, Board of Directors — Note Swift Pvt. Ltd. (previously Director of Academics and Chief Operating Officer)", "Strategic Advisor — VUMO Group"] },
    { k: "Organisations and initiatives", list: ["Note Swift — online learning platform making educational resources and digital learning more accessible", "MITRA Learning Solutions — practical STEM education through robotics, electronics, project-based learning, and teacher support", "VUMO Group — business strategy and advisory", "OFFSCRIPT — developing media platform for business stories, entrepreneurship, innovation, experiences, and learning"] },
    { k: "Location", v: "Nepal" },
    { k: "Languages", v: "Nepali, English" },
    { k: "Professional interests", list: ["Improving education and learning accessibility", "Entrepreneurship and business development", "Organisational strategy and decision-making", "Product development", "Practical STEM education and robotics", "Technology-enabled learning", "Youth leadership and opportunities", "Business storytelling and entrepreneurial experiences", "Building sustainable initiatives and learning ecosystems"] },
    { k: "Publications", list: ["Research case study — Embark Research Review (ERR)"] },
    { k: "Official website", v: "bishalbhatta.name.np", href: "https://bishalbhatta.name.np" },
    { k: "LinkedIn", v: "linkedin.com/in/bishal-bhatta-42a20b34a", href: "https://www.linkedin.com/in/bishal-bhatta-42a20b34a/" },
    { k: "Media contact", v: "imbishalbhatta@gmail.com", href: "mailto:imbishalbhatta@gmail.com" }
  ],

  /* ---------- Downloads ----------
     Every `file` must exist in the project. Set file: null to show the item
     as "on request" (it then links to the media email instead). */
  downloads: [
    { title: "Official portrait", detail: "Black and white · JPG · 810 × 1456", file: "assets/media/bishal-bhatta-portrait-bw.jpg" },
    { title: "Official portrait", detail: "Colour · JPG · 810 × 1456", file: "assets/media/bishal-bhatta-portrait-colour.jpg" },
    { title: "Studio portrait", detail: "Black and white · JPG · 822 × 845", file: "assets/media/bishal-bhatta-portrait-studio-bw.jpg" },
    { title: "Official biography", detail: "Short, standard and extended · PDF", file: "assets/media/bishal-bhatta-biography.pdf" },
    { title: "Media fact sheet", detail: "PDF", file: "assets/media/bishal-bhatta-fact-sheet.pdf" },
    { title: "Selected photography", detail: "All portraits · ZIP", file: "assets/media/bishal-bhatta-photos.zip" },
    { title: "Logo mark", detail: "Brand asset · transparent PNG", file: "assets/media/bishal-bhatta-logo-mark.png" },
    { title: "Signature", detail: "Brand asset · transparent PNG", file: "assets/media/bishal-bhatta-signature.png" },
    { title: "Professional CV", detail: "PDF", file: null }
  ],

  /* ---------- Publications & recognition ---------- */
  publications: [
    { type: "Research", title: "Research case study", outlet: "Embark Research Review (ERR)", year: null, url: null },
    { type: "Documentary", title: "Anti-drug awareness documentary", outlet: "Scriptwriting and acting", year: null, url: null },
    { type: "Recognition", title: "Yantra 9.0 Teens", outlet: "Roborangers of Sudurpashchim — team recognised at the event", year: "2024", url: null }
  ],

  /* ---------- Speaking & interview topics ---------- */
  topics: [
    "The Future of Education and Learning in Nepal",
    "Entrepreneurship and Building Initiatives",
    "Innovation Beyond Traditional Education",
    "Practical STEM Education and Technology",
    "Youth Leadership and Opportunities",
    "Learning Through Experimentation",
    "Building Educational Products and Ecosystems",
    "Understanding Businesses and Entrepreneurship in Nepal"
  ],

  email: "imbishalbhatta@gmail.com"
};
