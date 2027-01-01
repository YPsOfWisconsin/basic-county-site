import type { Site } from '../config/routes';

export function defaultFields(site: Site) {
  return {
    headline: 'Building a stronger community, together.',
    intro:
      site.description +
      ' Get to know your neighbors, take part in local conversations, and help shape the future of ' +
      site.countyName +
      '.',
    mission:
      'The ' +
      site.shortName +
      ' brings together residents who believe in personal responsibility, opportunity, strong communities, and accountable government. We support local candidates and encourage thoughtful participation in the decisions that affect ' +
      site.countyName +
      '.\n\nOur work is local: listening to neighbors, sharing reliable information, welcoming new volunteers, and helping people understand how to take part in civic life.',
    leadership:
      'Our county committee is made up of local volunteers and representatives from across the county. We welcome questions from residents and encourage prospective volunteers to attend an open meeting.',
    community:
      'We respect that people may come to public service with different experiences and perspectives. We aim to have constructive conversations, treat neighbors with dignity, and focus on practical ways to improve our community.',
    email: site.contactEmail,
    phone: '',
    address: '',
    hours: '',
    photo: '',
    alt: '',
  };
}
