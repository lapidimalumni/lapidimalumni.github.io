// The vocabulary lives next to the edge functions, which validate against it.
export { TAGS, PROFESSIONS, JOB_TOPICS, LIMITS, getTag, getProfession } from '../../supabase/functions/_shared/tags'
export type { Tag, TagGroup, Profession, JobTopic } from '../../supabase/functions/_shared/tags'
