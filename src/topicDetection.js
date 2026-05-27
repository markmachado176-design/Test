// Plain-JS topic detection. No AI. Just keyword matching.
// Each topic has a list of words/phrases. If any appear in the email body,
// we say the email is "about" that topic.
//
// In Milestone 3 we'll replace this with something smarter (synonyms,
// negation handling, embeddings, etc.). For now, simple is good.

const TOPIC_KEYWORDS = {
  'Financial hardship': [
    'slow', 'slower', 'struggle', 'struggling', 'hardship',
    'cash flow', 'tough', 'reduced sales', 'business has been',
  ],
  'Late rent': [
    'late', 'behind', 'catch up', 'overdue', 'past due',
    'missed payment', 'delayed payment',
  ],
  'Payment plan': [
    'payment plan', 'payment schedule', 'installment',
    'arrangement', 'proposed payment',
  ],
  'Maintenance': [
    'hvac', 'heater', 'heating', 'air conditioning', 'leak',
    'broken', 'repair', 'fix', 'not working', 'electrical',
    'plumbing', 'maintenance',
  ],
  'Lease renewal': [
    'renew', 'renewal', 'extension', 'extend lease', 'lease end',
  ],
  'Legal': [
    'attorney', 'lawyer', 'legal counsel', 'lawsuit',
    'formal complaint', 'litigation',
  ],
  'Lease default': [
    'default', 'breach', 'cure period', 'notice to cure',
    'lease violation',
  ],
  'Eviction': [
    'eviction', 'evict', 'lockout', 'possession', 'surrender',
  ],
  'Emergency': [
    'fire', 'flood', 'flooding', 'gas leak', 'break-in',
    'electrical hazard', 'water intrusion',
  ],
  'Frustration': [
    'unacceptable', 'frustrated', 'frustrating', 'disappointed',
    'still unresolved', 'fed up', 'ridiculous',
  ],
};

// Lowercase the email body once, then check each topic's keywords.
// Returns an array of topic names that appear in the email.
export function detectTopics(text) {
  if (!text) return [];
  const lower = text.toLowerCase();
  const hits = [];
  for (const [topic, words] of Object.entries(TOPIC_KEYWORDS)) {
    if (words.some((w) => lower.includes(w))) hits.push(topic);
  }
  return hits;
}

// Same logic, but checks one specific topic — handy for risk detectors.
export function emailMentionsTopic(text, topic) {
  return detectTopics(text).includes(topic);
}
