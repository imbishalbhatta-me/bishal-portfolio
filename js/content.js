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
    linkedinLabel: "linkedin.com/in/bishal-bhatta",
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
      image: "assets/img/drives-education.webp",
      alt: "Three students working together with a laptop and notes",
      href: "#project-note-swift"
    },
    {
      title: "Business & Entrepreneurship",
      text: "Exploring business models, strategy, and opportunities.",
      image: "assets/img/drives-business.webp",
      alt: "A presenter talking a team through a sales chart in a meeting room",
      href: "#project-vumo-group"
    },
    {
      title: "Innovation & Technology",
      text: "Turning ideas into practical initiatives and real-world solutions.",
      image: "assets/img/drives-innovation.webp",
      alt: "Three children building a small robot car with exposed wiring",
      href: "#project-mitra"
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
      role: "Founder",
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
      category: "Business",
      title: "What Nepal\u2019s Startups Can Teach Us",
      text: "Key lessons from the new wave of Nepali entrepreneurship.",
      image: "assets/img/article-1",
      alt: "A laptop and a mug reading Dream. Plan. Build. on a sunlit desk",
      url: null, date: null, readTime: null
    },
    {
      category: "Education",
      title: "Are Students Really Wanting It?",
      text: "A closer look at today\u2019s learners.",
      image: "assets/img/article-2",
      alt: "An empty classroom with rows of desks facing a whiteboard",
      url: null, date: null, readTime: null
    },
    {
      category: "Innovation",
      title: "Building a Practical STEM Ecosystem",
      text: "From curiosity to creation.",
      image: "assets/img/article-3",
      alt: "A robotics kit car with wires and sensors on a dark surface",
      url: null, date: null, readTime: null
    }
  ]
};
