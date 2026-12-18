/** Copy from the client's content spec, shared by the seed scripts. */
export const HERO_COPY = {
  heroEyebrow: 'Senior English Examiner • Educator • Author',
  heroHeadline: 'Master English Examinations Through the Eyes of the Examiner.',
  heroSubheadline:
    'Written by an experienced English teacher and senior examiner, the Okoro Series bridges the gap between classroom teaching and strict marking schemes—equipping students, schools, and educators with proven textbooks, annotated past questions, and high-impact pre-final exam bootcamps.',
  heroPrimaryCta: 'Book Pre-Final Exam Talk',
  heroSecondaryCta: 'Order Books in Bulk',
  heroCredentials: [{ text: '15+ Years Senior Examiner' }, { text: '50,000+ Copies in Schools' }],
  stats: [
    { value: '15+ Years', label: 'Classroom & Senior Marking Experience' },
    { value: '12+ Titles', label: 'Curriculum-Aligned Texts & Past Questions' },
    { value: '50,000+', label: 'Students Reached Across West Africa' },
    { value: '5+ Countries', label: 'Active School & Teacher Agent Network' },
  ],
}

/** Sample books renamed to the flagship titles named in the spec. */
export const FLAGSHIP_BOOKS = [
  {
    fromSlug: 'essay-letter-writing',
    slug: 'the-examiners-red-pen',
    title: 'The Examiner’s Red Pen: Mastering Essay & Letter Writing',
    subtitle: null,
  },
  {
    fromSlug: 'past-questions-answers-english-language',
    slug: '10-year-annotated-past-questions',
    title: '10-Year Annotated English Past Questions & Marking Schemes',
    subtitle: null,
  },
]

/** The three session formats from the booking-engine spec, in display order. */
export const TALK_PACKAGES = [
  {
    tag: 'Most Popular for Final-Year Candidates',
    title: 'Pre-Final Candidate Bootcamp (In-Person)',
    summary:
      'An intensive 3-to-4-hour live session dissecting Essay Writing, Comprehension, and Summary techniques using real marking schemes and common candidate pitfalls.',
    duration: '3–4 hours',
    format: 'in-person' as const,
    highlighted: true,
    sortOrder: 10,
  },
  {
    tag: 'Faculty Development',
    title: 'English Teachers’ Marking & Grading Workshop',
    summary:
      'Equips school English departments with standardized internal grading rubrics, continuous assessment strategies, and examiner-level feedback techniques.',
    format: 'both' as const,
    highlighted: false,
    sortOrder: 20,
  },
  {
    tag: 'Pan-African & Diaspora Schools',
    title: 'Live Virtual Exam Masterclass',
    summary:
      'Interactive live-streamed revision clinic with downloadable examiner worksheets and live Q&A for schools outside immediate travel zones.',
    format: 'online' as const,
    highlighted: false,
    sortOrder: 30,
  },
]

export const slugify = (s: string) => s.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

/** Bulk tiers from the bookshop spec (chosen from the total printed copies in the bag). */
export const BULK_TIERS = [
  { minQuantity: 20, discountPercent: 10 },
  { minQuantity: 50, discountPercent: 20 },
  { minQuantity: 100, discountPercent: 30 },
]

/**
 * The four catalogue items from the bookshop spec, applied to the sample books
 * (matched by their current slug). USD prices are from the spec; NGN prices are
 * not in the spec and are left as they are.
 */
