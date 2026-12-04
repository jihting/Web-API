// Try It Yourself: a different domain with >=6 fields and two private fields.
export const events = [
  { id: 1, title: 'Community garden morning', startsAt: '2026-07-10T09:00:00Z',
    venue: 'Garden', visibility: 'public', coordinatorEmail: 'one@example.test', internalBudget: 50 },
  { id: 2, title: 'Staff planning', startsAt: '2026-07-10T12:00:00Z',
    venue: 'Hall', visibility: 'private', coordinatorEmail: 'two@example.test', internalBudget: 20 },
  { id: 3, title: 'Repair workshop', startsAt: '2026-07-11T14:00:00Z',
    venue: 'Hall', visibility: 'public', coordinatorEmail: 'three@example.test', internalBudget: 70 }
];

export function toPublicPreview(event) {
  return { id: event.id, title: event.title, startsAt: event.startsAt, venue: event.venue };
}

export function listPublicEvents(items = events) {
  return items.filter(event => event.visibility === 'public').map(toPublicPreview);
}
