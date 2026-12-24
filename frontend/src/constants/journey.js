/*
 * The seven steps of choosing what to study with HAGE. `needs` names the catalog
 * endpoint a step depends on, so screens can say when it is not open yet.
 */
export const JOURNEY = [
  {
    title: 'Explore your options',
    short: 'Explore',
    needs: 'faculties',
    text: 'Look through universities, their departments and the faculties inside them.',
    to: '/faculties',
    action: 'Browse faculties',
  },
  {
    title: 'Discover what interests you',
    short: 'Discover',
    text: 'Write down the subjects you enjoy, what you are good at and what you want to achieve.',
    to: '/guidance',
    action: 'Open AI guidance',
  },
  {
    title: 'Take the assessment',
    short: 'Assess',
    needs: 'assessmentQuestions',
    text: 'Answer questions about your interests, skills, study strengths, personality and career preferences.',
    to: '/assessment',
    action: 'Go to assessment',
  },
  {
    title: 'Get AI guidance',
    short: 'Guidance',
    text: 'HAGE suggests faculties that match your answers and explains why. Suggestions are advice, not a guaranteed right choice.',
    to: '/recommendations',
    action: 'See recommendations',
  },
  {
    title: 'Compare your choices',
    short: 'Compare',
    text: 'Put up to four faculties side by side and read an AI comparison of them.',
    to: '/compare',
    action: 'Compare faculties',
  },
  {
    title: 'Make your decision',
    short: 'Decide',
    text: 'Weigh what you learned against cost, location and your family’s situation. The choice stays yours.',
    to: '/saved-faculties',
    action: 'Review saved faculties',
  },
  {
    title: 'Talk to a career advisor',
    short: 'Advisor',
    needs: 'careerAdvisors',
    text: 'Contact a person who can answer the questions software cannot.',
    to: '/career-advisors',
    action: 'Career advisors',
  },
]
