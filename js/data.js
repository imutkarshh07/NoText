/* ==========================================================================
   NOTEXT — Initial Seed Data & Storage Helpers
   ========================================================================== */

window.NoTextData = (() => {
  const STORAGE_KEY = 'notext_state_v1';

  function createInitialRooms() {
    const now = Date.now();
    return [
      {
        id: 'launch-sequence',
        name: 'Launch sequence',
        code: 'K8M4Q2',
        purpose: 'Final alignment on the editorial launch and handover.',
        template: 'Project collaboration',
        access: 'Locked',
        host: 'Mara Levin',
        hostApproval: true,
        allowAnonymous: true,
        retention: 'Delete at expiration',
        expirationBehavior: 'Lock room and stop new messages',
        maxParticipants: 12,
        status: 'active', // 'active' | 'closed' | 'expired'
        createdAtLabel: '09:00',
        expiresAtLabel: 'TODAY, 12:00 PM',
        totalDurationSec: 3 * 3600,
        remainingSec: 1 * 3600 + 42 * 60 + 16,
        lastActivity: '2 min ago',
        participants: [
          { id: 'p1', name: 'Mara Levin', initials: 'M', role: 'Host', status: 'Online' },
          { id: 'p2', name: 'You', initials: 'Y', role: 'Participant', status: 'Online' },
          { id: 'p3', name: 'Noah Price', initials: 'N', role: 'Participant', status: 'Online' },
          { id: 'p4', name: 'Anonymous Δ', initials: 'Δ', role: 'Anonymous', status: 'Away' }
        ],
        joinRequests: [
          { id: 'jr1', name: 'Elise Kim', initials: 'EK', requestedAgo: 'Requested 2 min ago' }
        ],
        stream: [
          { id: 's1', type: 'system', time: '09:02', text: 'Room created by Mara. Messages expire with the room.' },
          { id: 's2', type: 'message', author: 'Mara', initials: 'M', time: '09:04', text: "Let's use this room to settle the launch sequence. I've pinned the latest brief for context.", pinned: false },
          { id: 's3', type: 'system', time: '09:05', text: 'Anonymous Δ joined the room.' },
          { id: 's4', type: 'message', author: 'Anonymous Δ', initials: 'Δ', time: '09:08', text: 'The quieter opening feels right. We can reveal the product after the first editorial frame.', pinned: false },
          { id: 's5', type: 'message', author: 'You', initials: 'Y', time: '09:10', text: "Agreed. Let's lock the opening and move the product detail to frame three.", pinned: true },
          { id: 's6', type: 'system', time: '09:12', text: 'Decision pinned by You · Opening sequence approved.' },
          { id: 's7', type: 'message', author: 'Noah', initials: 'N', time: '09:14', text: "I'll update the handover notes and attach the final sequence before noon.", pinned: false }
        ],
        tasks: [
          { id: 't1', title: 'Update the handover notes', assignee: 'Noah', done: false },
          { id: 't2', title: 'Approve opening sequence', assignee: 'Mara', done: true }
        ],
        polls: [
          {
            id: 'poll1',
            question: 'Publish editorial teaser before 11:30?',
            options: [
              { id: 'o1', label: 'Yes, publish at 11:15', votes: 3 },
              { id: 'o2', label: 'Hold until noon handover', votes: 1 }
            ],
            votedOptionId: null
          }
        ],
        lastTick: now
      },
      {
        id: 'research-synthesis',
        name: 'Research synthesis',
        code: 'V7N9PL',
        purpose: 'Synthesize user interviews from Q2 field studies.',
        template: 'Study group',
        access: 'Open',
        host: 'Yara Kim',
        hostApproval: false,
        allowAnonymous: true,
        retention: 'Delete messages when the room expires',
        expirationBehavior: 'Lock room and stop new messages',
        maxParticipants: 12,
        status: 'active',
        createdAtLabel: '07:30',
        expiresAtLabel: 'TOMORROW, 02:00 AM',
        totalDurationSec: 20 * 3600,
        remainingSec: 18 * 3600 + 25 * 60 + 40,
        lastActivity: '36 min ago',
        participants: [
          { id: 'rp1', name: 'Yara Kim', initials: 'YK', role: 'Host', status: 'Online' },
          { id: 'rp2', name: 'Soren Lind', initials: 'SL', role: 'Participant', status: 'Online' },
          { id: 'rp3', name: 'Maya Chen', initials: 'MC', role: 'Participant', status: 'Away' },
          { id: 'rp4', name: 'Devon Brooks', initials: 'DB', role: 'Participant', status: 'Online' },
          { id: 'rp5', name: 'Anonymous ○', initials: '○', role: 'Anonymous', status: 'Online' },
          { id: 'rp6', name: 'Liam Patel', initials: 'LP', role: 'Participant', status: 'Away' },
          { id: 'rp7', name: 'Nadia Vance', initials: 'NV', role: 'Participant', status: 'Online' }
        ],
        joinRequests: [],
        stream: [
          { id: 'rs1', type: 'system', time: '07:30', text: 'Room created by Yara. Messages expire with the room.' },
          { id: 'rs2', type: 'message', author: 'Yara', initials: 'YK', time: '08:12', text: 'Key theme from 6 interviews: participants want explicit expiration cues rather than silent auto-delete.', pinned: true },
          { id: 'rs3', type: 'message', author: 'Soren', initials: 'SL', time: '08:40', text: 'Added the retention matrix to the handover notes.', pinned: false }
        ],
        tasks: [
          { id: 'rt1', title: 'Export interview quotes before expiration', assignee: 'Yara', done: false }
        ],
        polls: [],
        lastTick: now
      },
      {
        id: 'friday-critique',
        name: 'Friday critique',
        code: 'R3A1WX',
        purpose: 'Weekly design review for temporary room controls.',
        template: 'Meeting',
        access: 'Open',
        host: 'Mara Levin',
        hostApproval: false,
        allowAnonymous: false,
        retention: 'Delete messages when the room expires',
        expirationBehavior: 'Lock room and stop new messages',
        maxParticipants: 12,
        status: 'expired',
        createdAtLabel: 'Yesterday',
        expiresAtLabel: 'Expired',
        totalDurationSec: 3600,
        remainingSec: 0,
        lastActivity: 'Yesterday',
        participants: Array.from({ length: 9 }, (_, i) => ({
          id: `fc${i}`,
          name: i === 0 ? 'Mara Levin' : `Member ${i + 1}`,
          initials: i === 0 ? 'M' : `M${i + 1}`,
          role: i === 0 ? 'Host' : 'Participant',
          status: 'Offline'
        })),
        joinRequests: [],
        stream: [
          { id: 'fs1', type: 'system', time: '16:00', text: 'Room expired. New messages are disabled.' }
        ],
        tasks: [],
        polls: [],
        lastTick: now
      }
    ];
  }

  function createInitialUser() {
    return {
      loggedIn: true,
      id: 'u-yara',
      displayName: 'Yara Kim',
      username: 'yarakim',
      phoneOrEmail: '+1 555 014 8820',
      bio: 'Editorial lead · Focused conversations only.',
      avatarDataUrl: null
    };
  }

  function createInitialContacts() {
    return [
      {
        id: 'c-mara',
        displayName: 'Mara Levin',
        username: 'maralevin',
        phoneOrEmail: 'mara@notext.local',
        bio: 'Creative director · Launch & editorial systems.',
        initials: 'ML',
        status: 'Online',
        blocked: false
      },
      {
        id: 'c-noah',
        displayName: 'Noah Price',
        username: 'noahprice',
        phoneOrEmail: 'noah@notext.local',
        bio: 'Product engineering.',
        initials: 'NP',
        status: 'Last seen 12m ago',
        blocked: false
      },
      {
        id: 'c-elise',
        displayName: 'Elise Kim',
        username: 'elisekim',
        phoneOrEmail: 'elise@notext.local',
        bio: 'Design researcher.',
        initials: 'EK',
        status: 'Online',
        blocked: false
      }
    ];
  }

  function createInitialChats() {
    return [
      {
        id: 'chat-mara',
        contactId: 'c-mara',
        archived: false,
        muted: false,
        unreadCount: 1,
        pinnedMessageId: null,
        messages: [
          { id: 'dm-1', sender: 'them', text: 'Hey Yara, did you review the frame three timing?', time: '09:18', status: 'read', replyTo: null, edited: false },
          { id: 'dm-2', sender: 'me', text: 'Yes — locked it in the Launch sequence room.', time: '09:20', status: 'read', replyTo: null, edited: false },
          { id: 'dm-3', sender: 'them', text: 'Perfect. Ping me here once the handover notes are exported.', time: '09:22', status: 'delivered', replyTo: null, edited: false }
        ]
      },
      {
        id: 'chat-noah',
        contactId: 'c-noah',
        archived: false,
        muted: false,
        unreadCount: 0,
        pinnedMessageId: null,
        messages: [
          { id: 'dm-4', sender: 'me', text: 'Can you share the final sequence doc?', time: 'Yesterday', status: 'read', replyTo: null, edited: false },
          { id: 'dm-5', sender: 'them', text: 'Uploading it before noon.', time: 'Yesterday', status: 'read', replyTo: null, edited: false }
        ]
      }
    ];
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      return {
        rooms: Array.isArray(parsed.rooms) && parsed.rooms.length ? parsed.rooms : createInitialRooms(),
        user: parsed.user || createInitialUser(),
        contacts: Array.isArray(parsed.contacts) ? parsed.contacts : createInitialContacts(),
        directChats: Array.isArray(parsed.directChats) ? parsed.directChats : createInitialChats(),
        groups: Array.isArray(parsed.groups) ? parsed.groups : [],
        customTemplates: Array.isArray(parsed.customTemplates) ? parsed.customTemplates : [],
        recentTemplateIds: Array.isArray(parsed.recentTemplateIds) ? parsed.recentTemplateIds : []
      };
    } catch {
      return {
        rooms: createInitialRooms(),
        user: createInitialUser(),
        contacts: createInitialContacts(),
        directChats: createInitialChats(),
        groups: [],
        customTemplates: [],
        recentTemplateIds: []
      };
    }
  }

  const syncChannel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('notext_sync') : null;

  function saveState(state, broadcast = true) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      if (broadcast && syncChannel) {
        syncChannel.postMessage({ type: 'state_updated', ts: Date.now() });
      }
    } catch {
      // Ignore storage quota errors
    }
  }

  return {
    loadState,
    saveState,
    syncChannel
  };
})();
