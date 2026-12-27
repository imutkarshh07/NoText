/* ==========================================================================
   NOTEXT — Application Controller & UI Renderer
   ========================================================================== */

(() => {
  const { loadState, saveState } = window.NoTextData;

  const appState = {
    data: loadState(),
    currentView: 'landing', // 'landing' | 'workspace' | 'create' | 'join' | 'room'
    workspaceFilter: 'active',
    wizardStep: 1,
    wizardDraft: {
      name: '',
      purpose: '',
      template: 'Project collaboration',
      lifetimeVal: 2,
      lifetimeUnit: 'hours',
      maxParticipants: 12,
      access: 'Locked',
      code: generateCode(),
      allowAnonymous: true,
      hostApproval: true,
      retention: 'Delete messages when the room expires',
      expirationBehavior: 'Lock room and stop new messages'
    },
    joinTab: 'code',
    joinIdentity: 'temporary',
    activeRoomId: 'launch-sequence',
    roomLeftNav: 'conversation', // 'conversation' | 'participants' | 'outcomes' | 'tasks' | 'polls'
    drawerTab: 'details', // 'details' | 'participants' | 'outcomes' | 'settings'
    drawerOpen: true,
    extendMinutes: 60
  };

  // DOM References
  const views = {
    landing: document.getElementById('view-landing'),
    shell: document.getElementById('view-shell'),
    join: document.getElementById('view-join'),
    room: document.getElementById('view-room'),
    auth: document.getElementById('view-auth')
  };
  const subviews = {
    workspace: document.getElementById('subview-workspace'),
    create: document.getElementById('subview-create'),
    chats: document.getElementById('subview-chats'),
    contacts: document.getElementById('subview-contacts'),
    profile: document.getElementById('subview-profile'),
    templates: document.getElementById('subview-templates')
  };

  // Helpers
  function generateCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let out = '';
    for (let i = 0; i < 6; i++) {
      out += chars[Math.floor(Math.random() * chars.length)];
    }
    return out;
  }

  function formatCode(code) {
    const clean = (code || '').replace(/[^A-Z0-9]/gi, '').toUpperCase();
    if (clean.length === 6) return `${clean.slice(0, 3)}—${clean.slice(3)}`;
    return clean;
  }

  function formatTimer(totalSec) {
    if (totalSec <= 0) return '00:00:00';
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = Math.floor(totalSec % 60);
    return [hrs, mins, secs].map((v) => String(v).padStart(2, '0')).join(':');
  }

  function formatRelativeExpiry(sec) {
    if (sec <= 0) return 'Expired';
    if (sec < 60) return `Expires in ${sec}s`;
    if (sec < 3600) return `Expires in ${Math.ceil(sec / 60)} min`;
    const hrs = Math.floor(sec / 3600);
    const mins = Math.floor((sec % 3600) / 60);
    return mins > 0 ? `Expires in ${hrs}h ${mins}m` : `Expires in ${hrs}h`;
  }

  function formatExpiryClock(sec) {
    const d = new Date(Date.now() + Math.max(0, sec) * 1000);
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }

  function currentTimeHHMM() {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getActiveRoom() {
    return appState.data.rooms.find((r) => r.id === appState.activeRoomId) || appState.data.rooms[0];
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hidden'), 2600);
  }

  // ========================================================================
  // NAVIGATION
  // ========================================================================

  function navigate(viewName, options = {}) {
    appState.currentView = viewName;

    Object.values(views).forEach((v) => v.classList.add('hidden'));
    Object.values(subviews).forEach((s) => s.classList.add('hidden'));

    document.querySelectorAll('.rail-item').forEach((el) => el.classList.remove('active'));

    if (viewName === 'landing') {
      views.landing.classList.remove('hidden');
      window.scrollTo({ top: 0 });
    } else if (viewName === 'auth') {
      views.auth.classList.remove('hidden');
    } else if (viewName === 'workspace') {
      views.shell.classList.remove('hidden');
      subviews.workspace.classList.remove('hidden');
      document.getElementById('rail-rooms').classList.add('active');
      renderWorkspace();
    } else if (viewName === 'chats') {
      views.shell.classList.remove('hidden');
      subviews.chats.classList.remove('hidden');
      document.getElementById('rail-chats').classList.add('active');
    } else if (viewName === 'contacts') {
      views.shell.classList.remove('hidden');
      subviews.contacts.classList.remove('hidden');
      document.getElementById('rail-contacts').classList.add('active');
    } else if (viewName === 'profile') {
      views.shell.classList.remove('hidden');
      subviews.profile.classList.remove('hidden');
    } else if (viewName === 'templates') {
      views.shell.classList.remove('hidden');
      subviews.templates.classList.remove('hidden');
      document.getElementById('rail-templates').classList.add('active');
    } else if (viewName === 'create') {
      views.shell.classList.remove('hidden');
      subviews.create.classList.remove('hidden');
      document.getElementById('rail-create').classList.add('active');
      if (options.reset !== false) {
        appState.wizardStep = 1;
        appState.wizardDraft.name = '';
        appState.wizardDraft.purpose = '';
        appState.wizardDraft.code = generateCode();
        document.getElementById('create-room-name').value = '';
        document.getElementById('create-room-purpose').value = '';
        document.getElementById('create-access-code').value = appState.wizardDraft.code;
      }
      renderWizard();
    } else if (viewName === 'join') {
      views.join.classList.remove('hidden');
      document.getElementById('join-code-error').classList.add('hidden');
    } else if (viewName === 'room') {
      if (options.roomId) appState.activeRoomId = options.roomId;
      views.room.classList.remove('hidden');
      renderRoomView();
    }

    window.dispatchEvent(new CustomEvent('notext:navigate', { detail: { viewName, options } }));
  }

  function formatFileSize(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  function readFilesAsAttachments(fileList) {
    const MAX_BYTES = 2.5 * 1024 * 1024;
    const files = Array.from(fileList || []);
    const promises = files.map(
      (file) =>
        new Promise((resolve) => {
          if (file.size > MAX_BYTES) {
            showToast(`${file.name} exceeds 2.5 MB browser storage limit`);
            resolve(null);
            return;
          }
          const reader = new FileReader();
          reader.onload = () =>
            resolve({
              id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              name: file.name,
              type: file.type || 'application/octet-stream',
              sizeLabel: formatFileSize(file.size),
              dataUrl: reader.result
            });
          reader.onerror = () => resolve(null);
          reader.readAsDataURL(file);
        })
    );
    return Promise.all(promises).then((res) => res.filter(Boolean));
  }

  function renderPendingFilesBar(containerEl, pendingList, onRemove) {
    if (!pendingList.length) {
      containerEl.classList.add('hidden');
      containerEl.innerHTML = '';
      return;
    }
    containerEl.classList.remove('hidden');
    containerEl.innerHTML = pendingList
      .map(
        (att, idx) => `
        <span class="pending-file-pill">
          <span>${escapeHtml(att.name)}</span>
          <span class="mono-label" style="font-size:9px;">${escapeHtml(att.sizeLabel)}</span>
          <button type="button" data-remove-att="${idx}" aria-label="Remove">✕</button>
        </span>
      `
      )
      .join('');
    containerEl.querySelectorAll('[data-remove-att]').forEach((btn) => {
      btn.addEventListener('click', () => onRemove(parseInt(btn.getAttribute('data-remove-att'), 10)));
    });
  }

  function renderAttachmentsHtml(attachments) {
    if (!Array.isArray(attachments) || !attachments.length) return '';
    return `<div class="msg-attachments">${attachments
      .map((att) => {
        if (att.type.startsWith('image/')) {
          return `
            <div>
              <img class="msg-attachment-img" src="${att.dataUrl}" alt="${escapeHtml(att.name)}" />
              <a class="msg-attachment-download" href="${att.dataUrl}" download="${escapeHtml(att.name)}">Download ${escapeHtml(att.name)}</a>
            </div>
          `;
        }
        if (att.type.startsWith('video/')) {
          return `
            <div>
              <video class="msg-attachment-media" controls src="${att.dataUrl}"></video>
              <div><a class="msg-attachment-download" href="${att.dataUrl}" download="${escapeHtml(att.name)}">Download ${escapeHtml(att.name)}</a></div>
            </div>
          `;
        }
        if (att.type.startsWith('audio/')) {
          return `
            <div>
              <audio class="msg-attachment-media" controls src="${att.dataUrl}"></audio>
              <div><a class="msg-attachment-download" href="${att.dataUrl}" download="${escapeHtml(att.name)}">Download ${escapeHtml(att.name)}</a></div>
            </div>
          `;
        }
        return `
          <div class="msg-attachment-file">
            <div>
              <div style="font-weight:500;">${escapeHtml(att.name)}</div>
              <div class="mono-label" style="font-size:9px;">${escapeHtml(att.sizeLabel)}</div>
            </div>
            <a class="msg-attachment-download" href="${att.dataUrl}" download="${escapeHtml(att.name)}">Download</a>
          </div>
        `;
      })
      .join('')}</div>`;
  }

  function applyTemplateToWizard(tpl) {
    appState.wizardStep = 1;
    appState.wizardDraft.name = tpl.suggestedRoomName || tpl.name || '';
    appState.wizardDraft.purpose = tpl.suggestedPurpose || tpl.description || '';
    appState.wizardDraft.template = tpl.templateLabel || 'Temporary discussion';
    appState.wizardDraft.lifetimeVal = tpl.lifetimeVal || 2;
    appState.wizardDraft.lifetimeUnit = tpl.lifetimeUnit || 'hours';
    appState.wizardDraft.maxParticipants = tpl.maxParticipants || 12;
    appState.wizardDraft.access = tpl.access || 'Locked';
    appState.wizardDraft.allowAnonymous = tpl.allowAnonymous !== false;
    appState.wizardDraft.hostApproval = tpl.hostApproval !== false;
    appState.wizardDraft.retention = tpl.retention || 'Delete messages when the room expires';
    appState.wizardDraft.code = generateCode();

    navigate('create', { reset: false });
    document.getElementById('create-room-name').value = appState.wizardDraft.name;
    document.getElementById('create-room-purpose').value = appState.wizardDraft.purpose;
    document.getElementById('create-lifetime-val').value = appState.wizardDraft.lifetimeVal;
    document.getElementById('create-lifetime-unit').value = appState.wizardDraft.lifetimeUnit;
    document.getElementById('create-max-participants').value = String(appState.wizardDraft.maxParticipants);
    document.getElementById('create-access-code').value = appState.wizardDraft.code;
    document.getElementById('create-retention').value = appState.wizardDraft.retention;

    document.querySelectorAll('#create-access-control .segmented-btn').forEach((b) => {
      b.classList.toggle('active', b.getAttribute('data-access') === appState.wizardDraft.access);
    });
    document.getElementById('toggle-anonymous').classList.toggle('active', appState.wizardDraft.allowAnonymous);
    document.getElementById('toggle-host-approval').classList.toggle('active', appState.wizardDraft.hostApproval);
    renderWizard();
  }

  window.NoTextApp = {
    appState,
    navigate,
    showToast,
    escapeHtml,
    currentTimeHHMM,
    readFilesAsAttachments,
    renderPendingFilesBar,
    renderAttachmentsHtml,
    openModal,
    closeModal,
    applyTemplateToWizard
  };

  document.addEventListener('click', (e) => {
    const navTarget = e.target.closest('[data-nav]');
    if (navTarget) {
      e.preventDefault();
      navigate(navTarget.getAttribute('data-nav'));
    }
  });

  // ========================================================================
  // WORKSPACE DASHBOARD
  // ========================================================================

  function renderWorkspace() {
    const rooms = appState.data.rooms;
    const activeRooms = rooms.filter((r) => r.status === 'active');
    const expiredRooms = rooms.filter((r) => r.status !== 'active');

    document.getElementById('count-active').textContent = activeRooms.length;
    document.getElementById('count-expired').textContent = expiredRooms.length;

    const featured = activeRooms[0];
    const featuredSlot = document.getElementById('featured-room-slot');
    if (featured) {
      const shownParticipants = featured.participants.slice(0, 3);
      const extraCount = Math.max(0, featured.participants.length - 3);
      featuredSlot.innerHTML = `
        <div class="featured-room-card" id="open-featured-room">
          <div class="featured-watermark"></div>
          <div>
            <div class="status-dot-label">
              <span class="status-dot"></span>
              <span class="mono-label">ACTIVE NOW</span>
            </div>
            <div class="featured-room-title">${escapeHtml(featured.name)}</div>
            <p class="featured-room-desc">${escapeHtml(featured.purpose)}</p>
          </div>
          <div>
            <span class="mono-label">EXPIRES IN</span>
            <div class="featured-timer-value" data-room-timer="${featured.id}">${formatTimer(featured.remainingSec)}</div>
            <span class="mono-label">${escapeHtml(featured.expiresAtLabel)}</span>
          </div>
          <div>
            <div class="avatar-stack">
              ${shownParticipants.map((p) => `<span class="avatar">${escapeHtml(p.initials)}</span>`).join('')}
              ${extraCount > 0 ? `<span class="avatar">+${extraCount}</span>` : ''}
            </div>
            <div class="workspace-sub" style="font-size:12px;">${featured.participants.length} participants</div>
          </div>
          <button type="button" class="icon-btn-circle" aria-label="Enter room">→</button>
        </div>
      `;
      document.getElementById('open-featured-room').addEventListener('click', () => {
        navigate('room', { roomId: featured.id });
      });
    } else {
      featuredSlot.innerHTML = '';
    }

    let list = rooms;
    if (appState.workspaceFilter === 'active') {
      list = activeRooms;
    } else if (appState.workspaceFilter === 'expired') {
      list = expiredRooms;
    }

    const body = document.getElementById('workspace-rooms-body');
    if (list.length === 0) {
      body.innerHTML = `<div style="padding:36px 8px;color:var(--text-muted);font-size:13px;">No rooms in this view.</div>`;
      return;
    }

    body.innerHTML = list
      .map((room, idx) => {
        const isExpired = room.status !== 'active';
        const accessIcon =
          room.access === 'Locked'
            ? `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`
            : `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="11" width="18" height="11" rx="1"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>`;

        return `
          <div class="rooms-row clickable" data-open-room="${room.id}">
            <div class="room-row-num">${String(idx + 1).padStart(2, '0')}</div>
            <div>
              <div class="room-row-name">${escapeHtml(room.name)}</div>
              <div class="room-row-code">${formatCode(room.code)}</div>
            </div>
            <div class="room-row-meta">${accessIcon}<span>${escapeHtml(room.access)}</span></div>
            <div class="room-row-meta">${room.participants.length} people</div>
            <div class="room-row-meta ${isExpired ? 'expired' : ''}" data-room-timer="${room.id}">
              ${isExpired ? (room.status === 'closed' ? 'Closed' : 'Expired') : formatTimer(room.remainingSec)}
            </div>
            <div class="room-row-meta">${escapeHtml(room.lastActivity)}</div>
            <div style="text-align:right;color:var(--text-secondary);">→</div>
          </div>
        `;
      })
      .join('');

    body.querySelectorAll('[data-open-room]').forEach((row) => {
      row.addEventListener('click', () => navigate('room', { roomId: row.getAttribute('data-open-room') }));
    });
  }

  document.getElementById('workspace-filter-tabs').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-filter]');
    if (!btn) return;
    appState.workspaceFilter = btn.getAttribute('data-filter');
    document.querySelectorAll('#workspace-filter-tabs .filter-tab').forEach((t) => t.classList.remove('active'));
    btn.classList.add('active');
    renderWorkspace();
  });

  // ========================================================================
  // CREATE ROOM 3-STEP WIZARD
  // ========================================================================

  function renderWizard() {
    const step = appState.wizardStep;
    [1, 2, 3].forEach((n) => {
      document.getElementById(`wizard-step-${n}`).classList.toggle('hidden', n !== step);
      const tab = document.querySelector(`[data-step-tab="${n}"]`);
      tab.classList.toggle('active', n === step);
      tab.classList.toggle('completed', n < step);
    });

    document.getElementById('wizard-back-btn').textContent = step === 1 ? 'Cancel' : 'Back';
    document.getElementById('wizard-step-counter').textContent = `STEP ${step} OF 3`;
    document.getElementById('wizard-next-label').textContent = step === 3 ? 'Create room' : 'Continue';

    if (step === 3) {
      syncWizardDraftFromInputs();
      const d = appState.wizardDraft;
      const lifetimeLabel = `${d.lifetimeVal} ${d.lifetimeUnit}`;
      document.getElementById('review-title').textContent = (d.name || 'Untitled Room').toUpperCase();
      document.getElementById('review-purpose').textContent = d.purpose || 'Focused temporary conversation.';
      document.getElementById('review-template').textContent = d.template;
      document.getElementById('review-access').textContent = `${d.access}${d.hostApproval ? ' · Host approval' : ''}`;
      document.getElementById('review-lifetime').textContent = lifetimeLabel;
      document.getElementById('review-participants').textContent = `Up to ${d.maxParticipants}`;
      document.getElementById('review-identity').textContent = d.allowAnonymous ? 'Anonymous permitted' : 'Named participants only';
      document.getElementById('review-retention').textContent = d.retention;
      document.getElementById('review-expire-banner').innerHTML = `This room will automatically expire in <strong>${escapeHtml(lifetimeLabel)}</strong>.`;
    }
  }

  function syncWizardDraftFromInputs() {
    const d = appState.wizardDraft;
    d.name = document.getElementById('create-room-name').value.trim() || 'Untitled room';
    d.purpose = document.getElementById('create-room-purpose').value.trim() || 'Focused temporary conversation.';
    d.lifetimeVal = Math.max(1, parseInt(document.getElementById('create-lifetime-val').value, 10) || 2);
    d.lifetimeUnit = document.getElementById('create-lifetime-unit').value;
    d.maxParticipants = parseInt(document.getElementById('create-max-participants').value, 10) || 12;
    d.code = (document.getElementById('create-access-code').value.trim() || generateCode()).toUpperCase();
    d.retention = document.getElementById('create-retention').value;
    d.expirationBehavior = document.getElementById('create-expiration-behavior').value;
  }

  document.getElementById('template-grid').addEventListener('click', (e) => {
    const card = e.target.closest('.template-card');
    if (!card) return;
    document.querySelectorAll('#template-grid .template-card').forEach((c) => c.classList.remove('selected'));
    card.classList.add('selected');
    appState.wizardDraft.template = card.getAttribute('data-template');
  });

  document.getElementById('create-access-control').addEventListener('click', (e) => {
    const btn = e.target.closest('.segmented-btn');
    if (!btn) return;
    document.querySelectorAll('#create-access-control .segmented-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    appState.wizardDraft.access = btn.getAttribute('data-access');
  });

  document.getElementById('toggle-anonymous').addEventListener('click', (e) => {
    const btn = e.currentTarget;
    btn.classList.toggle('active');
    appState.wizardDraft.allowAnonymous = btn.classList.contains('active');
  });

  document.getElementById('toggle-host-approval').addEventListener('click', (e) => {
    const btn = e.currentTarget;
    btn.classList.toggle('active');
    appState.wizardDraft.hostApproval = btn.classList.contains('active');
  });

  document.getElementById('wizard-back-btn').addEventListener('click', () => {
    if (appState.wizardStep === 1) {
      navigate('workspace');
    } else {
      appState.wizardStep -= 1;
      renderWizard();
    }
  });

  document.getElementById('wizard-next-btn').addEventListener('click', () => {
    if (appState.wizardStep === 1) {
      const nameInput = document.getElementById('create-room-name');
      if (!nameInput.value.trim()) {
        nameInput.focus();
        showToast('Enter a room name to continue');
        return;
      }
    }
    if (appState.wizardStep < 3) {
      appState.wizardStep += 1;
      renderWizard();
      return;
    }

    syncWizardDraftFromInputs();
    const d = appState.wizardDraft;
    const multiplier = d.lifetimeUnit === 'minutes' ? 60 : d.lifetimeUnit === 'hours' ? 3600 : 86400;
    const durationSec = d.lifetimeVal * multiplier;
    const newId = `room-${Date.now()}`;

    const newRoom = {
      id: newId,
      name: d.name,
      code: d.code,
      purpose: d.purpose,
      template: d.template,
      access: d.access,
      host: 'Yara Kim',
      hostApproval: d.hostApproval,
      allowAnonymous: d.allowAnonymous,
      retention: d.retention,
      expirationBehavior: d.expirationBehavior,
      maxParticipants: d.maxParticipants,
      status: 'active',
      createdAtLabel: currentTimeHHMM(),
      expiresAtLabel: `IN ${d.lifetimeVal} ${d.lifetimeUnit.toUpperCase()}`,
      totalDurationSec: durationSec,
      remainingSec: durationSec,
      lastActivity: 'Just now',
      participants: [
        { id: 'host-you', name: 'Yara Kim (You)', initials: 'YK', role: 'Host', status: 'Online' }
      ],
      joinRequests: [],
      stream: [
        {
          id: `sys-${Date.now()}`,
          type: 'system',
          time: currentTimeHHMM(),
          text: 'Room created by You. Messages expire with the room.'
        }
      ],
      tasks: [],
      polls: [],
      lastTick: Date.now()
    };

    appState.data.rooms.unshift(newRoom);
    saveState(appState.data);
    showToast(`Created "${newRoom.name}"`);
    navigate('room', { roomId: newId });
  });

  // ========================================================================
  // JOIN ROOM SPLIT SCREEN
  // ========================================================================

  document.getElementById('join-tabs').addEventListener('click', (e) => {
    const tab = e.target.closest('[data-join-tab]');
    if (!tab) return;
    appState.joinTab = tab.getAttribute('data-join-tab');
    document.querySelectorAll('#join-tabs .join-tab').forEach((t) => t.classList.remove('active'));
    tab.classList.add('active');

    document.getElementById('join-panel-code').classList.toggle('hidden', appState.joinTab !== 'code');
    document.getElementById('join-panel-link').classList.toggle('hidden', appState.joinTab !== 'link');
    document.getElementById('join-panel-qr').classList.toggle('hidden', appState.joinTab !== 'qr');
    document.getElementById('join-password-wrap').classList.toggle('hidden', appState.joinTab === 'qr');
  });

  document.getElementById('join-identity-grid').addEventListener('click', (e) => {
    const card = e.target.closest('[data-identity]');
    if (!card) return;
    appState.joinIdentity = card.getAttribute('data-identity');
    document.querySelectorAll('#join-identity-grid .identity-card').forEach((c) => c.classList.remove('selected'));
    card.classList.add('selected');
    document.getElementById('join-custom-name').classList.toggle('hidden', appState.joinIdentity !== 'custom');
  });

  document.getElementById('join-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const errorEl = document.getElementById('join-code-error');
    errorEl.classList.add('hidden');

    let targetRoom = null;
    if (appState.joinTab === 'code') {
      const entered = document.getElementById('join-code-input').value.replace(/[^A-Z0-9]/gi, '').toUpperCase();
      targetRoom = appState.data.rooms.find((r) => r.code.toUpperCase() === entered && r.status === 'active');
      if (!targetRoom) {
        errorEl.classList.remove('hidden');
        return;
      }
    } else if (appState.joinTab === 'link') {
      const linkVal = document.getElementById('join-link-input').value.trim();
      if (!linkVal) {
        showToast('Enter a valid invite link');
        return;
      }
      targetRoom = appState.data.rooms.find((r) => r.status === 'active') || appState.data.rooms[0];
    } else {
      targetRoom = appState.data.rooms.find((r) => r.status === 'active') || appState.data.rooms[0];
    }

    if (!targetRoom) return;

    let displayName = 'Yara';
    let initials = 'YK';
    if (appState.joinIdentity === 'anonymous') {
      displayName = 'Anonymous ◇';
      initials = '◇';
    } else if (appState.joinIdentity === 'custom') {
      const custom = document.getElementById('join-custom-name').value.trim();
      if (custom) {
        displayName = custom;
        initials = custom.slice(0, 2).toUpperCase();
      }
    }

    targetRoom.stream.push({
      id: `sys-${Date.now()}`,
      type: 'system',
      time: currentTimeHHMM(),
      text: `${displayName} joined the room.`
    });
    saveState(appState.data);
    showToast(`Joined ${targetRoom.name}`);
    navigate('room', { roomId: targetRoom.id });
  });

  // ========================================================================
  // ACTIVE ROOM WORKSPACE
  // ========================================================================

  function renderRoomView() {
    const room = getActiveRoom();
    if (!room) return;

    const isClosed = room.status !== 'active';

    document.getElementById('room-sidebar-title').textContent = room.name.toUpperCase();
    document.getElementById('room-sidebar-code').textContent = formatCode(room.code);
    document.getElementById('room-topbar-title').textContent = room.name.toUpperCase();
    const pCount = room.participants.length;
    document.getElementById('room-topbar-meta').textContent = `• ${pCount} ${pCount === 1 ? 'participant' : 'participants'} · ${room.access}`;

    const timerEl = document.getElementById('room-topbar-timer');
    timerEl.setAttribute('data-room-timer', room.id);
    timerEl.textContent = formatTimer(room.remainingSec);

    const topProgressEl = document.getElementById('room-topbar-progress');
    if (topProgressEl) {
      const pct = room.totalDurationSec > 0
        ? Math.min(100, Math.max(0, Math.round((room.remainingSec / room.totalDurationSec) * 100)))
        : 0;
      topProgressEl.setAttribute('data-room-progress', room.id);
      topProgressEl.style.width = `${pct}%`;
    }

    // Counts (hide 0s to keep sidebar clean)
    const pinnedCount = room.stream.filter((s) => s.pinned).length;
    const outcomesCount = pinnedCount + room.tasks.length;
    document.getElementById('nav-count-messages').textContent = room.stream.length || '';
    document.getElementById('nav-count-participants').textContent = pCount || '';
    document.getElementById('nav-count-outcomes').textContent = outcomesCount || '';
    document.getElementById('nav-count-tasks').textContent = room.tasks.length || '';
    document.getElementById('nav-count-polls').textContent = room.polls.length || '';

    // Warning bar
    const warningText = document.getElementById('room-warning-text');
    const warningBtn = document.getElementById('warning-extend-btn');
    if (isClosed) {
      warningText.textContent = 'This room is closed. New messages are disabled.';
      warningBtn.classList.add('hidden');
    } else if (room.remainingSec < 2 * 3600) {
      warningText.textContent = 'Room expires in less than 2 hours';
      warningBtn.classList.remove('hidden');
    } else {
      warningText.textContent = `Room active · Expires ${room.expiresAtLabel.toLowerCase()}`;
      warningBtn.classList.remove('hidden');
    }

    // Composer state
    const composerInput = document.getElementById('room-composer-input');
    const composerSend = document.getElementById('room-composer-send');
    const composerAttach = document.getElementById('room-attach-btn');
    composerInput.disabled = isClosed;
    composerSend.disabled = isClosed;
    if (composerAttach) composerAttach.disabled = isClosed;
    composerInput.placeholder = isClosed
      ? 'This room is closed. New messages are disabled.'
      : `Write a message to ${room.name}...`;

    // Left nav active state
    document.querySelectorAll('#room-left-nav .room-nav-item').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-room-nav') === appState.roomLeftNav);
    });

    // Drawer collapsed state
    views.room.classList.toggle('drawer-collapsed', !appState.drawerOpen);

    renderRoomStream(room);
    renderRoomDrawer(room);
  }

  function renderRoomStream(room) {
    const streamEl = document.getElementById('room-stream');

    if (appState.roomLeftNav === 'polls') {
      streamEl.innerHTML = `
        <div class="stream-date-divider">ACTIVE POLLS</div>
        ${
          room.polls.length === 0
            ? '<p style="color:var(--text-muted);font-size:13px;">No polls in this room yet.</p>'
            : room.polls
                .map((poll) => {
                  const total = poll.options.reduce((sum, o) => sum + o.votes, 0) || 1;
                  return `
                    <div class="decision-card" style="max-width:560px;">
                      <div class="mono-label" style="margin-bottom:8px;">POLL</div>
                      <div style="font-size:15px;font-weight:500;margin-bottom:16px;">${escapeHtml(poll.question)}</div>
                      <div style="display:flex;flex-direction:column;gap:8px;">
                        ${poll.options
                          .map((opt) => {
                            const pct = Math.round((opt.votes / total) * 100);
                            const voted = poll.votedOptionId === opt.id;
                            return `
                              <button type="button" class="template-card ${voted ? 'selected' : ''}" style="border:1px solid var(--border-subtle);" data-vote-poll="${poll.id}" data-vote-opt="${opt.id}">
                                <span>${escapeHtml(opt.label)}</span>
                                <span class="mono-label">${pct}% (${opt.votes})</span>
                              </button>
                            `;
                          })
                          .join('')}
                      </div>
                    </div>
                  `;
                })
                .join('')
        }
      `;
      streamEl.querySelectorAll('[data-vote-poll]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const poll = room.polls.find((p) => p.id === btn.getAttribute('data-vote-poll'));
          const optId = btn.getAttribute('data-vote-opt');
          if (!poll) return;
          if (poll.votedOptionId) {
            const prev = poll.options.find((o) => o.id === poll.votedOptionId);
            if (prev && prev.votes > 0) prev.votes -= 1;
          }
          const next = poll.options.find((o) => o.id === optId);
          if (next) next.votes += 1;
          poll.votedOptionId = optId;
          saveState(appState.data);
          renderRoomStream(room);
        });
      });
      return;
    }

    const itemsHtml = room.stream
      .map((item, index) => {
        if (item.type === 'system') {
          return `
            <div class="system-event">
              <span class="system-event-time">${escapeHtml(item.time)}</span>
              <span>◇ &nbsp;${escapeHtml(item.text)}</span>
            </div>
          `;
        }

        const newDivider =
          index === room.stream.length - 1
            ? `<div class="stream-date-divider">NEW</div>`
            : '';

        return `
          <div class="chat-msg">
            <span class="avatar">${escapeHtml(item.initials)}</span>
            <div class="chat-msg-body">
              <div class="chat-msg-head">
                <span class="chat-msg-author">${escapeHtml(item.author)}</span>
                <span class="chat-msg-time">${escapeHtml(item.time)}</span>
                ${item.pinned ? `<span class="pinned-badge">✦ PINNED DECISION</span>` : ''}
              </div>
              ${item.text ? `<div class="chat-msg-text">${escapeHtml(item.text)}</div>` : ''}
              ${renderAttachmentsHtml(item.attachments)}
            </div>
            <div class="chat-msg-actions">
              <button type="button" class="pin-btn" data-toggle-pin="${item.id}">
                ${item.pinned ? 'Unpin' : 'Pin decision'}
              </button>
            </div>
          </div>
          ${newDivider}
        `;
      })
      .join('');

    streamEl.innerHTML = `
      <div class="stream-date-divider">TODAY, 4 JUNE</div>
      ${itemsHtml}
    `;

    streamEl.querySelectorAll('[data-toggle-pin]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const msg = room.stream.find((m) => m.id === btn.getAttribute('data-toggle-pin'));
        if (!msg) return;
        msg.pinned = !msg.pinned;
        saveState(appState.data);
        renderRoomView();
        showToast(msg.pinned ? 'Pinned to room outcomes' : 'Removed from pinned decisions');
      });
    });

    streamEl.scrollTop = streamEl.scrollHeight;
  }

  function renderRoomDrawer(room) {
    document.querySelectorAll('#drawer-tabs .drawer-tab').forEach((t) => {
      const tabName = t.getAttribute('data-drawer-tab');
      const isActive =
        (appState.drawerTab === 'details' && tabName === 'details') ||
        (appState.drawerTab === 'outcomes' && tabName === 'outcomes');
      t.classList.toggle('active', isActive);
    });

    const content = document.getElementById('drawer-content');

    if (appState.drawerTab === 'details') {
      const pct = room.totalDurationSec > 0
        ? Math.min(100, Math.max(0, Math.round((room.remainingSec / room.totalDurationSec) * 100)))
        : 0;

      content.innerHTML = `
        <div class="drawer-section">
          <div style="display:flex;align-items:center;justify-content:space-between;">
            <span class="mono-label">ROOM LIFETIME</span>
            <span class="mono-label" data-room-pct="${room.id}" style="color:var(--accent-plum-light);">${pct}%</span>
          </div>
          <div class="drawer-big-timer" data-room-timer="${room.id}">${formatTimer(room.remainingSec)}</div>
          <div class="workspace-sub" data-room-expires="${room.id}" style="font-size:12px;">${room.status === 'closed' ? 'Room closed' : formatRelativeExpiry(room.remainingSec)}</div>
          <div class="progress-track-wrap">
            <div class="progress-track">
              <div class="progress-fill" data-room-progress="${room.id}" style="width:${pct}%"></div>
            </div>
            <div class="progress-logo-marker" data-room-marker="${room.id}" style="left:${pct}%">
              <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <circle cx="6.5" cy="6.5" r="4.5" />
                <rect x="13" y="2" width="9" height="9" />
                <polygon points="12,13 22,22 2,22" />
              </svg>
            </div>
          </div>
          <div style="display:flex;justify-content:space-between;font-size:11px;color:var(--text-muted);margin-bottom:18px;">
            <span>Created ${escapeHtml(room.createdAtLabel)}</span>
            <span>Expires ${formatExpiryClock(room.remainingSec)}</span>
          </div>
          <button type="button" class="btn btn-outline btn-block" id="drawer-extend-btn" ${room.status !== 'active' ? 'disabled' : ''}>
            Request more time
          </button>
        </div>

        <div class="drawer-section">
          <div style="font-size:13.5px;font-weight:600;margin-bottom:4px;">Room details</div>
          <div class="detail-kv-list">
            <div class="detail-kv-row"><span>Purpose</span><span>${escapeHtml(room.template)}</span></div>
            <div class="detail-kv-row"><span>Access</span><span>${escapeHtml(room.access)}</span></div>
            <div class="detail-kv-row"><span>Host</span><span>${escapeHtml(room.host)}</span></div>
            <div class="detail-kv-row"><span>Retention</span><span>${escapeHtml(room.retention)}</span></div>
          </div>
        </div>

        <div class="drawer-section">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;">
            <span style="font-size:13.5px;font-weight:600;">Participants</span>
            <button type="button" class="workspace-sub" style="font-size:12px;" id="drawer-view-all-participants">View all</button>
          </div>
          ${room.participants
            .slice(0, 3)
            .map(
              (p) => `
              <div class="participant-row">
                <div class="participant-info">
                  <span class="avatar">${escapeHtml(p.initials)}</span>
                  <div>
                    <div class="participant-name">${escapeHtml(p.name)}</div>
                    <div class="participant-role">${escapeHtml(p.role)}</div>
                  </div>
                </div>
                <span class="status-dot" style="opacity:${p.status === 'Online' ? 1 : 0.35};"></span>
              </div>
            `
            )
            .join('')}
        </div>
      `;

      const extBtn = document.getElementById('drawer-extend-btn');
      if (extBtn) extBtn.addEventListener('click', () => openModal('modal-extend'));
      document.getElementById('drawer-view-all-participants').addEventListener('click', () => {
        appState.drawerTab = 'participants';
        renderRoomDrawer(room);
      });
    } else if (appState.drawerTab === 'participants') {
      content.innerHTML = `
        <span class="mono-label">${room.participants.length} IN THIS ROOM</span>
        <h3 class="serif-title" style="font-size:26px;margin:6px 0 18px;">Participants</h3>

        ${
          room.joinRequests.length > 0
            ? room.joinRequests
                .map(
                  (jr) => `
                  <div class="join-request-card">
                    <span class="mono-label">JOIN REQUEST</span>
                    <div class="participant-info" style="margin-top:12px;">
                      <span class="avatar avatar-lg">${escapeHtml(jr.initials)}</span>
                      <div>
                        <div class="participant-name">${escapeHtml(jr.name)}</div>
                        <div class="participant-role">${escapeHtml(jr.requestedAgo)}</div>
                      </div>
                    </div>
                    <div class="join-request-actions">
                      <button type="button" class="btn btn-outline btn-sm" data-decline-jr="${jr.id}">Decline</button>
                      <button type="button" class="btn btn-primary btn-sm" data-approve-jr="${jr.id}">Approve</button>
                    </div>
                  </div>
                `
                )
                .join('')
            : ''
        }

        <div>
          ${room.participants
            .map(
              (p) => `
              <div class="participant-row">
                <div class="participant-info">
                  <span class="avatar">${escapeHtml(p.initials)}</span>
                  <div>
                    <div class="participant-name">${escapeHtml(p.name)}</div>
                    <div class="participant-role">${escapeHtml(p.role)} · ${escapeHtml(p.status)}</div>
                  </div>
                </div>
                <span style="color:var(--text-muted);letter-spacing:2px;">•••</span>
              </div>
            `
            )
            .join('')}
        </div>
      `;

      content.querySelectorAll('[data-approve-jr]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const jrId = btn.getAttribute('data-approve-jr');
          const idx = room.joinRequests.findIndex((j) => j.id === jrId);
          if (idx === -1) return;
          const [jr] = room.joinRequests.splice(idx, 1);
          room.participants.push({
            id: `p-${Date.now()}`,
            name: jr.name,
            initials: jr.initials,
            role: 'Participant',
            status: 'Online'
          });
          room.stream.push({
            id: `sys-${Date.now()}`,
            type: 'system',
            time: currentTimeHHMM(),
            text: `${jr.name} was admitted to the room.`
          });
          saveState(appState.data);
          renderRoomView();
          showToast(`${jr.name} approved`);
        });
      });

      content.querySelectorAll('[data-decline-jr]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const jrId = btn.getAttribute('data-decline-jr');
          room.joinRequests = room.joinRequests.filter((j) => j.id !== jrId);
          saveState(appState.data);
          renderRoomView();
          showToast('Join request declined');
        });
      });
    } else if (appState.drawerTab === 'outcomes') {
      const pinned = room.stream.filter((m) => m.pinned);
      content.innerHTML = `
        <div class="drawer-section">
          <span class="mono-label">HANDOVER</span>
          <h3 class="serif-title" style="font-size:26px;line-height:1.15;margin:8px 0 18px;">What this room will leave behind.</h3>
          <button type="button" class="btn btn-outline" id="export-outcomes-btn">
            <span>Export outcomes</span>
            <span>→</span>
          </button>
        </div>

        <div class="drawer-section">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
            <span style="font-size:13.5px;font-weight:600;">Pinned decisions</span>
            <span class="mono-label">${pinned.length}</span>
          </div>
          <div style="display:flex;flex-direction:column;gap:10px;">
            ${
              pinned.length === 0
                ? '<p style="font-size:12.5px;color:var(--text-muted);">Hover any message to pin a decision.</p>'
                : pinned
                    .map(
                      (m) => `
                    <div class="decision-card">
                      <div>✦ &nbsp;${escapeHtml(m.text)}</div>
                      <div class="decision-card-meta">${escapeHtml(m.author)} · ${escapeHtml(m.time)}</div>
                    </div>
                  `
                    )
                    .join('')
            }
          </div>
        </div>

        <div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
            <span style="font-size:13.5px;font-weight:600;">Tasks</span>
            <button type="button" style="font-size:12px;color:var(--text-secondary);" id="add-task-toggle-btn">+ Add</button>
          </div>
          <form id="inline-task-form" class="hidden" style="margin-bottom:12px;display:flex;gap:8px;">
            <input id="inline-task-input" class="input-box" style="padding:8px 10px;" type="text" placeholder="New task..." />
            <button type="submit" class="btn btn-primary btn-sm">Add</button>
          </form>
          ${
            room.tasks.length === 0
              ? '<p style="font-size:12.5px;color:var(--text-muted);">No tasks assigned yet.</p>'
              : room.tasks
                  .map(
                    (t) => `
                  <div class="task-row" data-toggle-task="${t.id}">
                    <span class="task-checkbox ${t.done ? 'checked' : ''}">${t.done ? '✓' : ''}</span>
                    <div>
                      <div class="task-title ${t.done ? 'done' : ''}">${escapeHtml(t.title)}</div>
                      <div class="task-assignee">${escapeHtml(t.assignee)}</div>
                    </div>
                  </div>
                `
                  )
                  .join('')
          }
        </div>
      `;

      document.getElementById('export-outcomes-btn').addEventListener('click', () => exportOutcomes(room));

      const addTaskBtn = document.getElementById('add-task-toggle-btn');
      const taskForm = document.getElementById('inline-task-form');
      taskForm.style.display = 'none';
      addTaskBtn.addEventListener('click', () => {
        const isHidden = taskForm.style.display === 'none';
        taskForm.style.display = isHidden ? 'flex' : 'none';
        taskForm.classList.toggle('hidden', !isHidden);
        if (isHidden) document.getElementById('inline-task-input').focus();
      });

      taskForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const val = document.getElementById('inline-task-input').value.trim();
        if (!val) return;
        room.tasks.push({ id: `t-${Date.now()}`, title: val, assignee: 'You', done: false });
        saveState(appState.data);
        renderRoomView();
      });

      content.querySelectorAll('[data-toggle-task]').forEach((row) => {
        row.addEventListener('click', () => {
          const task = room.tasks.find((t) => t.id === row.getAttribute('data-toggle-task'));
          if (!task) return;
          task.done = !task.done;
          saveState(appState.data);
          renderRoomView();
        });
      });
    } else if (appState.drawerTab === 'settings') {
      content.innerHTML = `
        <span class="mono-label">HOST CONTROLS</span>
        <h3 class="serif-title" style="font-size:26px;margin:6px 0 6px;">Room settings</h3>
        <p class="workspace-sub" style="font-size:12px;margin-bottom:24px;">Only hosts can change access, retention, and lifecycle controls.</p>

        <div class="field-group" style="margin-bottom:20px;">
          <label class="mono-label" for="settings-access-mode">ACCESS MODE</label>
          <select id="settings-access-mode" class="select-box">
            <option value="Locked" ${room.access === 'Locked' ? 'selected' : ''}>Locked (Code &amp; approval)</option>
            <option value="Open" ${room.access === 'Open' ? 'selected' : ''}>Open (Anyone with link)</option>
          </select>
        </div>

        <div class="field-group" style="margin-bottom:20px;">
          <span class="mono-label">ROOM CODE</span>
          <div style="display:flex;">
            <input class="input-box" type="text" readonly value="${escapeHtml(room.code)}" />
            <button type="button" class="btn btn-outline" id="settings-copy-code" style="border-left:none;">Copy</button>
          </div>
        </div>

        <div class="toggle-card" style="margin-bottom:12px;">
          <div>
            <div class="toggle-card-title">Host approval</div>
            <div class="toggle-card-desc">Approve each new participant.</div>
          </div>
          <button type="button" class="toggle-switch ${room.hostApproval ? 'active' : ''}" id="settings-host-approval"></button>
        </div>

        <div class="toggle-card" style="margin-bottom:28px;">
          <div>
            <div class="toggle-card-title">Anonymous participation</div>
            <div class="toggle-card-desc">Allow generated room identities.</div>
          </div>
          <button type="button" class="toggle-switch ${room.allowAnonymous ? 'active' : ''}" id="settings-anonymous"></button>
        </div>

        <div style="padding-top:20px;border-top:1px solid var(--border-subtle);display:flex;flex-direction:column;gap:10px;">
          <span class="mono-label">LIFECYCLE CONTROLS</span>
          <button type="button" class="btn btn-outline btn-block" id="settings-retention-btn">Request permanent retention</button>
          <button type="button" class="btn btn-danger-outline btn-block" id="settings-close-room-btn" ${room.status !== 'active' ? 'disabled' : ''}>
            Close this room
          </button>
        </div>
      `;

      document.getElementById('settings-access-mode').addEventListener('change', (e) => {
        room.access = e.target.value;
        saveState(appState.data);
        renderRoomView();
        showToast(`Access mode set to ${room.access}`);
      });

      document.getElementById('settings-copy-code').addEventListener('click', () => copyCode(room.code));

      document.getElementById('settings-host-approval').addEventListener('click', (e) => {
        room.hostApproval = !room.hostApproval;
        e.currentTarget.classList.toggle('active', room.hostApproval);
        saveState(appState.data);
      });

      document.getElementById('settings-anonymous').addEventListener('click', (e) => {
        room.allowAnonymous = !room.allowAnonymous;
        e.currentTarget.classList.toggle('active', room.allowAnonymous);
        saveState(appState.data);
      });

      document.getElementById('settings-retention-btn').addEventListener('click', () => openModal('modal-retention'));
      document.getElementById('settings-close-room-btn').addEventListener('click', () => openModal('modal-close-room'));
    }
  }

  function exportOutcomes(room) {
    const pinned = room.stream.filter((m) => m.pinned);
    const lines = [
      `# ${room.name} (${formatCode(room.code)})`,
      `Purpose: ${room.purpose}`,
      `Retention: ${room.retention}`,
      '',
      '## Pinned Decisions',
      ...(pinned.length ? pinned.map((m) => `- [${m.time}] ${m.author}: ${m.text}`) : ['- None']),
      '',
      '## Tasks',
      ...(room.tasks.length ? room.tasks.map((t) => `- [${t.done ? 'x' : ' '}] ${t.title} (${t.assignee})`) : ['- None'])
    ].join('\n');

    const blob = new Blob([lines], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${room.id}-outcomes.md`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported outcomes markdown');
  }

  function copyCode(code) {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(code).catch(() => {});
    }
    showToast(`Copied room code ${formatCode(code)}`);
  }

  // Room Left Nav & Drawer Controls
  document.getElementById('room-left-nav').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-room-nav]');
    if (!btn) return;
    const target = btn.getAttribute('data-room-nav');
    appState.roomLeftNav = target;
    appState.drawerOpen = true;
    if (target === 'participants') appState.drawerTab = 'participants';
    else if (target === 'outcomes' || target === 'tasks') appState.drawerTab = 'outcomes';
    else if (target === 'conversation') appState.drawerTab = 'details';
    renderRoomView();
  });

  document.getElementById('open-room-settings-btn').addEventListener('click', () => {
    appState.drawerOpen = true;
    appState.drawerTab = 'settings';
    renderRoomView();
  });

  document.getElementById('drawer-tabs').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-drawer-tab]');
    if (!btn) return;
    appState.drawerTab = btn.getAttribute('data-drawer-tab');
    renderRoomDrawer(getActiveRoom());
  });

  document.getElementById('toggle-drawer-btn').addEventListener('click', () => {
    appState.drawerOpen = !appState.drawerOpen;
    views.room.classList.toggle('drawer-collapsed', !appState.drawerOpen);
  });

  document.getElementById('close-drawer-btn').addEventListener('click', () => {
    appState.drawerOpen = false;
    views.room.classList.add('drawer-collapsed');
  });

  document.getElementById('room-copy-code-btn').addEventListener('click', () => {
    copyCode(getActiveRoom().code);
  });

  document.getElementById('warning-extend-btn').addEventListener('click', () => openModal('modal-extend'));

  // ========================================================================
  // ROOM MEETING / CALL STAGE
  // ========================================================================
  let callActive = false;
  let callStream = null;
  let micEnabled = true;
  let camEnabled = true;

  function renderCallStage() {
    const stage = document.getElementById('room-call-stage');
    const callBtn = document.getElementById('room-call-btn');
    const room = getActiveRoom();
    if (!stage || !callBtn) return;

    stage.classList.toggle('hidden', !callActive);
    callBtn.classList.toggle('active-plum', callActive);
    if (!callActive || !room) return;

    const micBtn = document.getElementById('call-mic-btn');
    const camBtn = document.getElementById('call-cam-btn');
    micBtn.textContent = micEnabled ? 'Mic on' : 'Mic muted';
    camBtn.textContent = camEnabled ? 'Camera on' : 'Camera off';

    const tilesEl = document.getElementById('call-tiles');
    const hasVideo = Boolean(callStream && camEnabled && callStream.getVideoTracks().length > 0);
    const others = room.participants.slice(0, 3).filter((p) => !p.name.includes('You'));

    tilesEl.innerHTML = `
      <div class="call-tile self">
        ${hasVideo ? '<video id="call-local-video" autoplay muted playsinline></video>' : '<span class="avatar avatar-lg">Y</span>'}
        <span class="call-tile-label">You · ${micEnabled ? 'Mic on' : 'Muted'}</span>
      </div>
      ${others
        .map(
          (p) => `
          <div class="call-tile">
            <span class="avatar avatar-lg">${escapeHtml(p.initials)}</span>
            <span class="call-tile-label">${escapeHtml(p.name)}</span>
          </div>
        `
        )
        .join('')}
    `;

    if (hasVideo) {
      const videoEl = document.getElementById('call-local-video');
      if (videoEl) videoEl.srcObject = callStream;
    }
  }

  async function startRoomCall() {
    const room = getActiveRoom();
    if (!room || room.status !== 'active') {
      showToast('Room is closed');
      return;
    }
    callActive = true;
    micEnabled = true;
    camEnabled = true;

    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      try {
        callStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: true });
      } catch {
        try {
          callStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
          camEnabled = false;
        } catch {
          callStream = null;
          micEnabled = false;
          camEnabled = false;
          document.getElementById('call-notice').textContent =
            'Camera/microphone permission unavailable. Joined in listen-only preview.';
        }
      }
    }

    room.stream.push({
      id: `sys-${Date.now()}`,
      type: 'system',
      time: currentTimeHHMM(),
      text: 'You joined the room call.'
    });
    saveState(appState.data);
    renderRoomView();
    renderCallStage();
  }

  function stopRoomCall(postEvent = true) {
    if (callStream) {
      callStream.getTracks().forEach((t) => t.stop());
      callStream = null;
    }
    if (callActive && postEvent) {
      const room = getActiveRoom();
      if (room) {
        room.stream.push({
          id: `sys-${Date.now()}`,
          type: 'system',
          time: currentTimeHHMM(),
          text: 'You left the room call.'
        });
        saveState(appState.data);
        renderRoomView();
      }
    }
    callActive = false;
    renderCallStage();
  }

  document.getElementById('room-call-btn').addEventListener('click', () => {
    if (callActive) stopRoomCall(true);
    else startRoomCall();
  });

  document.getElementById('call-mic-btn').addEventListener('click', () => {
    if (!callStream) {
      showToast('No microphone stream available');
      return;
    }
    micEnabled = !micEnabled;
    callStream.getAudioTracks().forEach((t) => {
      t.enabled = micEnabled;
    });
    renderCallStage();
  });

  document.getElementById('call-cam-btn').addEventListener('click', () => {
    if (!callStream || callStream.getVideoTracks().length === 0) {
      showToast('No camera stream available');
      return;
    }
    camEnabled = !camEnabled;
    callStream.getVideoTracks().forEach((t) => {
      t.enabled = camEnabled;
    });
    renderCallStage();
  });

  document.getElementById('call-leave-btn').addEventListener('click', () => stopRoomCall(true));

  window.addEventListener('notext:navigate', (e) => {
    if (e.detail?.viewName !== 'room' && callActive) {
      stopRoomCall(false);
    }
  });

  let roomPendingAttachments = [];
  const roomFileInput = document.getElementById('room-file-input');
  const roomPendingBar = document.getElementById('room-pending-files');

  function refreshRoomPendingBar() {
    renderPendingFilesBar(roomPendingBar, roomPendingAttachments, (idx) => {
      roomPendingAttachments.splice(idx, 1);
      refreshRoomPendingBar();
    });
  }

  document.getElementById('room-attach-btn').addEventListener('click', () => {
    roomFileInput.click();
  });

  roomFileInput.addEventListener('change', async (e) => {
    const added = await readFilesAsAttachments(e.target.files);
    roomPendingAttachments = roomPendingAttachments.concat(added);
    roomFileInput.value = '';
    refreshRoomPendingBar();
  });

  // Composer Submit
  document.getElementById('room-composer-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const room = getActiveRoom();
    if (!room || room.status !== 'active') return;
    const input = document.getElementById('room-composer-input');
    const text = input.value.trim();
    if (!text && roomPendingAttachments.length === 0) return;

    room.stream.push({
      id: `m-${Date.now()}`,
      type: 'message',
      author: 'You',
      initials: 'Y',
      time: currentTimeHHMM(),
      text,
      attachments: roomPendingAttachments.slice(),
      pinned: false
    });
    room.lastActivity = 'Just now';
    input.value = '';
    roomPendingAttachments = [];
    refreshRoomPendingBar();
    saveState(appState.data);
    renderRoomView();
  });

  // ========================================================================
  // MODALS
  // ========================================================================

  function openModal(modalId) {
    document.getElementById('modal-backdrop').classList.remove('hidden');
    [
      'modal-extend',
      'modal-retention',
      'modal-close-room',
      'modal-create-choice',
      'modal-template-preview',
      'modal-customize-group',
      'modal-custom-template'
    ].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.classList.toggle('hidden', id !== modalId);
    });
    if (modalId === 'modal-close-room') {
      const input = document.getElementById('close-confirm-input');
      input.value = '';
      document.getElementById('confirm-close-room-btn').disabled = true;
      setTimeout(() => input.focus(), 50);
    }
  }

  function closeModal() {
    document.getElementById('modal-backdrop').classList.add('hidden');
  }

  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', closeModal);
  });

  document.getElementById('modal-backdrop').addEventListener('click', (e) => {
    if (e.target.id === 'modal-backdrop') closeModal();
  });

  document.getElementById('extend-duration-grid').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-minutes]');
    if (!btn) return;
    appState.extendMinutes = parseInt(btn.getAttribute('data-minutes'), 10);
    document.querySelectorAll('#extend-duration-grid .duration-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
  });

  document.getElementById('confirm-extend-btn').addEventListener('click', () => {
    const room = getActiveRoom();
    const addedSec = appState.extendMinutes * 60;
    room.remainingSec += addedSec;
    room.totalDurationSec += addedSec;
    room.stream.push({
      id: `sys-${Date.now()}`,
      type: 'system',
      time: currentTimeHHMM(),
      text: `Room extended by ${appState.extendMinutes >= 60 ? `${appState.extendMinutes / 60} hour(s)` : `${appState.extendMinutes} min`}.`
    });
    saveState(appState.data);
    closeModal();
    renderRoomView();
    showToast('Room lifetime extended');
  });

  document.getElementById('confirm-retention-btn').addEventListener('click', () => {
    const reason = document.getElementById('retention-reason-input').value.trim();
    const room = getActiveRoom();
    room.stream.push({
      id: `sys-${Date.now()}`,
      type: 'system',
      time: currentTimeHHMM(),
      text: `Permanent retention requested${reason ? `: "${reason}"` : '.'}`
    });
    document.getElementById('retention-reason-input').value = '';
    saveState(appState.data);
    closeModal();
    renderRoomView();
    showToast('Retention request submitted');
  });

  document.getElementById('close-confirm-input').addEventListener('input', (e) => {
    document.getElementById('confirm-close-room-btn').disabled = e.target.value.trim().toUpperCase() !== 'CLOSE';
  });

  document.getElementById('confirm-close-room-btn').addEventListener('click', () => {
    const room = getActiveRoom();
    room.status = 'closed';
    room.stream.push({
      id: `sys-${Date.now()}`,
      type: 'system',
      time: currentTimeHHMM(),
      text: 'Room closed by host. New messages are disabled.'
    });
    saveState(appState.data);
    closeModal();
    renderRoomView();
    showToast('Room closed');
  });

  // ========================================================================
  // LIVE COUNTDOWN TICKER
  // ========================================================================

  setInterval(() => {
    let changed = false;
    appState.data.rooms.forEach((room) => {
      if (room.status === 'active' && room.remainingSec > 0) {
        room.remainingSec -= 1;
        if (room.remainingSec <= 0) {
          room.remainingSec = 0;
          room.status = 'expired';
          room.expiresAtLabel = 'Expired';
        }
        changed = true;
      }
    });

    if (changed) {
      document.querySelectorAll('[data-room-timer]').forEach((el) => {
        const room = appState.data.rooms.find((r) => r.id === el.getAttribute('data-room-timer'));
        if (!room) return;
        el.textContent = room.status === 'expired' ? 'Expired' : room.status === 'closed' ? 'Closed' : formatTimer(room.remainingSec);
      });
      document.querySelectorAll('[data-room-progress]').forEach((el) => {
        const room = appState.data.rooms.find((r) => r.id === el.getAttribute('data-room-progress'));
        if (!room) return;
        const pct = room.totalDurationSec > 0
          ? Math.min(100, Math.max(0, Math.round((room.remainingSec / room.totalDurationSec) * 100)))
          : 0;
        el.style.width = `${pct}%`;
      });
      document.querySelectorAll('[data-room-marker]').forEach((el) => {
        const room = appState.data.rooms.find((r) => r.id === el.getAttribute('data-room-marker'));
        if (!room) return;
        const pct = room.totalDurationSec > 0
          ? Math.min(100, Math.max(0, Math.round((room.remainingSec / room.totalDurationSec) * 100)))
          : 0;
        el.style.left = `${pct}%`;
      });
      document.querySelectorAll('[data-room-pct]').forEach((el) => {
        const room = appState.data.rooms.find((r) => r.id === el.getAttribute('data-room-pct'));
        if (!room) return;
        const pct = room.totalDurationSec > 0
          ? Math.min(100, Math.max(0, Math.round((room.remainingSec / room.totalDurationSec) * 100)))
          : 0;
        el.textContent = `${pct}%`;
      });
      document.querySelectorAll('[data-room-expires]').forEach((el) => {
        const room = appState.data.rooms.find((r) => r.id === el.getAttribute('data-room-expires'));
        if (!room) return;
        el.textContent = room.status === 'closed' ? 'Room closed' : formatRelativeExpiry(room.remainingSec);
      });
    }
  }, 1000);

  // Initialize Theme Toggle (Default: dark, Optional: light "Alabaster")
  function syncThemeToggles() {
    const isLight = document.documentElement.getAttribute('data-theme') === 'light';
    const targetLabel = isLight ? '☾ Obsidian' : '☀ Alabaster';
    const targetIcon = isLight ? '☾' : '☀';
    const targetTitle = isLight ? 'Switch to Obsidian dark theme' : 'Switch to Alabaster light theme';

    document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
      btn.title = targetTitle;
      btn.setAttribute('aria-label', targetTitle);
      if (btn.getAttribute('data-theme-icon-only') === 'true') {
        btn.textContent = targetIcon;
      } else {
        btn.textContent = targetLabel;
      }
    });
  }

  document.addEventListener('click', (e) => {
    const toggleBtn = e.target.closest('[data-theme-toggle]');
    if (!toggleBtn) return;
    const isLight = document.documentElement.getAttribute('data-theme') === 'light';
    if (isLight) {
      document.documentElement.removeAttribute('data-theme');
      try { localStorage.setItem('notext_theme', 'dark'); } catch {}
    } else {
      document.documentElement.setAttribute('data-theme', 'light');
      try { localStorage.setItem('notext_theme', 'light'); } catch {}
    }
    syncThemeToggles();
  });

  syncThemeToggles();

  // Initialize on Landing View
  navigate('landing');
})();
