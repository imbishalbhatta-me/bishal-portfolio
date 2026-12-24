/* ==========================================================================
   SITE CONTENT
   --------------------------------------------------------------------------
   Every piece of editable text, link and personal detail for the cards,
   contact details and form lives here. Change a value, save, reload.

   - Leave a value as null (or "") to hide it. Nothing is ever invented:
     a card without a `url` is simply not clickable, an article without a
     `date` shows "Coming soon", an empty email is not shown.
   - Hero, About and closing copy live directly in index.html so search
     engines and no-JS visitors see them immediately.
   ========================================================================== */

window.SITE = {
  person: {
    name: "Bishal Bhatta",
    linkedin: "https://www.linkedin.com/in/bishal-bhatta-42a20b34a/",
    linkedinLabel: "in/bishal-bhatta-42a20b34a",
    email: "imbishalbhatta@gmail.com",
    location: "Kathmandu, Nepal"
  },

  /* Social profiles shown as icons in the footer, in this order. Once the
     admin panel is set up, Profile › Social links replaces this list
     (add, remove, reorder, show or hide, change addresses).
     platform: linkedin | instagram | facebook | x | youtube | github | tiktok | medium | website */
  social: [
    { platform: "linkedin", label: "LinkedIn", url: "https://www.linkedin.com/in/bishal-bhatta-42a20b34a/", visible: true }
  ],

  /* Writing & Notes backend (Supabase). Leave both null until the project
     exists: the site then shows published content from js/content-writing.js
     and hides likes and comments. See supabase/SETUP.md.
     The anon key is designed to be public; NEVER put the service_role key here. */
  supabase: { url: "https://mcodtfdraorjavvrpfuj.supabase.co", anonKey: "sb_publishable_rqbKj20Sls2m8pHFAqfISA_v0Pvq5Lu" },

  /* Page addresses, relative to the site root. On a normal web host the
     folders serve their index.html, so "about/" is enough. */
  routes: { home: "", about: "about/", media: "media/", work: "work/", project: "work/{slug}/",
            writing: "writing/", notes: "notes/", contact: "contact/",
            article: "writing/article/?a={slug}", note: "notes/note/?n={slug}", privacy: "privacy/" },

  /* Optional overrides for the homepage "View All Thoughts" and
     "Explore More Work" CTAs. null = the site's own Writing / Work pages. */
  links: {
    allThoughts: null,   /* null keeps the link on the Writing page */
    moreWork: null   /* null keeps the link on the Work page */
  },

  /* Contact form backend: FormSubmit (formsubmit.co), free, no account.
     Messages are emailed to the address in the endpoint.
     ONE-TIME STEP: the very first message sent from the live site makes
     FormSubmit email imbishalbhatta@gmail.com an "Activate form" link.
     Click it once; every message after that arrives in the inbox.
     After activating, FormSubmit also emails a random alias; swap it in
     for the address below to keep the email out of the page source:
       endpoint: "https://formsubmit.co/ajax/<random-alias>"
     Any other JSON endpoint (Formspree, Web3Forms) also works here.
     If endpoint is empty the form says plainly that it is not connected. */
  form: {
    endpoint: "https://formsubmit.co/ajax/imbishalbhatta@gmail.com",
    accessKey: "",          // only for services that need one (Web3Forms)
    extra: {                // sent along with every message
      _subject: "New message from your portfolio website",
      _template: "table",
      _captcha: "false"
    }
  },

  /* What drives my work */
  drives: [
    {
      title: "Education & Learning",
      text: "Making learning more accessible, practical, and meaningful.",
      image: "assets/img/home/drives-education.webp",
      alt: "A volunteer in a Sapanako Udaan 2082 shirt watching a full hall of students",
      note: "Sapanako Udaan 2082, Bhimdatta",
      href: "work/#sapanako-udaan"
    },
    {
      title: "Business & Entrepreneurship",
      text: "Exploring business models, strategy, and opportunities.",
      image: "assets/img/home/drives-business.webp",
      alt: "Bishal Bhatta pitching MITRA with a microphone in front of the slides",
      note: "Pitching MITRA at the Hult Prize, 2026",
      href: "work/#hult-prize"
    },
    {
      title: "Innovation & Technology",
      text: "Turning ideas into practical initiatives and real-world solutions.",
      image: "assets/img/home/drives-innovation.webp",
      alt: "Bishal Bhatta in a Note Swift shirt, working on a laptop",
      note: "Working on Note Swift",
      href: "work/#note-swift"
    }
  ],

  /* Where I Contribute: one full-width card per organisation, in this order.
     `slug` opens the existing case study at work/<slug>/ (the whole card is
     the link). `logo` = official logo file only (logoW/logoH = its pixel size);
     `logoDark` = the official version for the dark theme (optional);
     `logoBg` = "" (theme surface), "none", "light" or "dark";
     without one the name is set in type in the logo box. `descriptor` is an
     optional short line under the category; `hidden: true` hides a card.
     The admin can manage all of this (Pages > Home > Where I Contribute, or
     Work & Projects when that section follows the projects). */
  projects: [
    {
      id: "note-swift",
      slug: "note-swift",
      name: "Note Swift",
      logo: "assets/img/logos/note-swift-mark.png", logoW: 312, logoH: 206,
      logoDark: "assets/img/logos/note-swift-mark-white.png",
      role: "Former COO & current Director",
      category: "Education | EdTech",
      text: "Contributing to educational initiatives, academic operations, team coordination, and accessible learning resources.",
      url: null
    },
    {
      id: "mitra",
      slug: "mitra-learning-solutions",
      name: "MITRA Learning Solutions",
      logo: "assets/img/logos/mitra-logo.png", logoW: 584, logoH: 96,
      logoDark: "assets/img/logos/mitra-logo-white.png",
      wordmark: "MITRA",
      wordmarkLight: "Learning Solutions",
      role: "Founder",
      category: "Entrepreneurship | STEM Education",
      text: "Building practical STEM learning experiences through robotics kits, educational resources, and hands-on learning initiatives.",
      url: null
    },
    {
      id: "vumo-group",
      slug: "vumo-group",
      name: "VUMO Group",
      wordmark: "VUMO",
      wordmarkLight: "Group",
      role: "Strategic Advisor",
      category: "Business | Strategy",
      text: "Contributing to business strategy development and organizational decision-making.",
      url: null
    },
    {
      id: "offscript",
      slug: "offscript",
      name: "OFFSCRIPT",
      role: "Co-Founder",
      category: "Media | Business | Innovation",
      text: "Building a media platform for business, innovation, and more.",
      url: null
    }
  ],

  /* Thoughts & Perspectives. The first one is the large featured story.
     Add `url`, `date` (e.g. "Dec 16, 2026") and `readTime` (e.g. "5 min read")
     only when the article is actually published. */
  articles: [
    {
      category: "Personal Reflections",
      title: "Where You Start Shouldn\u2019t Decide How Far You Can Go",
      text: "I come from a small village in Sudurpashchim, Nepal.",
      image: "assets/img/writing/where-you-start.webp",
      alt: "A young person looking over a town towards snowy mountains at sunset",
      url: "writing/article/?a=where-you-start-shouldnt-decide-how-far-you-can-go", internal: true, date: null, readTime: "3 min read"
    },
    {
      category: "Education & Learning",
      title: "Are Students Really Not Interested in Learning?",
      text: "What if the problem isn\u2019t always the student?",
      image: "assets/img/writing/learning.webp",
      alt: "A student in a classroom, facing a chalkboard",
      url: "writing/article/?a=are-students-really-not-interested-in-learning", internal: true, date: null, readTime: "3 min read"
    },
    {
      category: "Innovation & Technology",
      title: "Sometimes You Just Have to Start Building",
      text: "An idea can feel incredibly clear in your head until you actually try to build it.",
      image: "assets/img/writing/start-building.webp",
      alt: "A young person at a desk putting together a small robotics car",
      url: "writing/article/?a=sometimes-you-just-have-to-start-building", internal: true, date: null, readTime: "3 min read"
    }
  ]
};
