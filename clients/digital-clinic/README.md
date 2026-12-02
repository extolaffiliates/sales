# Digital Clinic (digitalclinic.ai): website

Client: Amit Chavda, The Digital Clinic. Static one-page site plus a privacy page.

| Folder | What it is | Source in Google Drive |
|---|---|---|
| `website/` | Current production build (25 Nov 2026): self-hosted fonts, SEO and social tags, JSON-LD, FAQ, contact form, privacy notice, favicons, sitemap, llms.txt | HQ / "The Digital Clinic website (Amit) - site files.zip" |
| `handover/` | Agreed design and copy reference (24 Nov 2026) and the original logo files | Digital Clinic / Project / Resources / Website / digitalclinic-website-handover.zip |

## Preview locally

```bash
cd clients/digital-clinic/website && python3 -m http.server 8765
```

Then open http://localhost:8765.

## Open items before launch (from the handover README)

- `hello@digitalclinic.ai` is a placeholder. It appears in `index.html` (form, link, JSON-LD), `llms.txt` and `privacy.html`.
- The contact form has no backend. It opens the visitor's email app (mailto).
- Domain and hosting are not set up yet.
- Departments: specialist partners are not signed yet. Keep them as areas of expertise, with no firm names.
- The About section needs Amit's final check.
- The privacy notice is a draft. Amit must confirm the controller details.
- No stock photos of doctors or clinics.

## Hero background shader (1 Dec 2026, replaced the 26 Nov video loop)

- An original WebGL "silk" shader in `js/site.js`, in the brand colours: ink #14181C, deep rust #5A2414, rust #C8552F and amber #F2A15C. It uses domain-warped noise folded through a sine, lit by a small offset sample, with film grain.
- It's inspired by "Arka" by Vasi on 21st.dev. We didn't use Arka's code, which is locked behind a 21st.dev account and API key.
- Performance: it draws at 60% resolution and about 30 fps, pauses off screen and when the tab is hidden, and freezes on one frame for reduced motion.
- `media/hero-shader.jpg` is the still shown when WebGL isn't available.
- The previous Unsplash video loop is in git history at commit f2f6cda.

## Pathway section (1 Dec 2026): collapsing-cards accordion

- Inspired by the Cue "Collapsing Cards Accordion" (cue115), rebuilt in plain HTML, CSS and JS rather than adding React, shadcn or Tailwind to a static site.
- The active stage expands (flex 2.8). The others collapse to a number and a vertical label.
- Backgrounds are crops of `media/hero-shader.jpg`, tinted rust, with stage 5 green. No stock photos.
- It steps through the stages every 5.5s while in view, with a timer bar, until the visitor hovers, taps or uses the keyboard. Arrow keys move between stages.
- Phones get a vertical stack. With reduced motion it doesn't step through on its own. Without JS it shows as a plain list.
- Each card links to the contact form ("Book a consultation").

## Buttons: hover glow (1 Dec 2026)

- Inspired by "Hover Glow Button" by Hossain Jahed on 21st.dev. Its code is locked behind an API key and its licence is listed as "unknown", so this is our own build.
- On every `.btn`, a soft amber light follows the pointer (js/site.js sets `--gx`/`--gy`) and a warm halo appears around the button. Keyboard focus shows the glow centred.
- "Get in touch" and "Book a consultation" also have an arrow that nudges right on hover. The header "Get in touch" has a slow idle shimmer, which is turned off for reduced motion.

## Method section (2 Dec 2026): product panel

- Inspired by the Spade.com "Analytics & AI" panel and rebuilt for the clinic: a dark rounded panel with faint contour lines and a rust glow.
- Left: the four steps. The active one expands and highlights, and each can be clicked.
- Right: an animated **example** consultation for a fictional healthtech start-up. All of its figures are illustrative and are labelled as an example on the page.
  - Examine: intake rows stream in (product, customers, money, team).
  - Diagnose: result cards fill in (pathway stage, biggest gap).
  - Prescribe: the first referral appears.
  - Monitor: the next review appears and the green "Follow-up booked" bar shows.
- js/site.js drives `data-phase` 0–4 while the panel is in view and then loops. Clicking a step jumps to it and stops the loop.
- Reduced motion or no JavaScript: the finished state shows. Desktop uses a fixed minimum height so the page doesn't move; the stacked layout shows every step description.

## Section upgrades (2 Dec 2026): Problem, Departments, iSlot, About

These use well-known patterns from 21st.dev and godly.design, rebuilt in plain CSS and JS: spotlight cards, a bento grid, scroll line-draws, count-up numbers and a small looping illustration. The wording is unchanged, apart from short labels built from the agreed copy.

- **Problem:** the heading stays fixed on the left (sticky) with a count-up of "5 warning signs". The five symptoms are numbered rows; their dividing lines draw in on scroll, and a cursor spotlight follows each row.
- **Departments:** a bento grid with a legend. The 3 in-house departments are dark feature cards; the 6 by-referral ones are light cards. Each has a line icon and a spotlight border, and the cards rise in sequence.
- **iSlot:** an **illustration**, not a screenshot, of an imaging day-planner: MRI 1, MRI 2 and CT lanes from 08:00 to 13:00, with a "now" line. It loops while in view. A new referral lands in the inbox and the free MRI 2 gap pulses. The referral moves into the gap (10:30), the slot fills as the scan runs, and "Result sent back to referrer" slides up. A three-step strip underneath stays in sync. Who it's for, stage and why it's here sit in tiles below. (Rebuilt 2 Dec after feedback that the first version looked cheap.)
- **About:** a count-up of "~17 years", "Every side of the table" tags, and a career timeline that draws in (clinical → buyer side → commercial → founder). There are no dates; Amit should still give the About section its final check.
- js/site.js: spotlight (`[data-spot]`), count-up (`[data-count]`), the iSlot loop, and a more forgiving scroll trigger for reveals (rootMargin instead of a 25% threshold).

## Contact section (2 Dec 2026): redesigned enquiry form

- **Left:** the heading and intro, a three-step "what happens next" list (you tell us → we reply with how it works and what it costs → consultation, then the diagnosis) and a "Prefer email?" card with a copy button.
- **Right:** an elevated enquiry card with:
  - topic chips (Consultation / Adviser or NED / A project / iSlot);
  - optional pathway-stage chips (the five stages, plus "Not sure");
  - name and company, email, and the message with a character counter;
  - a full-width glow "Send enquiry" button.
- There is still no backend. Sending opens the visitor's email app with the subject "<Topic> enquiry: <Company or name>", and the body includes the topic and the stage. The "Ask about iSlot" link pre-selects the iSlot topic.
- hello@digitalclinic.ai is still a placeholder.
