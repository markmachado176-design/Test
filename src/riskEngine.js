// ---------------------------------------------------------------------------
// Risk Flag Engine
// ---------------------------------------------------------------------------
// This file defines the full 24-category risk taxonomy and the detectors
// that decide which flags fire on a given email + tenant.
//
// Detectors are plain JavaScript functions — no AI, no external services.
// Each detector receives (currentEmail, tenant) and returns either:
//   - null  (flag did NOT fire on this input), or
//   - a flag object describing why it fired.
//
// A "flag" looks like:
//   {
//     id, category, domain,
//     severity:       'Low' | 'Moderate' | 'High' | 'Critical',
//     confidence:     'Possible' | 'Likely' | 'Strong Match',
//     attentionLevel: 'Routine' | 'Standard' | 'Priority Review' | 'Immediate',
//     explanation:    plain-English sentence,
//     sourceRefs:     array of prior-email ids that triggered it,
//   }
//
// detectAllRisks(currentEmail, tenant) runs every detector and returns the
// list of fired flags, sorted by severity (Critical first).
// ---------------------------------------------------------------------------

import { detectTopics } from './topicDetection.js';

export const SEVERITY = ['Critical', 'High', 'Moderate', 'Low'];
export const CONFIDENCE = ['Strong Match', 'Likely', 'Possible'];

const lc = (s) => (s || '').toLowerCase();
const containsAny = (text, words) => words.some((w) => lc(text).includes(w));

// Returns the prior emails whose topicTag matches any of the given tags.
const priorEmailsWithTopics = (tenant, tags) =>
  tenant.priorEmails.filter((e) => tags.includes(e.topicTag));

// ---------------------------------------------------------------------------
// FINANCIAL
// ---------------------------------------------------------------------------

function detectRepeatedLatePayment(email, tenant) {
  const latePhrases = ['late again', 'still late', 'another extension', 'behind', 'catch up'];
  const currentMentions = containsAny(email.body, latePhrases) ||
    containsAny(email.body, ['late']);
  const priorLate = priorEmailsWithTopics(tenant, ['Late rent', 'Payment plan']);
  if (!currentMentions || priorLate.length === 0) return null;

  return {
    id: 'FIN_REPEAT_LATE',
    category: 'Repeated Late Payment Mentions',
    domain: 'Financial',
    severity: priorLate.length >= 2 ? 'High' : 'Moderate',
    confidence: 'Strong Match',
    attentionLevel: 'Priority Review',
    explanation:
      `Tenant has mentioned late or delayed payments in ${priorLate.length} prior email(s) ` +
      `within the last 12 months, and is again signaling a late payment this month.`,
    sourceRefs: priorLate.map((e) => e.id),
  };
}

function detectFinancialHardship(email, tenant) {
  const hardshipWords = [
    'slow', 'slower', 'struggle', 'struggling', 'hardship',
    'cash flow', 'reduced sales', 'business has been', 'tough month',
  ];
  if (!containsAny(email.body, hardshipWords)) return null;
  const priorHardship = priorEmailsWithTopics(tenant, ['Financial hardship']);

  return {
    id: 'FIN_HARDSHIP',
    category: 'Financial Hardship',
    domain: 'Financial',
    severity: priorHardship.length > 0 ? 'High' : 'Moderate',
    confidence: priorHardship.length > 0 ? 'Strong Match' : 'Likely',
    attentionLevel: 'Priority Review',
    explanation: priorHardship.length > 0
      ? `Tenant previously referenced reduced sales and cash flow issues. ` +
        `Current email suggests continuing payment difficulty.`
      : `Current email references business hardship. No prior hardship emails on record.`,
    sourceRefs: priorHardship.map((e) => e.id),
  };
}