export const SHOP_BOOKS = [
  {
    match: ['the-examiners-red-pen'],
    slug: 'the-examiners-red-pen',
    title: 'The Examiner’s Red Pen: Mastering Essay & Letter Writing',
    category: 'essay-summary' as const,
    badge: 'Bestseller • Senior Secondary',
    exams: ['WASSCE', 'SSCE'],
    level: 'senior' as const,
    summary:
      'Step-by-step blueprints for narrative, argumentative, article, and formal letter writing—complete with graded sample essays showing exact Content, Organization, Expression, and Mechanical Accuracy breakdowns.',
    printPriceUSD: 12,
    bulkPreset: 20,
    sortOrder: 10,
  },
  {
    match: ['10-year-annotated-past-questions'],
    slug: '10-year-annotated-past-questions',
    title: '10-Year Annotated English Past Questions & Marking Schemes',
    category: 'past-questions' as const,
    badge: 'Exam Essential • WASSCE / NECO',
    exams: ['WASSCE', 'NECO'],
    level: 'final' as const,
    summary:
      'A decade of authentic examination papers paired with examiner commentary explaining why wrong options fail and how full-mark summary answers are constructed.',
    printPriceUSD: 14,
    bulkPreset: 20,
    sortOrder: 20,
  },
  {
    match: ['comprehension-summary-made-clear', 'precision-summary-comprehension-techniques'],
    slug: 'precision-summary-comprehension-techniques',
    title: 'Precision Summary & Comprehension Techniques',
    category: 'essay-summary' as const,
    badge: 'Core Skill Builder',
    exams: ['WASSCE', 'NECO'],
    level: 'senior' as const,
    summary:
      'Eliminates the #1 cause of lost marks in Paper 2. Trains students to extract main ideas without mindless lifting and answer inferential comprehension questions accurately.',
    printPriceUSD: 10.5,
    bulkPreset: 20,
    sortOrder: 30,
  },
  {
    match: ['oral-english-lexis-drills', 'lexis-structure-oral-english-intensive-drill'],
    slug: 'lexis-structure-oral-english-intensive-drill',
    title: 'Lexis, Structure & Oral English Intensive Drill',
    category: 'grammar-lexis' as const,
    badge: 'Objective Mastery',
    exams: ['WASSCE', 'NECO'],
    level: 'final' as const,
    summary:
      'Over 1,200 targeted practice items covering idioms, phrasal verbs, vowel/consonant stress patterns, and emphatic stress rules.',
    printPriceUSD: 11,
    bulkPreset: 20,
    sortOrder: 40,
  },
]

/** E-book library settings from the spec. */
export const EBOOK_PRICE_USD = 6.5
export const EBOOK_TAGS = [{ text: 'Printable Worksheets Included' }, { text: 'Lifetime Updates' }]
/** PLACEHOLDER naira rate so e-books without their own ₦ price can be priced. Set the real rate in Site settings. */
export const PLACEHOLDER_NGN_RATE = 1500

/**
 * PLACEHOLDER excerpts for the "Read Free Excerpt" reader, written to show the
 * format. Replace them with real pages from each book (Admin → Books → Free excerpt).
 * Markup: "## " heading, "### " subheading, "- " bullet, "1. " numbered, "> " quote, **bold**.
 */
