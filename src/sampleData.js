// All hardcoded data for the mockup lives here. No database, no APIs.
// In future milestones, this file gets replaced by real data from Outlook + AppFolio.

// The email currently open in Outlook. Try editing the `body` to see how
// the side panel reacts — that's the easiest way to play with topic/risk detection.
export const currentEmail = {
  id: 'email-current',
  from: 'owner@jayshairsalon.com',
  fromName: "Jay's Hair Salon",
  subject: 'Rent timing this month',
  body:
    'Hi, we wanted to let you know that we may be late again this month. ' +
    'Business has been slower than expected and we are trying to catch up.',
  receivedAt: '2026-05-26T09:14:00',
};

// A list of tenants the PM manages. The app looks up the sender's email
// against this list to figure out which tenant record to show.
export const tenants = [
  {
    id: 'tenant-jays-hair-salon',
    name: "Jay's Hair Salon",
    email: 'owner@jayshairsalon.com',
    property: '123 Main Street',
    unit: 'Retail 2',
    leaseStatus: 'Active',
    leaseEndDate: '2026-12-31',       // used by Renewal Sensitivity flag
    currentBalance: 4250,
    lastPaymentDate: '2026-04-08',
    // Multi-PM history — used by the Multi-PM History risk flag.
    priorPMs: ['Sarah Lin', 'David Cho', 'Current PM'],
    // Prior emails within the last 12 months. Used by Communication History
    // and by history-aware risk detectors.
    priorEmails: [
      {
        id: 'email-2026-03-12',
        date: '2026-03-12',
        from: 'owner@jayshairsalon.com',
        fromName: "Jay's Hair Salon",
        subject: 'Temporary rent flexibility',
        summary:
          'Tenant reported reduced sales and asked whether temporary payment flexibility was available.',
        topicTag: 'Financial hardship',
      },
      {
        id: 'email-2026-03-15',
        date: '2026-03-15',
        from: 'pm@firmrealty.com',
        fromName: 'Property Manager',
        subject: 'RE: Temporary rent flexibility',
        summary:
          'Property manager asked tenant to provide a proposed payment schedule.',
        topicTag: 'Payment plan',
      },
      {
        id: 'email-2026-03-18',
        date: '2026-03-18',
        from: 'owner@jayshairsalon.com',
        fromName: "Jay's Hair Salon",
        subject: 'Payment update',
        summary:
          'Tenant said they expected to make a partial payment by March 25.',
        topicTag: 'Late rent',
      },
      {
        id: 'email-2026-01-09',
        date: '2026-01-09',
        from: 'owner@jayshairsalon.com',
        fromName: "Jay's Hair Salon",
        subject: 'HVAC issue',
        summary: 'Tenant reported heating issue in salon space.',
        topicTag: 'Maintenance',
      },
    ],
  },
];

// Alternate sample emails you can paste into `currentEmail.body` above
// to see how Legal / Emergency / Frustration risk flags behave.
// Not shown in the UI yet — Milestone 2 will add a scenario picker.
export const alternateScenarios = [
  {
    label: 'Legal escalation',
    body: 'My attorney will be in touch about the lease default notice we received.',
  },
  {
    label: 'Emergency',
    body: "There's water flooding the salon, customers cannot enter the space.",
  },
  {
    label: 'Frustration',
    body: 'This is unacceptable. The HVAC is still not working and I am extremely frustrated.',
  },
  {
    label: 'Maintenance only',
    body: 'Thanks for sending the technician last week — the heater is working great now.',
  },
];