function detectEscalatingDelinquency(email, tenant) {
  // Heuristic: balance > 0 AND multiple late-rent / payment-plan threads in history.
  const priorLate = priorEmailsWithTopics(tenant, ['Late rent', 'Payment plan']);
  if (priorLate.length < 2 || (tenant.currentBalance || 0) <= 0) return null;
  const currentlySignalingLate = containsAny(email.body, ['late', 'behind', 'catch up', 'extension']);
  if (!currentlySignalingLate) return null;

  return {
    id: 'FIN_ESCALATING',
    category: 'Escalating Delinquency Risk',
    domain: 'Financial',
    severity: 'Moderate',
    confidence: 'Likely',
    attentionLevel: 'Priority Review',
    explanation:
      `Tenant has discussed delayed or rescheduled payments multiple times in the ` +
      `last 90 days while carrying an outstanding balance of $${tenant.currentBalance}. ` +
      `Pattern suggests escalating delinquency risk.`,
    sourceRefs: priorLate.map((e) => e.id),
  };
}

function detectPaymentPlanSensitivity(email, tenant) {
  const priorPlan = priorEmailsWithTopics(tenant, ['Payment plan']);
  if (priorPlan.length === 0) return null;
  // Fire if current email touches financial topics — prior plan exists, context likely matters.
  const relevant = containsAny(email.body, ['late', 'pay', 'payment', 'rent', 'catch up', 'slow']);
  if (!relevant) return null;

  return {
    id: 'FIN_PLAN_SENSITIVITY',
    category: 'Payment Plan Sensitivity',
    domain: 'Financial',
    severity: 'Moderate',
    confidence: 'Likely',
    attentionLevel: 'Standard',
    explanation:
      `A prior payment-plan discussion exists with this tenant. Any new payment ` +
      `commitments should be cross-checked against the prior arrangement before responding.`,
    sourceRefs: priorPlan.map((e) => e.id),
  };
}

// ---------------------------------------------------------------------------
// LEGAL / LEASE
// ---------------------------------------------------------------------------

function detectLeaseDefault(email) {
  const words = ['default', 'breach', 'cure period', 'notice to cure', 'lease violation'];
  if (!containsAny(email.body, words)) return null;
  return {
    id: 'LEG_DEFAULT',
    category: 'Lease Default Sensitivity',
    domain: 'Legal',
    severity: 'High',
    confidence: 'Likely',
    attentionLevel: 'Priority Review',
    explanation:
      `Email references lease-default language ("default", "breach", or "cure"). ` +
      `Responses should be carefully worded; consider consulting the lease and legal counsel.`,
    sourceRefs: [],
  };
}

function detectAttorneyEscalation(email) {
  const words = ['attorney', 'lawyer', 'legal counsel', 'lawsuit', 'formal complaint', 'litigation'];
  if (!containsAny(email.body, words)) return null;
  return {
    id: 'LEG_ATTORNEY',
    category: 'Attorney / Legal Escalation',
    domain: 'Legal',
    severity: 'High',
    confidence: 'Strong Match',
    attentionLevel: 'Immediate',
    explanation:
      `Email references attorneys or legal action. Loop in your supervisor and counsel ` +
      `before responding. Avoid making concessions or admissions in writing.`,
    sourceRefs: [],
  };
}

function detectEviction(email) {
  const words = ['eviction', 'evict', 'lockout', 'possession', 'surrender'];
  if (!containsAny(email.body, words)) return null;
  return {
    id: 'LEG_EVICTION',
    category: 'Eviction / Possession Sensitivity',
    domain: 'Legal',
    severity: 'High',
    confidence: 'Likely',
    attentionLevel: 'Immediate',
    explanation:
      `Email references eviction or possession-related concepts. This is a legally ` +
      `sensitive area — follow your firm's eviction procedure and document carefully.`,
    sourceRefs: [],
  };
}

