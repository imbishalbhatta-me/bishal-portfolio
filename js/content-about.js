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
      role: "Co-Founder",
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
      contribution: "Took part with the Roborangers of Sudurpashchim, and the team won.",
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
  /* Everything on /media. In the admin: Pages > Media & Press.
     downloads: a JPG, PNG or WebP photo joins the photo wall (first in the
     list, first on the wall). PDFs, the logo and the signature
     are listed beside the biography. The two PDFs are made separately. */
  bios: [
    {
      "id": "short",
      "label": "Short",
      "text": "Bishal Bhatta is an education professional and entrepreneur from Belauri, Nepal. He is a Director at Note Swift, the Founder of MITRA Learning Solutions, the Co-Founder of OFFSCRIPT and a Strategic Advisor at VUMO Group. His work brings together education, entrepreneurship and innovation."
    },
    {
      "id": "standard",
      "label": "Medium",
      "text": "Bishal Bhatta is an education professional and entrepreneur from Belauri, a small village in Kanchanpur, Sudurpashchim. He works where education, entrepreneurship and innovation meet.\n\nHe is a Director at Note Swift, a digital learning platform where he was earlier Director of Academics and Chief Operating Officer. He founded MITRA Learning Solutions, which is developing robotics kits for hands-on STEM learning in schools, and co-founded OFFSCRIPT, a media platform for business stories. He also advises VUMO Group on strategy.\n\nHis team won the Teens category of Yantra 9.0 in 2024, and in 2026 his team took MITRA to second runner-up in the Hult Prize at King’s College."
    },
    {
      "id": "extended",
      "label": "Long",
      "text": "Bishal Bhatta is an education professional and entrepreneur from Belauri, a small village in Kanchanpur, Sudurpashchim. Growing up there showed him how much depends on the opportunities that reach you, and that idea still runs through his work in education, entrepreneurship and innovation.\n\nHe joined Note Swift, a digital learning platform, in 2023. He was its Director of Academics and then its Chief Operating Officer, and he is still a Director today. He is the Founder of MITRA Learning Solutions, which is developing robotics kits, guidebooks and teacher support for hands-on STEM learning in schools. He co-founded OFFSCRIPT, a media platform that tells the stories behind Nepali businesses, and is a non-executive Strategic Advisor at VUMO Group.\n\nIn 2024 his team, the Roborangers of Sudurpashchim, won the Teens category of Yantra 9.0. In 2025 he coordinated Nepal’s First EdTech Roundtable in Mahendranagar. In 2026 he was first author of a case study on rural schools in the Embark Research Review, and his team took MITRA to second runner-up in the Hult Prize at King’s College. He also wrote and directed सङ्गत, a 2022 awareness documentary about drug abuse.\n\nHe studies Computer Science with Artificial Intelligence at King’s College, Kathmandu, and speaks Nepali and English."
    }
  ],

  downloads: [
    {
      "title": "Growth Forum Nepal",
      "detail": "1432 × 1600",
      "file": "assets/media/bishal-bhatta-growth-forum.jpg",
      "image": "assets/img/media/growth-forum.webp",
      "w": 1432,
      "h": 1600,
      "alt": "Bishal Bhatta in a checked blazer in front of the Growth Forum Nepal wall"
    },
    {
      "title": "On the panel, 2025",
      "detail": "1920 × 1080",
      "file": "assets/media/bishal-bhatta-roundtable.jpg",
      "image": "assets/img/media/roundtable.webp",
      "w": 1920,
      "h": 1080,
      "alt": "Bishal Bhatta speaking into a microphone in a brown suit"
    },
    {
      "title": "Note Swift portrait",
      "detail": "1066 × 1600",
      "file": "assets/media/bishal-bhatta-note-swift.jpg",
      "image": "assets/img/media/note-swift.webp",
      "w": 1066,
      "h": 1600,
      "alt": "Bishal Bhatta with folded arms in a black Note Swift shirt"
    },
    {
      "title": "At the desk",
      "detail": "1448 × 1086",
      "file": "assets/media/bishal-bhatta-desk.jpg",
      "image": "assets/img/media/desk.webp",
      "w": 1448,
      "h": 1086,
      "alt": "Bishal Bhatta smiling at a wooden desk in a cream sweater"
    },
    {
      "title": "Black and white portrait",
      "detail": "822 × 845",
      "file": "assets/media/bishal-bhatta-studio-bw.jpg",
      "image": "assets/img/media/studio-bw.webp",
      "w": 822,
      "h": 845,
      "alt": "Black and white portrait of Bishal Bhatta smiling"
    },
    {
      "title": "At work",
      "detail": "1066 × 1600",
      "file": "assets/media/bishal-bhatta-at-work.jpg",
      "image": "assets/img/media/at-work.webp",
      "w": 1066,
      "h": 1600,
      "alt": "Bishal Bhatta working on a laptop in an armchair"
    },
    {
      "title": "Biography",
      "detail": "PDF, one page",
      "file": "assets/media/bishal-bhatta-biography.pdf?v=2"
    },
    {
      "title": "Fact sheet",
      "detail": "PDF, one page",
      "file": "assets/media/bishal-bhatta-fact-sheet.pdf?v=2"
    },
    {
      "title": "B logo",
      "detail": "PNG",
      "file": "assets/media/bishal-bhatta-logo-mark.png"
    },
    {
      "title": "Signature",
      "detail": "PNG",
      "file": "assets/media/bishal-bhatta-signature.png"
    }
  ],

  publications: [
    {
      "type": "Event film",
      "title": "Nepal’s First EdTech Roundtable",
      "outlet": "How technology can reach rural schools",
      "year": "2025",
      "url": "https://www.youtube.com/watch?v=v1naN9ubvs4",
      "image": "assets/img/media/teaser.webp",
      "action": "Watch the teaser",
      "more": [
        [
          "Session 1",
          "https://www.youtube.com/watch?v=KST1DOhvrL0"
        ],
        [
          "Session 2",
          "https://www.youtube.com/watch?v=sjZ4zmFNsbA"
        ],
        [
          "Session 3",
          "https://www.youtube.com/watch?v=x4ueHza4ND8"
        ]
      ]
    },
    {
      "type": "Documentary",
      "title": "सङ्गत",
      "outlet": "An awareness film about drug abuse, written and directed by Bishal",
      "year": "2022",
      "url": "https://www.youtube.com/watch?v=WqgNwSobvoI",
      "image": "assets/img/media/sangat.webp",
      "action": "Watch the film"
    },
    {
      "type": "Research",
      "title": "Bridging the Digital Divide in Rural Schools",
      "outlet": "Case study in the Embark Research Review. Bishal is the first author",
      "year": "2026",
      "url": "work/#research",
      "image": "assets/img/media/paper.webp",
      "action": "Read the case study"
    }
  ],

  achievements: [
    {
      "year": "2024",
      "title": "Yantra 9.0",
      "result": "Winner, Teens",
      "text": "With the Roborangers of Sudurpashchim.",
      "image": "yantra",
      "href": "work/#yantra"
    },
    {
      "year": "2026",
      "title": "Hult Prize",
      "result": "Second runner-up",
      "text": "Third of nine teams at King’s College, with MITRA.",
      "image": "hult",
      "href": "work/#hult-prize"
    },
    {
      "year": "2025",
      "title": "Nepal’s First EdTech Roundtable",
      "result": "Event Coordinator",
      "text": "Organised by Note Swift in Mahendranagar.",
      "image": "round",
      "href": "work/#edtech-roundtable"
    },
    {
      "year": "2025",
      "title": "सपनाको उडान २०८२",
        "english": "Where Dreams Take Off",
      "result": "About 600 students",
      "text": "A career day by Note Swift and SARC Education Foundation.",
      "image": "udaan",
      "href": "work/#sapanako-udaan"
    }
  ],

  /* "Topic: what it covers" */
  topics: [
    "Business & Entrepreneurship: How businesses start, grow, make decisions, and create value.",
    "Education & Learning: Improving education, practical learning, and creating opportunities for students.",
    "Innovation & Technology: New ideas, emerging technologies, product development, and solving real problems.",
    "People, Stories & Personal Growth: Inspiring journeys, leadership, experiences, and lessons from everyday life."
  ],

  email: "imbishalbhatta@gmail.com"
};