export const EBOOK_EXCERPTS: Record<string, string[]> = {
  'the-examiners-red-pen': [
    '## Chapter 2 — How Your Essay Is Actually Marked',
    'Before you write a single word, know what the examiner is holding: a marking guide that splits your continuous-writing answer into four separate scores. Candidates who understand the split stop losing easy marks.',
    '### The four columns on the examiner’s sheet',
    '- **Content (10 marks):** Did you answer the exact question, for the stated audience, with relevant, developed points?',
    '- **Organization (10 marks):** Correct format (address, date, salutation, closing), clear paragraphs, and a logical flow from introduction to conclusion.',
    '- **Expression (20 marks):** Vocabulary, sentence variety and the right tone for the task. This is the biggest column, and where strong candidates pull ahead.',
    '- **Mechanical Accuracy (10 marks):** Grammar, spelling and punctuation. Every repeated error type costs you.',
    '### Examiner’s note',
    '> A beautifully written letter to the wrong person still scores poorly in Content. Underline the audience and purpose in the question before you plan.',
    '### Practice',
    '1. Read the question: “Write a letter to your principal suggesting two ways to improve the school library.”',
    '2. Identify the format (formal), the audience (the principal) and the two required points.',
    '3. Plan five paragraphs in under five minutes, then compare your plan with the model on the next page.',
  ],
  '10-year-annotated-past-questions': [
    '## Objective Section — With Examiner Commentary',
    'Each question below is followed by the reason the correct option wins and, just as importantly, why each wrong option fails. Learning to reject distractors is faster than hunting for the answer.',
    '### Sample item',
    'Choose the option nearest in meaning to the underlined word: The new prefect was **reticent** about his plans for the term.',
    '- A. excited',
    '- B. reserved',
    '- C. confused',
    '- D. boastful',
    '### Commentary',
    '- **B is correct:** “reticent” describes someone unwilling to share their thoughts.',
    '- **A and D fail** because they suggest the opposite: openly showing feelings or talking a lot.',
    '- **C fails** because confusion is about understanding, not about willingness to speak.',
    '> Examiner’s tip: if two options are opposites of each other, the answer is often one of them. Test both in the sentence.',
  ],
  'precision-summary-comprehension-techniques': [
    '## The #1 Summary Mistake: Lifting',
    'Copying whole sentences from the passage (“lifting”) is the most common reason candidates lose summary marks. The marking guide rewards points expressed in your own words, in the required form.',
    '### A three-step method',
    '1. **Find:** Read the question twice and underline exactly what is asked, e.g. “the problems faced by the farmers”.',
    '2. **Strip:** For each relevant sentence, cross out examples, figures and repetition until only the main idea remains.',
    '3. **Rewrite:** Express that idea in one short sentence of your own, without changing its meaning.',
    '### Worked example',
    '> Passage: “Many farmers could not take their harvest to the market because the only road had been washed away by the floods.”',
    'Summary point: **Flooding cut farmers off from their markets.**',
    'Notice what was removed: the detail about the road and the word-for-word wording. The idea is kept; the sentence is new.',
  ],
  'lexis-structure-oral-english-intensive-drill': [
    '## Drill 14 — Emphatic Stress',
    'In emphatic stress questions, the word in capital letters is the one the speaker stresses. Your task is to choose the question that the stressed sentence answers.',
    '### Example',
    '> MARY bought the red dress yesterday.',
    '- A. Did Mary buy the blue dress yesterday?',
    '- B. Who bought the red dress yesterday?',
    '- C. Did Mary borrow the red dress yesterday?',
    '- D. When did Mary buy the red dress?',
    '**Answer: B.** Stress on MARY answers a question about who did the action.',
    '### Quick rules',
    '- Stress on the **subject** answers “Who…?”',
    '- Stress on the **verb** corrects the action (bought, not borrowed).',
    '- Stress on an **adjective** corrects the description (red, not blue).',
    '- Stress on a **time word** answers “When…?”',
    '### Your turn',
    '1. The boys played football YESTERDAY.',
    '2. The boys PLAYED football yesterday.',
    '3. The BOYS played football yesterday.',
  ],
}

/**
 * Starter posts for The Examiner's Desk. Title, category, date, read time and
 * excerpt are from the spec; the BODY TEXT is a draft written to match each
 * excerpt. Have it checked by Mr. Okoro before launch.
 * Markup as for EBOOK_EXCERPTS.
 */
