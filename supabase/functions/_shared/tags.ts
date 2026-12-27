// The only tags a member can have. Shared by the edge functions (validation,
// search) and the site (labels), so this file must stay free of Deno imports.
//
// role / field: what someone does. May be imported from LinkedIn.
// open:         what someone wants right now. Only ever set by the member:
//               guessing "looking for a job" could expose them to an employer.
//
// Ids are stored in the database: relabel freely, but don't rename an id.

export type TagGroup = 'role' | 'field' | 'open'

export interface Tag {
  id: string
  group: TagGroup
  en: string
  he: string
  /** Extra words that should find this tag in search. */
  aka?: string
}

export const TAGS: Tag[] = [
  { id: 'founder', group: 'role', en: 'Founder', he: 'יזמות והקמת חברות', aka: 'co-founder cofounder entrepreneur מייסד מייסדת יזם יזמית' },
  { id: 'executive', group: 'role', en: 'Executive', he: 'הנהלה בכירה', aka: 'ceo cto cpo vp chief מנכל סמנכל' },
  { id: 'software', group: 'role', en: 'Software engineering', he: 'פיתוח תוכנה', aka: 'developer programmer backend frontend fullstack mobile swe מפתח מפתחת מתכנת מתכנתת' },
  { id: 'eng-management', group: 'role', en: 'Engineering management', he: 'ניהול פיתוח', aka: 'manager team lead director r&d ראש צוות מנהל מנהלת' },
  { id: 'architecture', group: 'role', en: 'Software architecture', he: 'ארכיטקטורת תוכנה', aka: 'architect ארכיטקט' },
  { id: 'data-science', group: 'role', en: 'Data science', he: 'מדעי הנתונים', aka: 'data scientist analyst machine learning engineer אנליסט' },
  { id: 'research', group: 'role', en: 'Research', he: 'מחקר', aka: 'researcher scientist חוקר חוקרת' },
  { id: 'academia', group: 'role', en: 'Academia', he: 'אקדמיה', aka: 'professor lecturer faculty postdoc phd מרצה פרופסור דוקטורט' },
  { id: 'student', group: 'role', en: 'Student', he: 'לימודים לתואר', aka: 'msc graduate סטודנט סטודנטית' },
  { id: 'hardware', group: 'role', en: 'Hardware engineering', he: 'הנדסת חומרה', aka: 'chip vlsi electrical asic verification' },
  { id: 'product', group: 'role', en: 'Product management', he: 'ניהול מוצר', aka: 'product manager pm' },
  { id: 'design', group: 'role', en: 'Design & UX', he: 'עיצוב וחוויית משתמש', aka: 'designer ui' },
  { id: 'business', group: 'role', en: 'Business & sales', he: 'פיתוח עסקי ומכירות', aka: 'bizdev marketing שיווק' },
  { id: 'consulting', group: 'role', en: 'Consulting', he: 'ייעוץ', aka: 'consultant freelance יועץ יועצת' },
  { id: 'investor', group: 'role', en: 'Investor', he: 'השקעות', aka: 'vc angel venture capital משקיע משקיעה' },

  { id: 'ai', group: 'field', en: 'AI & machine learning', he: 'בינה מלאכותית', aka: 'ml deep learning nlp llm computer vision למידת מכונה' },
  { id: 'security', group: 'field', en: 'Cybersecurity', he: 'סייבר ואבטחת מידע', aka: 'cyber security infosec' },
  { id: 'cloud', group: 'field', en: 'Cloud & infrastructure', he: 'ענן ותשתיות', aka: 'devops sre platform distributed systems' },
  { id: 'data', group: 'field', en: 'Data & databases', he: 'דאטה ומסדי נתונים', aka: 'big data engineering analytics storage' },
  { id: 'devtools', group: 'field', en: 'Developer tools', he: 'כלי פיתוח', aka: 'compilers open source' },
  { id: 'chips', group: 'field', en: 'Chips & semiconductors', he: 'שבבים', aka: 'hardware silicon gpu' },
  { id: 'embedded', group: 'field', en: 'Embedded & firmware', he: 'מערכות משובצות וקושחה', aka: 'drivers iot rtos' },
  { id: 'robotics', group: 'field', en: 'Robotics & autonomy', he: 'רובוטיקה ומערכות אוטונומיות', aka: 'drones autonomous' },
  { id: 'mobility', group: 'field', en: 'Automotive & mobility', he: 'רכב ותחבורה', aka: 'transportation' },
  { id: 'fintech', group: 'field', en: 'Fintech', he: 'פינטק', aka: 'finance banking trading crypto blockchain' },
  { id: 'health', group: 'field', en: 'Health & biotech', he: 'בריאות וביוטק', aka: 'healthtech medical bioinformatics digital health רפואה' },
  { id: 'climate', group: 'field', en: 'Climate & energy', he: 'אקלים ואנרגיה', aka: 'cleantech agritech' },
  { id: 'defense', group: 'field', en: 'Defense & space', he: 'ביטחון וחלל', aka: 'defence aerospace satellite' },
  { id: 'education', group: 'field', en: 'Education', he: 'חינוך', aka: 'edtech teaching' },
  { id: 'ecommerce', group: 'field', en: 'E-commerce & retail', he: 'מסחר וקמעונאות', aka: 'ecommerce marketplace' },
  { id: 'gaming', group: 'field', en: 'Gaming & media', he: 'גיימינג ומדיה', aka: 'games video entertainment' },
  { id: 'networking', group: 'field', en: 'Networking & telecom', he: 'רשתות ותקשורת', aka: 'communications 5g' },
  { id: 'quantum', group: 'field', en: 'Quantum computing', he: 'מחשוב קוונטי' },
  { id: 'theory', group: 'field', en: 'Algorithms & theory', he: 'אלגוריתמים ותאוריה', aka: 'cryptography mathematics קריפטוגרפיה מתמטיקה' },
  { id: 'impact', group: 'field', en: 'Social impact', he: 'השפעה חברתית', aka: 'nonprofit volunteering govtech התנדבות' },

  { id: 'job', group: 'open', en: 'Looking for a job', he: 'חיפוש עבודה', aka: 'open to work position role משרה' },
  { id: 'hiring', group: 'open', en: 'Hiring', he: 'גיוס עובדים', aka: 'employees recruiting מגייס מגייסת דרושים' },
  { id: 'start-company', group: 'open', en: 'Looking to start a company', he: 'הקמת סטארטאפ', aka: 'startup idea מיזם' },
  { id: 'cofounder', group: 'open', en: 'Looking for a co-founder', he: 'חיפוש שותפים להקמה', aka: 'cofounder partner startup שותף שותפה' },
  { id: 'find-mentor', group: 'open', en: 'Looking for a mentor', he: 'חיפוש מנטורינג', aka: 'mentoring guidance מנטור מנטורית' },
  { id: 'mentor', group: 'open', en: 'Offering mentorship', he: 'הצעת מנטורינג', aka: 'mentor mentoring מנטור מנטורית' },
  { id: 'fundraising', group: 'open', en: 'Raising investment', he: 'גיוס השקעה', aka: 'funding seed investors' },
  { id: 'investing', group: 'open', en: 'Looking to invest', he: 'חיפוש השקעות', aka: 'angel investor startup' },
  { id: 'collaborate', group: 'open', en: 'Research collaboration', he: 'שיתוף פעולה מחקרי', aka: 'partners academia' },
  { id: 'advice', group: 'open', en: 'Asking for advice', he: 'התייעצות', aka: 'question help שאלה עזרה' },
]

