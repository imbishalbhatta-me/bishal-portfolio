/* ==========================================================================
   CMS schema: the predefined pages and sections the admin panel can edit
   --------------------------------------------------------------------------
   The admin builds its forms from this file. The CMS manages the content and
   configuration of these sections only; it is not a free page builder, so the
   design and layout stay in the code.

   Field types
     text · textarea · link · image (picks from the Media Library) · select · bool
     list      repeatable items; `site` = a list in window.SITE that the page
               scripts render, `dom` = repeatable markup in the page
     strings   a list of short lines (one per line)
   Field keys match data-cms="section.key" hooks in the page HTML.
   ========================================================================== */
window.CMS_SCHEMA = (function () {
  'use strict';

  var POS = [['', 'Default'], ['50% 0%', 'Top'], ['50% 30%', 'Upper'], ['50% 50%', 'Centre'], ['50% 100%', 'Bottom']];
  function head(extra) {
    return [{ k: 'title', label: 'Heading' }, { k: 'lead', label: 'Supporting text', type: 'textarea' }].concat(extra || []);
  }
  function cta(label) {
    return [{ k: 'cta_label', label: (label || 'Button') + ' text' }, { k: 'cta_link', label: (label || 'Button') + ' link', type: 'link' }];
  }

  var pages = {
    home: {
      title: 'Home', path: '', note: 'The homepage. The hero always stays first.',
      sections: [
        { key: 'hero', label: 'Hero', fixed: true, fields: [
          { k: 'headline', label: 'Main headline' },
          { k: 'sub', label: 'Italic line' },
          { k: 'descriptor', label: 'Descriptor', hint: 'Separate items with a vertical bar: Education | Entrepreneurship | Innovation' },
          { k: 'proof', label: 'Small line beside the button' },
          { k: 'cta_label', label: 'Button text' }, { k: 'cta_link', label: 'Button link', type: 'link' },
          { k: 'portrait', label: 'Portrait', type: 'image', hint: 'A transparent PNG or WebP cut-out looks best on the hero.' }
        ], settings: [{ k: 'image_position', label: 'Portrait focus', type: 'select', options: POS }] },
        { key: 'about', label: 'Introduction (A little about me)', fields: [
          { k: 'title', label: 'Heading' },
          { k: 'body', label: 'Introduction', type: 'textarea', rows: 7, hint: 'Leave a blank line between paragraphs. The first one always shows; the rest open with Read more.' },
          { k: 'belief', label: 'Belief statement', type: 'textarea' },
          { k: 'tile', label: 'Tile text', type: 'textarea', hint: 'One line per row.' },
          { k: 'portrait', label: 'Photo', type: 'image', hint: 'Portrait shape (4:5) works best. Shown in its natural colours.' },
          { k: 'facts', label: 'At a glance', type: 'list', dom: true, titleKey: 'label', item: [{ k: 'label', label: 'Label' }, { k: 'value', label: 'Fact' }] }
        ].concat(cta('Link')) },
        { key: 'drives', label: 'What drives my work', fields: head(cta('Link')).concat([
          { k: 'items', label: 'Focus areas', type: 'list', site: 'drives', titleKey: 'title', item: [
            { k: 'title', label: 'Title' }, { k: 'text', label: 'Description', type: 'textarea' },
            { k: 'image', label: 'Image', type: 'image-src' }, { k: 'alt', label: 'Image description (alt text)' },
            { k: 'href', label: 'Link', type: 'link', hint: 'For example #project-note-swift or a full https:// address' }
          ] }
        ]) },
        { key: 'work', label: 'Selected work (Where I Contribute)', fields: head(cta('Link')).concat([
          { k: 'items', label: 'Organisations (manual list, shown in this order)', type: 'list', site: 'projects', titleKey: 'name', item: [
            { k: 'name', label: 'Company name' },
            { k: 'logo', label: 'Logo (official files only)', type: 'image-src', hint: 'Any size or background: it is cleaned, matched in size and turned white for the dark theme automatically. The preview shows the result.' },
            { k: 'logoDark', label: 'Logo for the dark theme (optional)', type: 'image-src', hint: 'Only if you want your own version instead of the automatic white one.' },
            { k: 'logoBg', label: 'Logo background', type: 'select', options: [['', 'Theme surface (default)'], ['none', 'No background'], ['light', 'Light, in both themes'], ['dark', 'Dark, in both themes']] },
            { k: 'category', label: 'Industry / categories', hint: 'Separate with |' },
            { k: 'descriptor', label: 'Short company descriptor (optional)' },
            { k: 'role', label: 'My role / title' }, { k: 'text', label: 'My contribution', type: 'textarea' },
            { k: 'slug', label: 'Company profile page', hint: 'The existing work/<slug>/ page the card opens, e.g. note-swift or mitra-learning-solutions' },
            { k: 'url', label: 'Other link (only when there is no profile page)', type: 'link' },
            { k: 'wordmark', label: 'Name shown in the logo box when there is no logo (optional)' },
            { k: 'hidden', label: 'Hide this card on the homepage', type: 'bool' }
          ] }
        ]), settings: [{ k: 'source', label: 'What this section lists', type: 'select',
          options: [['', 'The manual list below'], ['projects', 'Published projects from Work & Projects']] }] },
        { key: 'people', label: 'People Behind the Journey', defaultOrder: 35, fields: [{ k: 'eyebrow', label: 'Small label above the heading' }].concat(head()),
          note: 'The people themselves are added, published, hidden and ordered in People Behind the Journey (admin menu). The section only appears once someone is published.' },
        { key: 'writing', label: 'Thoughts & Perspectives (featured writing)', fields: head(cta('Link')).concat([
          { k: 'items', label: 'Stories (manual list)', type: 'list', site: 'articles', titleKey: 'title', item: [
            { k: 'category', label: 'Category' }, { k: 'title', label: 'Title' }, { k: 'text', label: 'Description', type: 'textarea' },
            { k: 'image', label: 'Image', type: 'image-src' }, { k: 'alt', label: 'Image description (alt text)' },
            { k: 'url', label: 'Link (only once published)', type: 'link' },
            { k: 'date', label: 'Date (only once published)' }, { k: 'readTime', label: 'Reading time, e.g. 5 min read' }
          ] }
        ]), settings: [{ k: 'source', label: 'What this section shows', type: 'select',
          options: [['', 'The manual list below'], ['latest', 'The latest published articles (featured first)']] }] },
        { key: 'contact', label: 'Let\u2019s connect (contact)', fields: [
          { k: 'title', label: 'Heading' }, { k: 'lead', label: 'Supporting text', type: 'textarea' },
          { k: 'form_eyebrow', label: 'Form heading' }, { k: 'form_title', label: 'Small line under it' },
          { k: 'statement', label: 'Closing statement' }
        ], note: 'Email, social links and location come from Profile. The footer follows directly after this section.' }
      ]
    },

    about: {
      title: 'About', path: 'about/',
      sections: [
        { key: 'intro', label: 'Introduction', fixed: true, fields: [
          { k: 'eyebrow', label: 'Small label' }, { k: 'title', label: 'Heading' },
          { k: 'identity', label: 'Identity line', hint: 'Separate with |' },
          { k: 'lead', label: 'Lead', type: 'textarea' }, { k: 'body', label: 'Introduction', type: 'textarea', rows: 5 },
          { k: 'cta_label', label: 'Button text' }, { k: 'cta_link', label: 'Button link', type: 'link' }
        ], note: 'A typography-led opening: no image here.' },
        { key: 'story', label: 'My story', fields: head([
          { k: 'chapters', label: 'Chapters', type: 'list', site: 'about.story', titleKey: 'title', item: [
            { k: 'title', label: 'Chapter heading' },
            { k: 'text', label: 'Paragraphs', type: 'paragraphs', hint: 'Leave a blank line between paragraphs.' }
          ] }
        ]) },
        { key: 'what-i-do', label: 'What I do', fields: head([
          { k: 'areas', label: 'Areas', type: 'list', site: 'about.areas', titleKey: 'title', item: [
            { k: 'title', label: 'Title' }, { k: 'text', label: 'Description', type: 'textarea' },
            { k: 'involvement', label: 'My involvement', type: 'textarea' },
            { k: 'image', label: 'Image', type: 'image-src' }, { k: 'alt', label: 'Image description (alt text)' }
          ] },
          { k: 'orgs_title', label: 'Organisations heading' },
          { k: 'organisations', label: 'Organisations', type: 'list', site: 'about.organisations', titleKey: 'name', item: [
            { k: 'name', label: 'Name' }, { k: 'wordmark', label: 'Bold part (optional)' }, { k: 'wordmarkLight', label: 'Light part (optional)' },
            { k: 'role', label: 'Role' }, { k: 'category', label: 'Categories', hint: 'Separate with |' },
            { k: 'text', label: 'Description', type: 'textarea' }, { k: 'url', label: 'Website (optional)', type: 'link' },
            { k: 'urlLabel', label: 'Website label (optional)' },
            { k: 'logo', label: 'Official logo for the light theme (optional)', type: 'image-src', hint: 'Official files only. Without a logo the name is set in type.' },
            { k: 'logoDark', label: 'Official logo for the dark theme (optional)', type: 'image-src', hint: 'Only if you want your own version instead of the automatic white one.' }
          ] }
        ]) },
        { key: 'experience', label: 'Experience & milestones', fields: head([
          { k: 'milestones', label: 'Milestones', type: 'list', site: 'about.milestones', titleKey: 'title', item: [
            { k: 'year', label: 'Year (or Now)' }, { k: 'kind', label: 'Kind' }, { k: 'title', label: 'Title' }, { k: 'org', label: 'Organisation' },
            { k: 'text', label: 'Description', type: 'textarea' }, { k: 'contribution', label: 'Contribution', type: 'textarea' },
            { k: 'url', label: 'Link (optional)', type: 'link' }
          ] }
        ]) },
        { key: 'perspectives', label: 'My perspectives', fields: head([
          { k: 'quote', label: 'Belief quote', type: 'textarea', site: 'about.perspectiveQuote' },
          { k: 'questions', label: 'Questions', type: 'list', site: 'about.perspectives', titleKey: 'question', item: [
            { k: 'topic', label: 'Topic' }, { k: 'question', label: 'Question', type: 'textarea' },
            { k: 'text', label: 'My answer (optional)', type: 'textarea' }, { k: 'url', label: 'Link (optional)', type: 'link' }
          ] }
        ]) },
        { key: 'visual-journal', label: 'Visual journal', fields: head([
          { k: 'categories', label: 'Categories', type: 'strings', site: 'about.galleryCategories' },
          { k: 'gallery', label: 'Photographs', type: 'list', site: 'about.gallery', titleKey: 'caption', item: [
            { k: 'src', label: 'Photograph', type: 'image-src', dims: true }, { k: 'alt', label: 'Description (alt text)' },
            { k: 'category', label: 'Category' }, { k: 'caption', label: 'Caption' }, { k: 'event', label: 'Event' }, { k: 'date', label: 'Date' }
          ] }
        ]) },
        { key: 'media-press', label: 'Media & press', fields: head(cta('Link')), note: 'Biographies and downloads are edited on the Media & Press page.' },
        { key: 'contact', label: 'Contact', fixed: true, fields: [{ k: 'eyebrow', label: 'Small label' }, { k: 'title', label: 'Heading', type: 'textarea' }] }
      ]
    },

    work: {
      title: 'Work', path: 'work/',
      sections: [
        { key: 'intro', label: 'Introduction', fixed: true, fields: [
          { k: 'title', label: 'Heading', type: 'textarea', hint: 'One line per row. Wrap words in *stars* for italics.' },
          { k: 'lead', label: 'Supporting text', type: 'textarea' }, { k: 'cats', label: 'Categories', hint: 'Separate with |' }
        ] },
        { key: 'featured', label: 'Featured projects', fields: head(), note: 'The projects themselves are managed in Work & Projects.' },
        { key: 'other', label: 'Other experiences (timeline)', fields: head([
          { k: 'items', label: 'Experiences', type: 'list', site: 'work.other', titleKey: 'title', item: [
            { k: 'title', label: 'Title' }, { k: 'year', label: 'Date or year (only if confirmed)', hint: 'Shown on the timeline. Leave empty rather than guess.' },
            { k: 'meta', label: 'Details line (organisation, event or kind)' }, { k: 'text', label: 'Description', type: 'textarea' },
            { k: 'url', label: 'Link (optional)', type: 'link' }
          ] }
        ]) },
        { key: 'areas', label: 'Areas of work', fields: head([
          { k: 'items', label: 'Areas', type: 'list', site: 'work.areas', titleKey: 'title', item: [
            { k: 'title', label: 'Title' }, { k: 'topics', label: 'Topics', type: 'lines', hint: 'One per line.' }
          ] }
        ]) },
        { key: 'closing', label: 'Closing section', fixed: true, fields: [
          { k: 'title', label: 'Heading', hint: 'Wrap words in *stars* for italics.' }, { k: 'text', label: 'Text', type: 'textarea' }
        ].concat(cta('Link')) }
      ]
    },

    writing: {
      title: 'Writing', path: 'writing/',
      sections: [
        { key: 'notes', label: 'Notes (top of the page)', fixed: true, fields: [
          { k: 'heading', label: 'Heading', hint: 'Wrap words in *stars* for the thin second line.' }, { k: 'lead', label: 'Supporting text', type: 'textarea' }
        ], note: 'The newest notes appear here. Notes marked as featured come first.' },
        { key: 'featured', label: 'Featured articles (magazine)', fixed: true, fields: [], note: 'Chosen and ordered in Writing \u203a Featured. With two or more, the magazine turns between them.' },
        { key: 'explore', label: 'More to read (books)', fixed: true, fields: [{ k: 'heading', label: 'Heading', hint: 'Wrap words in *stars* for the thin part.' }] },
        { key: 'closing', label: 'Last page (notepad)', fixed: true, fields: [
          { k: 'title', label: 'Heading', hint: 'Wrap words in *stars* for the thin second line.' }, { k: 'text', label: 'Text', type: 'textarea' },
          { k: 'cover', label: 'Words on the cover of the notepad', hint: 'Wrap words in *stars* for the thin part.' }, { k: 'question', label: 'Question on the page' }, { k: 'cta_label', label: 'Button' }
        ], note: 'What a visitor writes here goes straight to your Messages, with the subject \u201cAn idea for your next article\u201d.' }
      ]
    },

    contact: {
      title: 'Contact', path: 'contact/',
      sections: [
        { key: 'intro', label: 'Opening', fixed: true, fields: [
          { k: 'title', label: 'Heading', type: 'textarea', hint: 'Two rows: the first is bold, the second light. Visitors see it for a moment before the pen starts writing.' },
          { k: 'lead', label: 'Supporting text', type: 'textarea' }
        ] },
        { key: 'direct', label: 'Calling card', fixed: true, fields: [{ k: 'location', label: 'Location shown here' }],
          note: 'Email and LinkedIn come from Profile.' },
        { key: 'form', label: 'The letter', fixed: true, fields: [
          { k: 'reply', label: 'Card that writes back', type: 'textarea', hint: 'One sentence per row, shown after a letter is sent. {email} becomes the visitor\u2019s address, {name} their first name.' },
          { k: 'success_text', label: 'Text under \u201cThank you\u201d', type: 'textarea' },
          { k: 'reply_time', label: 'When you usually reply', hint: 'Optional, shown after \u201cThank you\u201d. For example: I usually reply within two days. Leave empty to show nothing.' }
        ], note: 'Turn letters on or off and set where emails go in Settings \u203a Contact.' },
        { key: 'topics', label: 'Topics', fields: [
          { k: 'title', label: 'Heading', hint: 'Wrap words in *stars* for the light second line.' },
          { k: 'items', label: 'Topics', type: 'list', dom: true, titleKey: 'title', item: [
            { k: 'title', label: 'Title' }, { k: 'text', label: 'Description', type: 'textarea' },
            { k: 'phrase', label: 'Words in the letter', hint: 'Finishes the sentence \u201cI\u2019m writing about \u2026\u201d, for example: a business idea' },
            { k: 'hint', label: 'Question for the visitor', hint: 'Shown while they write their message.' }
          ] }
        ], note: 'Visitors choose one of these when they write a letter.' },
        { key: 'closing', label: 'Closing statement', fixed: true, fields: [{ k: 'title', label: 'Heading', type: 'textarea', hint: 'Two rows: the first is bold, the second light.' }, { k: 'line', label: 'Line', type: 'textarea' }] }
      ]
    },

    notes: { title: 'Notes', path: 'notes/', other: true, sections: [], note: 'Notes are written in Writing \u203a Notes. Here you can set the page\u2019s search title and description.' },
    media: {
      title: 'Media & Press', path: 'media/', other: true,
      sections: [
        { key: 'lists', label: 'Media room content', fields: [
          { k: 'publications', label: 'Watch and read', type: 'list', site: 'media.publications', titleKey: 'title', hint: 'The first one leads. A YouTube link plays inside the page.', item: [
            { k: 'type', label: 'Type', hint: 'For example: Documentary' }, { k: 'title', label: 'Title' }, { k: 'outlet', label: 'One line about it' },
            { k: 'year', label: 'Year' }, { k: 'url', label: 'Link', type: 'link' },
            { k: 'action', label: 'Words on the link', hint: 'For example: Watch the film' }, { k: 'image', label: 'Picture', type: 'image-src' }
          ] },
          { k: 'achievements', label: 'Achievements', type: 'list', site: 'media.achievements', titleKey: 'title', item: [
            { k: 'title', label: 'Title' }, { k: 'result', label: 'Result or role' }, { k: 'text', label: 'One line about it' },
            { k: 'year', label: 'Year' }, { k: 'href', label: 'Link', type: 'link' },
            { k: 'image', label: 'Object from the Work desk', type: 'select', options: [['', 'None'], ['yantra', 'Yantra trophy'], ['hult', 'MITRA name plate'], ['round', 'Round table'], ['udaan', 'Udaan sign']] },
            { k: 'photo', label: 'Or your own picture', type: 'image-src' }
          ] },
          { k: 'bios', label: 'Biographies', type: 'list', site: 'media.bios', titleKey: 'label', hint: 'The biography PDF does not change with these.', item: [
            { k: 'label', label: 'Label' }, { k: 'text', label: 'Text', type: 'textarea', rows: 8, hint: 'Leave an empty line between paragraphs.' }
          ] },
          { k: 'downloads', label: 'Photos and files', type: 'list', site: 'media.downloads', titleKey: 'title', hint: 'A JPG, PNG or WebP joins the photo wall by itself, in this order. Other files are listed beside the biography.', item: [
            { k: 'title', label: 'Title' }, { k: 'detail', label: 'Details', hint: 'For example: Kathmandu, 2026' },
            { k: 'file', label: 'File', type: 'file-src' }, { k: 'alt', label: 'Photo description (alt text)' }
          ] },
          { k: 'topics', label: 'Speaking topics', type: 'strings', site: 'media.topics', hint: 'One per line, written like this: Topic: what it covers.' }
        ] }
      ]
    }
  };

  var nav = [
    ['overview', 'Overview'], ['profile', 'Profile'], ['pages', 'Pages & Sections'], ['work', 'Work & Projects'], ['people', 'People Behind the Journey'],
    ['writing', 'Writing'], ['media', 'Media Library'], ['messages', 'Messages'], ['community', 'Community'],
    ['appearance', 'Appearance'], ['settings', 'Settings']
  ];

  return { pages: pages, nav: nav };
})();
