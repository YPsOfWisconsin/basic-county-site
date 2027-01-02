// Fictional requests and contacts for deploy previews. Nothing is submitted or assigned.
export const tasks = [
  {
    county: 'racine', skill: 'Web testing', minutes: 15, location: 'Remote',
    title: 'Test the county menu on your phone',
    brief: 'Try each menu link and the back button on your phone. Share the device, browser and a screenshot of anything that looks off.',
    contact: 'Sam', role: 'Website coordinator',
  },
  {
    county: 'milwaukee', skill: 'Design', minutes: 45, location: 'Remote',
    title: 'Crop three lakefront photos for mobile',
    brief: 'Choose three photos from the shared album. Make narrow and wide crops of each so the art museum stays in frame on phones.',
    contact: 'Ellis', role: 'Photo editor',
  },
  {
    county: 'brown', skill: 'Event help', minutes: 60, location: 'Green Bay',
    title: 'Sort donations at the food drive',
    brief: 'Help the pantry team sort boxed and canned goods by type and label the shelves for pickup. Ask about available shifts.',
    contact: 'Alex', role: 'Pantry coordinator',
  },
  {
    county: 'dane', skill: 'Writing', minutes: 30, location: 'Remote',
    title: 'Write a guide to adding calendar events',
    brief: 'Write a short walkthrough for county editors. Include a screenshot of how to change an event time and check the public listing.',
    contact: 'Morgan', role: 'Editor trainer',
  },
  {
    county: 'racine', skill: 'Data', minutes: 60, location: 'Remote',
    title: 'Clean up the community venue list',
    brief: 'Find duplicate rows in a list of public meeting venues. Check each address against the venue website and flag any discrepancies.',
    contact: 'Sam', role: 'Website coordinator',
  },
  {
    county: 'wood', skill: 'Web testing', minutes: 20, location: 'Remote',
    title: 'Check keyboard access to the county map',
    brief: 'Use only Tab, Enter and Space to select Wood County, change the date filter and clear your selection. Report where you get stuck.',
    contact: 'Casey', role: 'Accessibility lead',
  },
  {
    county: 'oneida', skill: 'Event help', minutes: 90, location: 'Rhinelander',
    title: 'Mark the trail cleanup meeting point',
    brief: 'Put up the welcome signs at the trailhead, help people find the check-in table and collect the signs afterward.',
    contact: 'Quinn', role: 'Trail lead',
  },
  {
    county: 'sawyer', skill: 'Design', minutes: 30, location: 'Remote',
    title: 'Lay out a one-page fairgrounds map',
    brief: 'Use the fair committee’s sketch to label entrances, accessible parking and restrooms. Send a printable copy for review.',
    contact: 'Jo', role: 'Fair coordinator',
  },
  {
    county: 'douglas', skill: 'Writing', minutes: 20, location: 'Remote',
    title: 'Add captions to harbor history photos',
    brief: 'Use the archive notes to write a caption and a short image description for four photos. Flag any uncertain dates.',
    contact: 'Jordan', role: 'Archive volunteer',
  },
  {
    county: 'bayfield', skill: 'Data', minutes: 45, location: 'Remote',
    title: 'Verify public park locations',
    brief: 'Compare the cleanup map with the public parks directory. Return a list of missing locations and links to corrected addresses.',
    contact: 'Lee', role: 'Parks coordinator',
  },
  {
    county: 'milwaukee', skill: 'Web testing', minutes: 20, location: 'Remote',
    title: 'Check event imports on a second calendar',
    brief: 'Download a sample event and open it in Apple Calendar or Outlook. Compare the event time, date and location with the page.',
    contact: 'Ellis', role: 'Website coordinator',
  },
];

export const skillId = (skill) => skill.toLowerCase().replaceAll(' ', '-');
export const skills = [...new Set(tasks.map((task) => task.skill))].sort();

export function introduction(task, county) {
  return `Hi ${task.contact}, I can help with “${task.title}” in ${county} County. I have about ${task.minutes} minutes. What’s the next step?`;
}
