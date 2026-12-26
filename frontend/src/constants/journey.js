/*
 * The seven steps of choosing what to study with HAGE. `needs` names an optional
 * catalog endpoint a step depends on, so screens can say when it is not open yet.
 */
export const JOURNEY = [
  {
    title: 'Explore your options',
    art: 'campus',
    short: 'Explore',
    needs: 'faculties',
    text: 'Look through universities, their departments and the faculties inside them.',
    to: '/faculties',
    action: 'Browse faculties',
  },
  {
    title: 'Discover what interests you',
    art: 'library',
    short: 'Discover',
    text: 'Write down the subjects you enjoy, what you are good at and what you want to achieve.',
    to: '/guidance',
    action: 'Open AI guidance',
  },
  {
    title: 'Take the assessment',
    art: 'assessment',
    short: 'Assess',
    text: 'Answer questions about your RIASEC interests, academic strengths, personal values, and learning and working preferences.',
    to: '/assessment',
    action: 'Go to assessment',
  },
  {
    title: 'Get AI guidance',
    art: 'guidance',
    short: 'Guidance',
    text: 'HAGE analyzes your complete assessment, recommends database-listed faculties, and explains why. Suggestions are advice, not guaranteed decisions.',
    to: '/recommendations',
    action: 'See recommendations',
  },
  {
    title: 'Compare your choices',
    art: 'compare',
    short: 'Compare',
    text: 'Put up to four faculties side by side and read an AI comparison of them.',
    to: '/compare',
    action: 'Compare faculties',
  },
  {
    title: 'Make your decision',
    art: 'journey',
    short: 'Decide',
    text: 'Compare Somaliland universities that offer your recommended faculty, then choose the university that fits you. The choice stays yours.',
    to: '/saved-faculties',
    action: 'Review saved faculties',
  },
  {
    title: 'Talk to a career advisor',
    art: 'advisors',
    short: 'Advisor',
    needs: 'careerAdvisors',
    text: 'Contact a person who can answer the questions software cannot.',
    to: '/career-advisors',
    action: 'Career advisors',
  },
]