export const DESK_POSTS = [
  {
    slug: 'why-candidates-lose-half-their-summary-marks',
    category: 'article' as const,
    publishedAt: '2026-11-18T09:00:00.000Z',
    readMinutes: 3,
    title: 'Why 60% of Candidates Lose Half Their Summary Marks (And How to Fix It)',
    excerpt:
      'Examiners penalize mindless lifting from the passage even when the correct idea is buried inside the sentence. Teach students the 3-step Strip, Paraphrase, and Verify rule before mock exams.',
    body: [
      'Every marking season, the same pattern appears in the summary section: candidates find the right sentence in the passage, then copy it out whole. The idea is there, but the answer is not.',
      '## Why lifting costs marks',
      'A summary question tests two things at once: can the candidate **identify** the relevant point, and can they **express** it briefly in their own words? Copying a sentence shows the first skill but not the second, and long lifted sentences usually carry extra detail that the question never asked for.',
      '> If an examiner cannot tell where the passage ends and the candidate begins, the candidate has not yet summarised.',
      '## The 3-step rule: Strip, Paraphrase, Verify',
      '1. **Strip:** Cross out examples, figures, names and repetition until only the main idea of the sentence is left.',
      '2. **Paraphrase:** Write that idea as one short sentence of your own. Change the structure, not just a word or two.',
      '3. **Verify:** Check your sentence against the question. Does it answer exactly what was asked, in the required form, without adding anything new?',
      '## Try it in class',
      'Give students one paragraph and a question. Ask them to do the three steps for each relevant sentence, then swap papers and mark each other: one tick for the right idea, one for original wording. Repeat weekly before the mocks and the habit sticks.',
    ],
  },
  {
    slug: 'mechanical-accuracy-five-punctuation-errors',
    category: 'tip' as const,
    publishedAt: '2026-10-21T09:00:00.000Z',
    readMinutes: 2,
    title: 'Mechanical Accuracy: The 5 Punctuation Errors That Trigger Automatic Deductions',
    excerpt:
      'In Paper 1 essays, every spelling, concord, and punctuation slip costs half a mark up to the ceiling. Here are the five recurring errors spotted most frequently in recent marking scripts.',
    body: [
      'Mechanical Accuracy is the one column where marks are taken away rather than earned. Small slips add up quickly, so the fastest gains come from removing the errors that keep repeating.',
      '## The five to watch',
      '1. **Comma splices:** joining two complete sentences with a comma. “The bell rang, the students left” needs a full stop, a semicolon or a joining word.',
      '2. **Its and it’s:** “it’s” only ever means “it is” or “it has”. The possessive has no apostrophe: “The school changed its timetable.”',
      '3. **Missing full stops:** long run-on sentences that never end. If a sentence needs a breath, it probably needs a full stop.',
      '4. **Apostrophes in plurals:** “two book’s” is wrong. Apostrophes show possession or a missing letter, never a simple plural.',
      '5. **No question mark on direct questions:** “Why do we write letters.” must end with a question mark.',
      '## A two-minute habit',
      'Leave two minutes at the end of the paper to read the essay once **only** for punctuation. Reading for meaning and reading for errors are different jobs; doing them separately catches far more.',
    ],
  },
  {
    slug: '2027-pre-final-school-tour-and-agent-onboarding',
    category: 'update' as const,
    publishedAt: '2026-12-08T09:00:00.000Z',
    readMinutes: 2,
    title: '2027 Pre-Final School Tour & New Country Agent Onboarding Open',
    excerpt:
      'We are finalizing our Q1–Q2 pre-final lecture calendar for partner schools and welcoming new teacher agents across Ghana, Sierra Leone, Liberia, and Nigeria.',
    body: [
      'The 2027 pre-final season is taking shape. Over the first half of the year, the tour will visit partner schools for in-person candidate bootcamps and teacher marking workshops, with live virtual masterclasses for schools further afield.',
      '## For schools',
      'The weeks just before final exams fill first. If you would like a session for your candidates or English department, send a request with your preferred exam window and estimated audience size, and we will reply with availability and a tailored proposal.',
      '## For teachers who want to become agents',
      'We are welcoming new Country Agents in **Ghana, Sierra Leone, Liberia and Nigeria**. Agents introduce the Okoro Series to schools in their area, earn commission on every bulk and digital sale through their link, and get first priority to host the tour in their territory.',
      'Applications take about three minutes, and every one is reviewed personally.',
    ],
  },
]