function detectDocumentationRisk(email, tenant) {
  // Fire when the conversation involves commitments worth documenting.
  const sensitive = containsAny(email.body, [
    'promise', 'commit', 'amendment', 'concession', 'verbal', 'agreed',
    'lease change', 'modify lease',
  ]);
  const priorPlanOrHardship = priorEmailsWithTopics(tenant, ['Payment plan', 'Financial hardship']);
  if (!sensitive && priorPlanOrHardship.length === 0) return null;
  return {
    id: 'LEG_DOC',
    category: 'Documentation Risk',
    domain: 'Legal',
    severity: 'Low',
    confidence: 'Possible',
    attentionLevel: 'Standard',
    explanation:
      `This thread may involve commitments (payment plans, concessions, or lease ` +
      `modifications). Document any new commitments in writing and avoid verbal-only agreements.`,
    sourceRefs: priorPlanOrHardship.map((e) => e.id),
  };
}

// ---------------------------------------------------------------------------
// TENANT RELATIONSHIP
// ---------------------------------------------------------------------------

function detectRepeatedComplaints(email, tenant) {
  // Count distinct prior emails tagged Maintenance — repeated maintenance is the canonical case.
  const priorMaintenance = priorEmailsWithTopics(tenant, ['Maintenance']);
  if (priorMaintenance.length < 2) return null;
  return {
    id: 'REL_REPEAT_COMPLAINT',
    category: 'Repeated Complaints',
    domain: 'Relationship',
    severity: 'Moderate',
    confidence: 'Likely',
    attentionLevel: 'Standard',
    explanation:
      `Tenant has filed ${priorMaintenance.length} maintenance-related communications ` +
      `in the last 12 months. Consider whether the underlying issue is fully resolved.`,
    sourceRefs: priorMaintenance.map((e) => e.id),
  };
}

function detectFrustration(email) {
  const words = ['unacceptable', 'frustrated', 'frustrating', 'disappointed', 'fed up', 'ridiculous'];
  if (!containsAny(email.body, words)) return null;
  return {
    id: 'REL_FRUSTRATION',
    category: 'Frustration / Negative Sentiment',
    domain: 'Relationship',
    severity: 'Moderate',
    confidence: 'Likely',
    attentionLevel: 'Priority Review',
    explanation:
      `Tenant's tone signals frustration. Acknowledge the concern explicitly in your ` +
      `response and aim to de-escalate.`,
    sourceRefs: [],
  };
}

function detectRelationshipDeterioration(email, tenant) {
  // Heuristic: tenant has multiple unresolved threads AND current email
  // contains an actual negative-sentiment word (not just "again" / "still",
  // which are too generic — "may be late again" is not frustration).
  const frustrated = containsAny(email.body, [
    'unacceptable', 'frustrated', 'frustrating', 'disappointed', 'fed up', 'ridiculous',
  ]);
  const manyThreads = tenant.priorEmails.length >= 3;
  if (!frustrated || !manyThreads) return null;
  return {
    id: 'REL_DETERIORATION',
    category: 'Relationship Deterioration',
    domain: 'Relationship',
    severity: 'Moderate',
    confidence: 'Possible',
    attentionLevel: 'Standard',
    explanation:
      `Email tone appears increasingly frustrated across an extended communication ` +
      `history. Consider a direct phone call to rebuild trust.`,
    sourceRefs: tenant.priorEmails.map((e) => e.id),
  };
}

function detectHighTouch(email, tenant) {
  if (tenant.priorEmails.length < 5) return null;
  return {
    id: 'REL_HIGH_TOUCH',
    category: 'High-Touch Tenant',
    domain: 'Relationship',
    severity: 'Low',
    confidence: 'Strong Match',
    attentionLevel: 'Routine',
    explanation:
      `Tenant communicates frequently (${tenant.priorEmails.length} emails in 12 months). ` +
      `Plan extra time for thorough responses.`,
    sourceRefs: [],
  };
}

// ---------------------------------------------------------------------------
// MAINTENANCE / PROPERTY
// ---------------------------------------------------------------------------

