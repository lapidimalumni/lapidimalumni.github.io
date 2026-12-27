/** Opens an email to the alumni team for submitting a spotlight story. */
export const storyHref = (subject: string) =>
  `mailto:lapidim.alumni@gmail.com?subject=${encodeURIComponent(subject)}`
