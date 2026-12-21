/* ==========================================================================
   WRITING & NOTES CONTENT
   --------------------------------------------------------------------------
   Static source for /writing, /notes and the article and note pages.
   When the publishing backend is connected, the same fields come from the
   database instead and this file only supplies the category lists.

   Nothing here is invented: the lists start empty and the pages show
   honest empty states until Bishal publishes something.

   Article fields
     id, slug, title, subtitle, excerpt,
     content        Markdown: ## headings, **bold**, *italic*, lists, > quotes,
                    [links](https://…), ![alt](path "caption"), @[youtube](VIDEO_ID)
     cover_image    { src (path or URL, with extension), alt, w, h } or null
     category, tags: [], published_at: "2027-01-15T09:00:00+05:45",
     reading_time   minutes, or null to calculate
     status         "draft" | "published" | "archived"  (only published shows)
     featured       true to show it in the featured area at the top of /writing
     featured_primary  true for the one lead article
     featured_order    number, smaller first (after the primary item)

   Note fields
     id, slug, content (plain text; blank line = new paragraph; links are
     detected), image { src, alt, w, h } or null, category or null,
     status, published_at,
     author_name    leave empty for Bishal's own notes; the name of the
                    person for a quotation
     author_image   that person's portrait (only when appropriate and
                    properly credited); own notes use the author avatar
     source         attribution, e.g. a book, talk or article title
     source_url     optional external link to the source
     featured, featured_primary, featured_order  as for articles
   ========================================================================== */

window.SITE = window.SITE || {};

window.SITE.writing = {
  author: {
    name: "Bishal Bhatta",
    line: "Education, entrepreneurship and innovation. Learning as I go, building as I grow.",
    avatar: "assets/img/portrait.webp"
  },

  articleCategories: ["Education", "Entrepreneurship", "Innovation", "Technology", "Personal Reflections", "Experiences", "Other"],
  noteCategories: ["Education", "Entrepreneurship", "Innovation", "Technology", "Personal Reflections", "Other"],

  articles: [],
  notes: []
};