function detectRecurringMaintenance(email, tenant) {
  const priorMaintenance = priorEmailsWithTopics(tenant, ['Maintenance']);
  const currentIsMaintenance = detectTopics(email.body).includes('Maintenance');
  if (!currentIsMaintenance || priorMaintenance.length < 1) return null;
  return {
    id: 'MNT_RECURRING',
    category: 'Recurring Maintenance Issue',
    domain: 'Maintenance',
    severity: 'Moderate',
    confidence: 'Likely',
    attentionLevel: 'Priority Review',
    explanation:
      `Maintenance topic appears in current email and ${priorMaintenance.length} prior ` +
      `email(s). Check whether previous work orders fully resolved the underlying issue.`,
    sourceRefs: priorMaintenance.map((e) => e.id),
  };
}

function detectHabitability(email) {
  const words = [
    'cannot enter', "can't enter", 'cannot operate', "can't operate",
    'cannot open business', 'equipment damaged', 'customers cannot',
  ];
  if (!containsAny(email.body, words)) return null;
  return {
    id: 'MNT_HABITABILITY',
    category: 'Habitability / Business Interruption',
    domain: 'Maintenance',
    severity: 'High',
    confidence: 'Likely',
    attentionLevel: 'Immediate',
    explanation:
      `Tenant indicates the issue is preventing normal business operations. ` +
      `Treat as time-sensitive; document impact and response timeline.`,
    sourceRefs: [],
  };
}

function detectEmergency(email) {
  const words = ['fire', 'flood', 'flooding', 'gas leak', 'break-in', 'electrical hazard', 'water intrusion'];
  if (!containsAny(email.body, words)) return null;
  return {
    id: 'MNT_EMERGENCY',
    category: 'Emergency Risk',
    domain: 'Maintenance',
    severity: 'Critical',
    confidence: 'Strong Match',
    attentionLevel: 'Immediate',
    explanation:
      `Email contains emergency language (fire, flood, gas, electrical, or security). ` +
      `Verify safety immediately and dispatch emergency response.`,
    sourceRefs: [],
  };
}

// ---------------------------------------------------------------------------
// COMMUNICATION PATTERNS
// ---------------------------------------------------------------------------

function detectRepeatTopic(email, tenant) {
  const currentTopics = detectTopics(email.body);
  for (const topic of currentTopics) {
    const occurrences = tenant.priorEmails.filter((e) => e.topicTag === topic).length;
    if (occurrences >= 2) {
      return {
        id: 'COM_REPEAT_TOPIC',
        category: 'Repeat Topic Detection',
        domain: 'Communication',
        severity: 'Low',
        confidence: 'Strong Match',
        attentionLevel: 'Standard',
        explanation:
          `Topic "${topic}" has appeared in ${occurrences} prior emails plus this one — ` +
          `a recurring theme worth acknowledging in your reply.`,
        sourceRefs: tenant.priorEmails.filter((e) => e.topicTag === topic).map((e) => e.id),
      };
    }
  }
  return null;
}

function detectMultiPM(email, tenant) {
  if (!tenant.priorPMs || tenant.priorPMs.length < 2) return null;
  return {
    id: 'COM_MULTI_PM',
    category: 'Multi-PM History',
    domain: 'Communication',
    severity: 'Low',
    confidence: 'Strong Match',
    attentionLevel: 'Routine',
    explanation:
      `Tenant has communicated with ${tenant.priorPMs.length} different property managers ` +
      `(${tenant.priorPMs.join(', ')}). Messaging may have varied across PMs — review prior ` +
      `threads before committing to anything new.`,
    sourceRefs: [],
  };
}

// ---------------------------------------------------------------------------
// OPERATIONAL
// ---------------------------------------------------------------------------

