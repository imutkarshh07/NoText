/* ==========================================================================
   NOTEXT — Preset Chat, Group & Anonymous Room Templates Catalog
   ========================================================================== */

window.NoTextTemplates = (() => {
  const CATEGORIES = [
    { id: 'all', label: 'All Templates' },
    { id: 'projects', label: 'Projects & Collaboration' },
    { id: 'education', label: 'Education & Learning' },
    { id: 'events', label: 'Events & Communities' },
    { id: 'anonymous', label: 'Anonymous Rooms — NoText' },
    { id: 'personal', label: 'Personal & Everyday' },
    { id: 'professional', label: 'Professional & Business' },
    { id: 'custom', label: 'Custom Templates' }
  ];

  function g(id, category, name, description, icon, channels, opts = {}) {
    return {
      id,
      kind: 'group',
      category,
      name,
      description,
      icon,
      featured: Boolean(opts.featured),
      popular: Boolean(opts.popular),
      suggestedGroupName: opts.suggestedGroupName || name,
      suggestedDescription: opts.suggestedDescription || description,
      access: opts.access || 'Private',
      channels: channels.map((c) => (typeof c === 'string' ? { name: c, description: '', adminOnly: c === 'announcements' } : c)),
      permissions: {
        creatorAdmin: true,
        membersCanSend: opts.membersCanSend !== false,
        adminsManageChannels: true,
        fileSharing: opts.fileSharing !== false,
        pinning: opts.pinning !== false
      },
      roles: opts.roles || ['Admin', 'Member'],
      notifications: opts.notifications || 'Mentions & Announcements'
    };
  }

  function r(id, name, description, icon, opts = {}) {
    return {
      id,
      kind: 'anonymous',
      category: 'anonymous',
      name,
      description,
      icon,
      featured: Boolean(opts.featured),
      popular: Boolean(opts.popular),
      suggestedRoomName: opts.suggestedRoomName || name,
      suggestedPurpose: opts.suggestedPurpose || description,
      templateLabel: opts.templateLabel || 'Temporary discussion',
      lifetimeVal: opts.lifetimeVal || 2,
      lifetimeUnit: opts.lifetimeUnit || 'hours',
      maxParticipants: opts.maxParticipants || 12,
      access: opts.access || 'Locked',
      allowAnonymous: true,
      hostApproval: opts.hostApproval !== false,
      retention: opts.retention || 'Delete messages when the room expires',
      expirationBehavior: 'Lock room and stop new messages',
      moderation: true
    };
  }

  const PRESET_TEMPLATES = [
    // A. PROJECTS & COLLABORATION (10)
    g('hackathon-team', 'projects', 'Hackathon Team', 'Fast-moving build sprint with dedicated idea, dev, and submission channels.', '⚡', [
      { name: 'general', description: 'General team discussion', adminOnly: false },
      { name: 'announcements', description: 'Important updates & deadlines', adminOnly: true },
      { name: 'ideas', description: 'Brainstorming and suggestions', adminOnly: false },
      { name: 'development', description: 'Coding and debugging', adminOnly: false },
      { name: 'resources', description: 'Links, files and references', adminOnly: false },
      { name: 'submissions', description: 'Final submissions and deliverables', adminOnly: false }
    ], { featured: true, popular: true }),
    g('college-project', 'projects', 'College Group Project', 'Structured academic teamwork with planning, research, and final submission.', '🎓', [
      'general', 'announcements', 'planning', 'research', 'development', 'resources', 'final-submission'
    ], { featured: true, popular: true }),
    g('software-dev-team', 'projects', 'Software Development Team', 'Engineering squad workspace for architecture, PR reviews, and releases.', '💻', [
      'general', 'announcements', 'architecture', 'backend', 'frontend', 'releases'
    ], { popular: true }),
    g('startup-team', 'projects', 'Startup / Business Team', 'Lean startup HQ for product, growth, and weekly ops.', '🚀', [
      'general', 'announcements', 'product', 'growth', 'operations'
    ]),
    g('remote-team', 'projects', 'Remote Team', 'Async-first distributed team space with daily standups and watercooler.', '🌐', [
      'general', 'announcements', 'standups', 'handoffs', 'watercooler'
    ]),
    g('open-source-collab', 'projects', 'Open Source Collaboration', 'Maintainers and contributors coordinating issues, PRs, and releases.', '◈', [
      'general', 'announcements', 'triage', 'pull-requests', 'docs'
    ], { access: 'Open' }),
    g('design-team', 'projects', 'Design Team', 'Design critiques, component systems, and visual asset sharing.', '◐', [
      'general', 'announcements', 'critiques', 'design-system', 'inspiration'
    ]),
    g('research-dev', 'projects', 'Research & Development', 'Experimental R&D lab notes, prototypes, and findings.', '🔬', [
      'general', 'hypotheses', 'experiments', 'findings', 'references'
    ]),
    g('client-collab', 'projects', 'Client Collaboration', 'Shared project space with clients for deliverables and sign-off.', '🤝', [
      'general', 'announcements', 'deliverables', 'feedback'
    ]),
    g('event-management', 'projects', 'Event Management', 'Logistics, vendors, schedule, and day-of coordination.', '📋', [
      'general', 'announcements', 'logistics', 'speakers', 'run-of-show'
    ]),

    // B. EDUCATION & LEARNING (10)
    g('study-group', 'education', 'Study Group', 'Focused peer study with doubts, shared notes, and exam prep.', '📖', [
      'general', 'doubts', 'notes', 'resources', 'exam-preparation'
    ], { featured: true, popular: true }),
    g('coding-class', 'education', 'Coding Class', 'Cohort workspace for lectures, exercises, and debugging help.', '⌨', [
      'general', 'announcements', 'lectures', 'exercises', 'debugging'
    ]),
    g('exam-prep', 'education', 'Exam Preparation', 'Timed revision, past papers, and formula sheets.', '⏱', [
      'general', 'syllabus', 'past-papers', 'quick-notes'
    ], { popular: true }),
    g('research-group', 'education', 'Research Group', 'Literature reviews, methodology discussions, and drafts.', '📑', [
      'general', 'papers', 'methodology', 'drafts'
    ]),
    g('doubt-solving', 'education', 'Doubt Solving', 'Q&A space for quick problem-solving and explanations.', '❓', [
      'general', 'questions', 'solved-archive'
    ]),
    g('peer-learning', 'education', 'Peer Learning', 'Collaborative skill-sharing and weekly practice.', '⟳', [
      'general', 'weekly-topics', 'demos', 'resources'
    ]),
    g('interview-prep', 'education', 'Interview Preparation', 'DSA practice, system design, and mock interview scheduling.', '🎯', [
      'general', 'dsa', 'system-design', 'mock-interviews'
    ]),
    g('assignment-discussion', 'education', 'Assignment Discussion', 'Clarify prompts, share references, and track deadlines.', '✎', [
      'general', 'prompts', 'references', 'deadlines'
    ]),
    g('book-club', 'education', 'Book Club', 'Chapter-by-chapter reading discussions and next-pick polls.', '📚', [
      'general', 'current-read', 'chapter-notes', 'recommendations'
    ]),
    g('language-learning', 'education', 'Language Learning', 'Daily practice prompts, vocabulary, and audio clips.', '🗣', [
      'general', 'vocabulary', 'voice-practice', 'grammar'
    ]),

    // C. EVENTS & COMMUNITIES (10)
    g('event-planning', 'events', 'Event Planning', 'Coordinate venues, invites, budget, and schedule.', '📅', [
      'general', 'announcements', 'venue-logistics', 'guest-list'
    ]),
    g('gaming-squad', 'events', 'Gaming Squad', 'Squad lobby, match schedules, and clip sharing.', '🎮', [
      'general', 'lfg', 'strats', 'clips'
    ], { popular: true }),
    g('college-community', 'events', 'College Community', 'Campus announcements, clubs, and student discussions.', '🏛', [
      'general', 'announcements', 'clubs', 'events', 'marketplace'
    ]),
    g('travel-group', 'events', 'Travel Group', 'Itinerary, bookings, packing lists, and shared photos.', '✈', [
      'general', 'itinerary', 'bookings', 'expenses', 'photos'
    ]),
    g('sports-team', 'events', 'Sports Team', 'Practice times, match days, and team updates.', '⚽', [
      'general', 'announcements', 'schedule', 'match-day'
    ]),
    g('music-community', 'events', 'Music Community', 'Track sharing, production feedback, and playlists.', '♫', [
      'general', 'tracks', 'feedback', 'playlists'
    ]),
    g('creator-community', 'events', 'Creator Community', 'Content ideas, collabs, and launch feedback.', '✦', [
      'general', 'announcements', 'collabs', 'showcase'
    ]),
    g('volunteer-group', 'events', 'Volunteer Group', 'Shifts, site coordination, and community updates.', '◌', [
      'general', 'announcements', 'shifts', 'resources'
    ]),
    g('alumni-network', 'events', 'Alumni Network', 'Job leads, reunions, and mentorship.', '❖', [
      'general', 'announcements', 'opportunities', 'reunions'
    ]),
    g('meetup-group', 'events', 'Meetup Group', 'Local meetups, RSVPs, and topic suggestions.', '📍', [
      'general', 'announcements', 'upcoming-meetups', 'topics'
    ]),

    // D. ANONYMOUS ROOMS — NOTEXT (10)
    r('anon-discussion', 'Anonymous Discussion', 'Open, alias-only conversation with automatic expiration.', 'Δ', {
      featured: true, popular: true, lifetimeVal: 2, lifetimeUnit: 'hours', maxParticipants: 24, access: 'Open', hostApproval: false
    }),
    r('honest-feedback', 'Honest Feedback', 'Candid, identity-free critique that vanishes after the session.', '◈', {
      featured: true, popular: true, lifetimeVal: 90, lifetimeUnit: 'minutes', maxParticipants: 12, access: 'Locked', hostApproval: true
    }),
    r('ask-anything', 'Ask Anything', 'Anonymous AMA room for sensitive or unfiltered questions.', '?', {
      popular: true, lifetimeVal: 3, lifetimeUnit: 'hours', maxParticipants: 50, access: 'Open', hostApproval: false
    }),
    r('confession-room', 'Confession Room', 'Ephemeral zero-profile room for candid thoughts.', '○', {
      lifetimeVal: 1, lifetimeUnit: 'hours', maxParticipants: 24, access: 'Open', hostApproval: false
    }),
    r('anon-brainstorming', 'Anonymous Brainstorming', 'Idea generation without hierarchy or title bias.', '⚡', {
      lifetimeVal: 2, lifetimeUnit: 'hours', maxParticipants: 12, access: 'Locked', hostApproval: false
    }),
    r('anon-peer-review', 'Anonymous Peer Review', 'Double-blind review of drafts, designs, or code.', '◐', {
      lifetimeVal: 4, lifetimeUnit: 'hours', maxParticipants: 12, access: 'Locked', hostApproval: true
    }),
    r('anon-polling', 'Anonymous Polling', 'Quick, unpressured group decisions with live polls.', '▥', {
      lifetimeVal: 1, lifetimeUnit: 'hours', maxParticipants: 50, access: 'Locked', hostApproval: false
    }),
    r('career-advice', 'Career Advice', 'Ask salary, role, or transition questions anonymously.', '↗', {
      lifetimeVal: 3, lifetimeUnit: 'hours', maxParticipants: 24, access: 'Open', hostApproval: false
    }),
    r('interview-practice', 'Interview Practice', 'Anonymous mock interviews and honest debriefs.', '🎯', {
      lifetimeVal: 90, lifetimeUnit: 'minutes', maxParticipants: 6, access: 'Locked', hostApproval: true
    }),
    r('secret-santa', 'Secret Santa Coordination', 'Coordinate gift exchanges without revealing identities.', '❄', {
      lifetimeVal: 7, lifetimeUnit: 'days', maxParticipants: 24, access: 'Locked', hostApproval: true
    }),

    // E. PERSONAL & EVERYDAY (8)
    g('friends-group', 'personal', 'Friends Group', 'Everyday hangout chat, plans, and media sharing.', '☕', [
      'general', 'plans', 'media'
    ], { popular: true }),
    g('family-group', 'personal', 'Family Group', 'Family updates, photos, and shared reminders.', '⌂', [
      'general', 'photos', 'reminders'
    ]),
    g('weekend-plans', 'personal', 'Weekend Plans', 'Quick coordination for trips, dinners, and timing.', '☀', [
      'general', 'ideas', 'final-plan'
    ]),
    g('birthday-planning', 'personal', 'Birthday Planning', 'Surprise coordination, gift ideas, and guest list.', '✧', [
      'general', 'gifts', 'guests', 'logistics'
    ]),
    g('shopping-list', 'personal', 'Shopping List', 'Shared household groceries and errands.', '🛒', [
      'general', 'groceries', 'errands'
    ]),
    g('daily-checkin', 'personal', 'Daily Check-in', 'Short daily updates with close friends or accountability partners.', '✓', [
      'general', 'check-ins'
    ]),
    g('fitness-accountability', 'personal', 'Fitness Accountability', 'Workouts, progress logs, and weekly goals.', '▲', [
      'general', 'workouts', 'weekly-goals'
    ]),
    g('personal-journal', 'personal', 'Personal Journal', 'Private solo space for daily reflections and drafts.', '✎', [
      'daily-log', 'ideas', 'archive'
    ]),

    // F. PROFESSIONAL & BUSINESS (8)
    g('team-communication', 'professional', 'Team Communication', 'Structured workplace hub for updates and cross-team sync.', '◼', [
      'general', 'announcements', 'projects', 'random'
    ], { popular: true }),
    g('client-discussion', 'professional', 'Client Discussion', 'Dedicated client channel for briefs, approvals, and files.', '💼', [
      'general', 'announcements', 'approvals', 'files'
    ]),
    g('recruitment', 'professional', 'Recruitment', 'Hiring pipeline, role briefs, and candidate debriefs.', '👤', [
      'general', 'open-roles', 'debriefs'
    ]),
    g('job-referral', 'professional', 'Job Referral Network', 'Share openings, referrals, and portfolio reviews.', '↗', [
      'general', 'openings', 'referrals', 'resume-reviews'
    ]),
    g('interview-panel', 'professional', 'Interview Panel', 'Coordinate interview loops, rubrics, and scorecards.', '⚖', [
      'general', 'rubrics', 'scorecards'
    ]),
    g('freelance-project', 'professional', 'Freelance Project', 'Scope, milestones, invoices, and deliverables.', '◈', [
      'general', 'milestones', 'deliverables', 'billing'
    ]),
    g('product-feedback', 'professional', 'Product Feedback', 'Collect bug reports, user insights, and feature requests.', '💬', [
      'general', 'bug-reports', 'feature-requests'
    ]),
    g('customer-support', 'professional', 'Customer Support', 'Triage tickets, escalations, and resolution notes.', '🛟', [
      'general', 'triage', 'escalations', 'resolved'
    ])
  ];

  return {
    CATEGORIES,
    PRESET_TEMPLATES
  };
})();
