/* ==========================================================================
   WORK CONTENT
   --------------------------------------------------------------------------
   Everything on /work and the four case studies (/work/<slug>/) comes from
   here. Rules used throughout:
     - Only verified facts. Leave a field null or [] to hide it; empty
       outcome and gallery lists show an honest "to be added" note.
     - Current roles and previous roles are kept apart.
     - Planned work is labelled as planned, never as done.
     - `gallery` takes real photos only: { src (no extension, .webp + .jpg),
       w, h, alt, caption }. Paths are written from the site root.
   ========================================================================== */

window.SITE = window.SITE || {};

window.SITE.work = {

  projects: [
    {
      slug: "note-swift",
      name: "Note Swift",
      legalName: "Note Swift Pvt. Ltd.",
      wordmark: "Note Swift",
      category: ["Education", "EdTech", "Digital Learning"],
      role: "Director, Board of Directors",
      previousRole: "Director of Academics & Chief Operating Officer",
      status: null,
      headline: "Making learning more accessible.",
      summary: "An online learning platform focused on bringing digital learning resources, academic support and educational opportunities together in one place.",
      involvement: "Currently serving as a Director on the Board of Note Swift Pvt. Ltd. Previously served as Director of Academics and Chief Operating Officer, contributing to academic leadership and educational operations.",
      url: "https://noteswift.in",
      urlLabel: "noteswift.in",
      plate: "a",
      image: { src: "assets/img/work/noteswift-site", w: 1600, h: 1000, alt: "Screenshot of the Note Swift website homepage, noteswift.in" },
      context: [
        "Learning resources, academic support and educational opportunities are often scattered across many places, and not every student can reach all of them.",
        "Note Swift is built around a simple aim: bring them together on one online platform and make digital learning more accessible."
      ],
      approach: [
        "An online learning platform that gathers digital learning resources, academic support and educational opportunities in one place, with accessibility as the guiding priority."
      ],
      contribution: {
        current: {
          label: "Now · Board of Directors",
          text: "I serve as a Director on the Board of Note Swift Pvt. Ltd."
        },
        previous: {
          label: "Previously · Director of Academics & Chief Operating Officer",
          text: "Before joining the Board, I served as Director of Academics and Chief Operating Officer.",
          list: ["Academic leadership", "Educational operations", "Development of accessible learning resources"]
        }
      },
      journey: [
        { when: "Previously", title: "Director of Academics & Chief Operating Officer", text: "Academic leadership, educational operations, and the development of accessible learning resources." },
        { when: "Now", title: "Director, Board of Directors", text: "Serving on the Board of Note Swift Pvt. Ltd." }
      ],
      outcomes: [],
      gallery: [
        { src: "assets/img/work/noteswift-site", w: 1600, h: 1000, alt: "The Note Swift website homepage on a desktop screen", caption: "Website · desktop · Dec 2026" },
        { src: "assets/img/work/noteswift-site-mobile", w: 600, h: 1298, alt: "The Note Swift website homepage on a phone screen", caption: "Mobile · Dec 2026" }
      ],
      links: [{ label: "Official website", value: "noteswift.in", url: "https://noteswift.in" }]
    },

    {
      slug: "mitra-learning-solutions",
      name: "MITRA Learning Solutions",
      wordmark: "MITRA",
      wordmarkLight: "Learning Solutions",
      category: ["STEM Education", "Robotics", "Innovation"],
      role: null,
      relationship: "Involved in the MITRA concept and its practical STEM education direction",
      previousRole: null,
      status: null,
      headline: "Bringing practical STEM learning into classrooms.",
      summary: "An initiative focused on making practical STEM education more accessible through robotics, electronics, project-based learning, learning kits, and teacher support.",
      involvement: "I have been involved in the MITRA concept and its practical STEM education direction, including MITRA-related work for the Hult Prize focused on robotics learning access for school students.",
      url: "https://mitra-learning.vercel.app",
      urlLabel: "mitra-learning.vercel.app",
      plate: "b",
      image: { src: "assets/img/work/mitra-site", w: 1600, h: 1000, alt: "Screenshot of the MITRA Learning Solutions website homepage" },
      context: [
        "For many school students, science and technology stay on the page. Robotics and electronics are rarely something they get to hold, build and test for themselves.",
        "MITRA starts from the idea that practical, hands-on STEM learning should be within reach of more classrooms."
      ],
      approach: [
        "Robotics and electronics as the way in, project-based learning as the method, and learning kits and teacher support so the learning can happen inside regular classrooms.",
        "Its website presents the work as hands-on STEM and robotics kits, guidebooks and video tutorials for schools in Nepal."
      ],
      contribution: {
        current: {
          label: "Concept & educational direction",
          text: "My involvement is in the MITRA concept and its practical STEM education direction.",
          list: ["The MITRA concept", "Practical STEM education direction", "MITRA-related work for the Hult Prize, on robotics learning access for school students"]
        },
        previous: null
      },
      journey: [
        { when: "Hult Prize", title: "MITRA-related concept", text: "Work connected to the Hult Prize, focused on practical STEM education and robotics learning access for school students." }
      ],
      outcomes: [],
      gallery: [
        { src: "assets/img/work/mitra-site", w: 1600, h: 1000, alt: "The MITRA Learning Solutions website homepage on a desktop screen", caption: "Website · desktop · Dec 2026" },
        { src: "assets/img/work/mitra-site-mobile", w: 600, h: 1298, alt: "The MITRA Learning Solutions website homepage on a phone screen", caption: "Mobile · Dec 2026" }
      ],
      links: [{ label: "Project website", value: "mitra-learning.vercel.app", url: "https://mitra-learning.vercel.app" }]
    },

    {
      slug: "vumo-group",
      name: "VUMO Group",
      wordmark: "VUMO",
      wordmarkLight: "Group",
      category: ["Business", "Strategy", "Advisory"],
      role: "Business Advisor",
      previousRole: null,
      status: null,
      headline: "Strategy, decisions and business thinking.",
      summary: "Work involving business strategy development, organisational decision-making, and business advisory.",
      involvement: "I serve as a Business Advisor to VUMO Group, contributing to business strategy development and organisational decision-making.",
      url: null,
      plate: "c",
      context: [
        "Growing organisations face a steady stream of decisions about direction, priorities and how the business should work. Advisory work is about helping those decisions get made with clear thinking."
      ],
      approach: [
        "Contributing a business strategy perspective to the organisation's thinking and decision-making, as an advisor rather than an operator."
      ],
      contribution: {
        current: {
          label: "Now · Business Advisor",
          text: "As a Business Advisor to VUMO Group, I contribute to:",
          list: ["Business strategy development", "Organisational decision-making", "Business advisory"]
        },
        previous: null
      },
      journey: [
        { when: "Now", title: "Business Advisor", text: "Advisory work across business strategy and organisational decisions." }
      ],
      outcomes: [],
      gallery: [],
      links: []
    },

    {
      slug: "offscript",
      name: "OFFSCRIPT",
      wordmark: "OFFSCRIPT",
      category: ["Media", "Entrepreneurship", "Business Storytelling"],
      role: null,
      relationship: "Developing the initiative",
      previousRole: null,
      status: "In development",
      headline: "Every business has a story worth understanding.",
      summary: "A developing media initiative exploring businesses, entrepreneurship, innovation, experiences, and the lessons behind building something meaningful.",
      involvement: "OFFSCRIPT is a media initiative I am developing. Its intended direction includes business storytelling, short-form content, podcasts, and other media formats.",
      url: null,
      plate: "d",
      context: [
        "Behind every business are decisions, mistakes, turning points and lessons that rarely make it into the headlines. Those stories are often the most useful part for anyone trying to build something themselves."
      ],
      approach: [
        "A media platform built around business storytelling: looking at businesses, entrepreneurship, innovation and experiences, and the lessons behind them."
      ],
      contribution: {
        current: {
          label: "Now · Developing the initiative",
          text: "I am developing OFFSCRIPT, shaping what it covers and the formats it will use."
        },
        previous: null
      },
      journey: [
        { when: "Now", title: "In development", text: "Shaping the idea, the subjects it explores, and its visual identity." },
        { when: "Planned", title: "Intended formats", text: "Business storytelling, short-form content, podcasts, and other media formats. These are planned, not yet published." }
      ],
      outcomes: [],
      gallery: [],
      links: []
    }
  ],

  /* ---------- Other experiences & contributions (timeline) ----------
     year: only when confirmed; otherwise null and the timeline shows the
     details line instead. Order = order on the timeline. */
  other: [
    {
      title: "Roborangers of Sudurpashchim",
      year: "2024",
      meta: "Yantra 9.0 Teens",
      text: "Part of the robotics team experience at Yantra 9.0 Teens, where the team achieved recognition at the event.",
      url: null
    },
    {
      title: "Hult Prize / MITRA",
      meta: "Practical STEM education and robotics learning access for school students",
      text: "Involvement in the MITRA-related concept and its educational direction.",
      url: null
    },
    {
      title: "Anti-Drug Awareness Documentary",
      meta: "Documentary",
      text: "Contributed scriptwriting and acting to an awareness documentary on drug abuse.",
      url: null
    },
    {
      title: "Embark Research Review",
      meta: "Publication",
      text: "Published a research case study in Embark Research Review (ERR).",
      url: null
    }
  ],

  /* ---------- Areas of work ---------- */
  areas: [
    { title: "Education", topics: ["Digital Learning", "Educational Accessibility", "Academic Development", "STEM Education", "Learning Innovation"] },
    { title: "Entrepreneurship", topics: ["Business Strategy", "Product Development", "Organisational Decision-Making", "Building Initiatives", "Business Development"] },
    { title: "Innovation", topics: ["Technology", "Robotics", "Practical Experimentation", "Creative Problem-Solving", "New Ideas and Approaches"] }
  ]
};