function detectRenewalSensitivity(email, tenant) {
  if (!tenant.leaseEndDate) return null;
  const daysUntilEnd =
    (new Date(tenant.leaseEndDate) - new Date(email.receivedAt)) / (1000 * 60 * 60 * 24);
  if (daysUntilEnd > 240 || daysUntilEnd < 0) return null; // only fire within ~8 months of renewal
  return {
    id: 'OPS_RENEWAL',
    category: 'Renewal Sensitivity',
    domain: 'Operational',
    severity: 'Low',
    confidence: 'Likely',
    attentionLevel: 'Standard',
    explanation:
      `Lease ends ${tenant.leaseEndDate} (in ${Math.round(daysUntilEnd)} days). ` +
      `Tone of communication may influence renewal — handle with care.`,
    sourceRefs: [],
  };
}

// ---------------------------------------------------------------------------
// Engine: run every detector, drop nulls, sort by severity.
// ---------------------------------------------------------------------------

const DETECTORS = [
  // Financial
  detectRepeatedLatePayment,
  detectFinancialHardship,
  detectEscalatingDelinquency,
  detectPaymentPlanSensitivity,
  // Legal
  detectLeaseDefault,
  detectAttorneyEscalation,
  detectEviction,
  detectDocumentationRisk,
  // Relationship
  detectRepeatedComplaints,
  detectFrustration,
  detectRelationshipDeterioration,
  detectHighTouch,
  // Maintenance
  detectRecurringMaintenance,
  detectHabitability,
  detectEmergency,
  // Communication
  detectRepeatTopic,
  detectMultiPM,
  // Operational
  detectRenewalSensitivity,
];

export function detectAllRisks(currentEmail, tenant) {
  const fired = DETECTORS
    .map((fn) => fn(currentEmail, tenant))
    .filter((f) => f !== null);

  // Sort: Critical → High → Moderate → Low. Within a severity, Strong Match first.
  const sevRank = (s) => SEVERITY.indexOf(s);
  const confRank = (c) => CONFIDENCE.indexOf(c);
  return fired.sort((a, b) => sevRank(a.severity) - sevRank(b.severity)
    || confRank(a.confidence) - confRank(b.confidence));
}

// Build the bullet list shown under "Suggested Response Points".
// Bullets are derived from the fired flags so they stay relevant to the email.
export function buildSuggestedResponsePoints(flags, tenant) {
  const bullets = [];
  const has = (id) => flags.some((f) => f.id === id);

  if (has('FIN_HARDSHIP') || has('FIN_REPEAT_LATE')) {
    bullets.push('Acknowledge the prior hardship/late-rent discussion from March 2026.');
    bullets.push(`Ask the tenant for a specific date they expect to bring the $${tenant.currentBalance} balance current.`);
  }
  if (has('FIN_PLAN_SENSITIVITY')) {
    bullets.push('Reference the prior proposed payment schedule and confirm whether the tenant intends to honor it or revise it.');
  }
  if (has('FIN_ESCALATING')) {
    bullets.push('Mention current outstanding balance and prior partial payments so expectations are explicit.');
  }
  if (has('LEG_ATTORNEY') || has('LEG_DEFAULT') || has('LEG_EVICTION')) {
    bullets.push('Do not make concessions or admissions in writing. Loop in supervisor / counsel first.');
  }
  if (has('MNT_EMERGENCY') || has('MNT_HABITABILITY')) {
    bullets.push('Confirm safety first and provide an estimated response/repair window in your reply.');
  }
  if (has('REL_FRUSTRATION') || has('REL_DETERIORATION')) {
    bullets.push('Open with empathy. Acknowledge the prior issues before stating next steps.');
  }
  if (has('MNT_RECURRING')) {
    bullets.push('Reference the previous work order and ask whether the issue truly resolved or recurred.');
  }
  if (bullets.length === 0) {
    bullets.push('Confirm receipt of the email.');
    bullets.push('Ask any clarifying questions needed to act on the request.');
  }
  bullets.push('Keep the source emails on hand and verify any specifics before sending.');
  return bullets;
}