const byId = new Map(TAGS.map(tag => [tag.id, tag]))

export const getTag = (id: string): Tag | undefined => byId.get(id)

/** The two sides of the job board: open positions, and people looking for work. */
export const JOB_TOPICS = ['hiring', 'job'] as const
export type JobTopic = (typeof JOB_TOPICS)[number]

/**
 * The professions offered in member search: broader than the role tags, so each
 * has a fair number of people. areas are the fields shown first for it (common
 * among members, or a natural fit); the rest are one click away.
 */
export interface Profession {
  id: string
  en: string
  he: string
  tags: string[]
  areas: string[]
}

export const PROFESSIONS: Profession[] = [
  { id: 'engineering', en: 'Software & hardware', he: 'הנדסת תוכנה וחומרה', tags: ['software', 'architecture', 'hardware'], areas: ['ai', 'security', 'chips', 'theory', 'cloud', 'data', 'mobility', 'fintech', 'networking', 'embedded'] },
  { id: 'data', en: 'Data science', he: 'מדעי הנתונים', tags: ['data-science'], areas: ['ai', 'health', 'chips', 'theory', 'data', 'mobility', 'fintech'] },
  { id: 'research', en: 'Research & academia', he: 'מחקר ואקדמיה', tags: ['research', 'academia'], areas: ['ai', 'theory', 'security', 'mobility', 'chips', 'health', 'fintech', 'quantum'] },
  { id: 'management', en: 'Engineering management', he: 'ניהול פיתוח', tags: ['eng-management'], areas: ['ai', 'security', 'mobility', 'fintech', 'cloud', 'health', 'devtools'] },
  { id: 'founders', en: 'Founders & executives', he: 'יזמות והנהלה בכירה', tags: ['founder', 'executive'], areas: ['ai', 'security', 'cloud', 'fintech', 'health', 'education'] },
  { id: 'product', en: 'Product & design', he: 'מוצר ועיצוב', tags: ['product', 'design'], areas: ['ai', 'security', 'data', 'cloud', 'mobility', 'ecommerce'] },
  { id: 'business', en: 'Business & investing', he: 'עסקים, ייעוץ והשקעות', tags: ['business', 'consulting', 'investor'], areas: ['security', 'ai', 'fintech', 'education'] },
  { id: 'students', en: 'Students', he: 'לימודים לתואר', tags: ['student'], areas: ['theory', 'chips', 'ai', 'security', 'mobility', 'health', 'robotics', 'quantum'] },
]

export const getProfession = (id: string): Profession | undefined => PROFESSIONS.find(p => p.id === id)

export const LIMITS = {
  headline: 220, // LinkedIn's own maximum
  contact: 120,
  tags: 15,
  post: 280,
  link: 1000,
  activePosts: 3,
  postDays: 60,
}
