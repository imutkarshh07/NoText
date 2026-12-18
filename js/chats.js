/* ==========================================================================
   NOTEXT — Phase 1: Auth, Profile, Contacts & Normal 1-to-1 Chats
   ========================================================================== */

(() => {
  const { loadState, saveState, syncChannel } = window.NoTextData;
  const { appState, navigate, showToast, escapeHtml, currentTimeHHMM, readFilesAsAttachments, renderPendingFilesBar, renderAttachmentsHtml } = window.NoTextApp;

  let activeChatId = appState.data.directChats[0]?.id || null;
  let chatFilter = 'all';
  let chatSearchQuery = '';
  let dmSearchQuery = '';
  let replyingToMsgId = null;
  let editingMsgId = null;
  let dmPendingAttachments = [];
  let authMode = 'login';
  let pendingOtp = null;

  function getUserInitials(name) {
    return (name || 'YK')
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join('') || 'YK';
  }

  function syncUserIdentityUI() {
    const user = appState.data.user;
    const initials = getUserInitials(user.displayName);
    const railBtn = document.getElementById('rail-profile-btn');
    if (railBtn) {
      if (user.avatarDataUrl) {
        railBtn.innerHTML = `<img src="${user.avatarDataUrl}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:9999px;" />`;
      } else {
        railBtn.textContent = initials;
      }
      railBtn.title = `${user.displayName} (@${user.username})`;
    }

    const greeting = document.querySelector('#subview-workspace .workspace-greeting .serif-italic');
    if (greeting && user.displayName) {
      greeting.textContent = `${user.displayName.split(' ')[0]}.`;
    }
  }

  // ========================================================================
  // AUTHENTICATION (PROTOTYPE OTP)
  // ========================================================================

  document.getElementById('auth-mode-tabs').addEventListener('click', (e) => {
    const tab = e.target.closest('[data-auth-mode]');
    if (!tab) return;
    authMode = tab.getAttribute('data-auth-mode');
    document.querySelectorAll('#auth-mode-tabs .join-tab').forEach((t) => t.classList.remove('active'));
    tab.classList.add('active');
    document.getElementById('auth-register-fields').classList.toggle('hidden', authMode !== 'register');
    document.getElementById('auth-heading').textContent = authMode === 'register' ? 'Create your account' : 'Welcome back';
    pendingOtp = null;
    document.getElementById('auth-otp-wrap').classList.add('hidden');
    document.getElementById('auth-submit-btn').textContent = 'Send OTP →';
  });

  document.getElementById('auth-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const contact = document.getElementById('auth-contact-input').value.trim();
    if (!contact) return;

    if (!pendingOtp) {
      pendingOtp = String(Math.floor(100000 + Math.random() * 900000));
      document.getElementById('auth-otp-wrap').classList.remove('hidden');
      document.getElementById('auth-otp-hint').textContent = `DEMO OTP: ${pendingOtp}`;
      document.getElementById('auth-otp-input').value = '';
      document.getElementById('auth-otp-input').focus();
      document.getElementById('auth-submit-btn').textContent = 'Verify & Continue →';
      showToast(`Prototype OTP generated: ${pendingOtp}`);
      return;
    }

    const entered = document.getElementById('auth-otp-input').value.trim();
    if (entered !== pendingOtp) {
      showToast('Invalid OTP code');
      return;
    }

    const user = appState.data.user;
    if (authMode === 'register') {
      const name = document.getElementById('auth-name-input').value.trim() || 'New User';
      const uname = document.getElementById('auth-username-input').value.trim() || name.toLowerCase().replace(/\s+/g, '');
      user.displayName = name;
      user.username = uname;
      user.bio = 'Using NoText for private conversations.';
      user.avatarDataUrl = null;
    }
    user.phoneOrEmail = contact;
    user.loggedIn = true;
    pendingOtp = null;
    saveState(appState.data);
    syncUserIdentityUI();
    showToast(`Signed in as ${user.displayName}`);
    navigate('chats');
  });

  document.getElementById('logout-btn').addEventListener('click', () => {
    appState.data.user.loggedIn = false;
    saveState(appState.data);
    pendingOtp = null;
    document.getElementById('auth-otp-wrap').classList.add('hidden');
    document.getElementById('auth-submit-btn').textContent = 'Send OTP →';
    showToast('Logged out');
    navigate('auth');
  });

  // ========================================================================
  // USER PROFILE
  // ========================================================================

  function renderProfile() {
    const u = appState.data.user;
    document.getElementById('profile-display-name').value = u.displayName || '';
    document.getElementById('profile-username').value = u.username || '';
    document.getElementById('profile-contact').value = u.phoneOrEmail || '';
    document.getElementById('profile-bio').value = u.bio || '';

    const preview = document.getElementById('profile-avatar-preview');
    if (u.avatarDataUrl) {
      preview.innerHTML = `<img src="${u.avatarDataUrl}" alt="" style="width:100%;height:100%;object-fit:cover;" />`;
    } else {
      preview.textContent = getUserInitials(u.displayName);
    }
  }

  document.getElementById('profile-avatar-input').addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      appState.data.user.avatarDataUrl = reader.result;
      saveState(appState.data);
      renderProfile();
      syncUserIdentityUI();
      showToast('Profile picture updated');
    };
    reader.readAsDataURL(file);
  });

  document.getElementById('profile-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const u = appState.data.user;
    u.displayName = document.getElementById('profile-display-name').value.trim() || u.displayName;
    u.username = document.getElementById('profile-username').value.trim() || u.username;
    u.phoneOrEmail = document.getElementById('profile-contact').value.trim() || u.phoneOrEmail;
    u.bio = document.getElementById('profile-bio').value.trim();
    saveState(appState.data);
    renderProfile();
    syncUserIdentityUI();
    showToast('Profile saved');
  });

  // ========================================================================
  // CONTACTS
  // ========================================================================

  function renderContacts() {
    const query = document.getElementById('contacts-search-input').value.trim().toLowerCase();
    const contacts = appState.data.contacts.filter((c) => {
      if (!query) return true;
      return (
        c.displayName.toLowerCase().includes(query) ||
        c.username.toLowerCase().includes(query) ||
        c.phoneOrEmail.toLowerCase().includes(query)
      );
    });

    const grid = document.getElementById('contacts-grid');
    if (contacts.length === 0) {
      grid.innerHTML = '<p class="workspace-sub">No contacts found.</p>';
      return;
    }

    grid.innerHTML = contacts
      .map(
        (c) => `
        <div class="contact-card">
          <div style="display:flex;align-items:center;justify-content:space-between;">
            <div style="display:flex;align-items:center;gap:12px;">
              <span class="avatar avatar-lg">${escapeHtml(c.initials)}</span>
              <div>
                <div style="font-weight:600;font-size:14px;">${escapeHtml(c.displayName)}</div>
                <div class="mono-label" style="font-size:10px;">@${escapeHtml(c.username)}</div>
              </div>
            </div>
            <span class="mono-label" style="font-size:9px;color:${c.blocked ? 'var(--accent-danger)' : 'var(--accent-plum-light)'};">
              ${c.blocked ? 'BLOCKED' : escapeHtml(c.status)}
            </span>
          </div>
          <div style="font-size:12.5px;color:var(--text-secondary);">${escapeHtml(c.bio || c.phoneOrEmail)}</div>
          <div style="display:flex;gap:8px;margin-top:auto;">
            <button type="button" class="btn btn-primary btn-sm" style="flex:1;" data-start-chat="${c.id}">Message</button>
            <button type="button" class="btn btn-outline btn-sm" data-toggle-block="${c.id}">
              ${c.blocked ? 'Unblock' : 'Block'}
            </button>
          </div>
        </div>
      `
      )
      .join('');

    grid.querySelectorAll('[data-start-chat]').forEach((btn) => {
      btn.addEventListener('click', () => startOrOpenChat(btn.getAttribute('data-start-chat')));
    });

    grid.querySelectorAll('[data-toggle-block]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const contact = appState.data.contacts.find((c) => c.id === btn.getAttribute('data-toggle-block'));
        if (!contact) return;
        contact.blocked = !contact.blocked;
        saveState(appState.data);
        renderContacts();
        showToast(contact.blocked ? `Blocked ${contact.displayName}` : `Unblocked ${contact.displayName}`);
      });
    });
  }

  function startOrOpenChat(contactId) {
    let chat = appState.data.directChats.find((ch) => ch.contactId === contactId);
    if (!chat) {
      chat = {
        id: `chat-${Date.now()}`,
        contactId,
        archived: false,
        muted: false,
        unreadCount: 0,
        pinnedMessageId: null,
        messages: []
      };
      appState.data.directChats.unshift(chat);
      saveState(appState.data);
    }
    activeChatId = chat.id;
    chatFilter = chat.archived ? 'archived' : 'all';
    navigate('chats');
  }

  document.getElementById('contacts-search-input').addEventListener('input', renderContacts);
  document.getElementById('toggle-add-contact-btn').addEventListener('click', () => {
    document.getElementById('add-contact-form').classList.toggle('hidden');
  });
  document.getElementById('cancel-add-contact-btn').addEventListener('click', () => {
    document.getElementById('add-contact-form').classList.add('hidden');
  });
  document.getElementById('add-contact-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const displayName = document.getElementById('new-contact-name').value.trim();
    const username = document.getElementById('new-contact-username').value.trim().replace(/^@/, '');
    const phoneOrEmail = document.getElementById('new-contact-phone').value.trim();
    const bio = document.getElementById('new-contact-bio').value.trim();
    if (!displayName || !username) return;

    appState.data.contacts.unshift({
      id: `c-${Date.now()}`,
      displayName,
      username,
      phoneOrEmail,
      bio,
      initials: getUserInitials(displayName),
      status: 'Online',
      blocked: false
    });
    saveState(appState.data);
    e.target.reset();
    document.getElementById('add-contact-form').classList.add('hidden');
    renderContacts();
    showToast(`Added ${displayName}`);
  });

  // ========================================================================
  // NORMAL 1-TO-1 CHATS (WHATSAPP-STYLE)
  // ========================================================================

  function getContact(contactId) {
    return appState.data.contacts.find((c) => c.id === contactId);
  }

  function renderChats() {
    const listBody = document.getElementById('chats-list-body');
    const q = chatSearchQuery.trim().toLowerCase();

    document.querySelectorAll('#chats-filter-tabs .filter-tab').forEach((t) => {
      t.classList.toggle('active', t.getAttribute('data-chat-filter') === chatFilter);
    });

    const filtered = appState.data.directChats.filter((ch) => {
      const contact = getContact(ch.contactId);
      if (!contact) return false;
      if (chatFilter === 'archived' && !ch.archived) return false;
      if (chatFilter !== 'archived' && ch.archived) return false;
      if (chatFilter === 'unread' && ch.unreadCount === 0) return false;
      if (q) {
        const matchName = contact.displayName.toLowerCase().includes(q);
        const matchMsg = ch.messages.some((m) => m.text.toLowerCase().includes(q));
        return matchName || matchMsg;
      }
      return true;
    });

    if (filtered.length === 0) {
      listBody.innerHTML = '<p style="padding:24px 18px;font-size:12.5px;color:var(--text-muted);">No conversations in this view.</p>';
    } else {
      listBody.innerHTML = filtered
        .map((ch) => {
          const contact = getContact(ch.contactId);
          const last = ch.messages[ch.messages.length - 1];
          return `
            <button type="button" class="chat-list-item ${ch.id === activeChatId ? 'active' : ''}" data-select-chat="${ch.id}">
              <span class="avatar avatar-lg">${escapeHtml(contact.initials)}</span>
              <div class="chat-list-meta">
                <div class="chat-list-top">
                  <span class="chat-list-name">${escapeHtml(contact.displayName)} ${ch.muted ? '<span class="mono-label" style="font-size:9px;">MUTED</span>' : ''}</span>
                  <span class="chat-list-time">${last ? escapeHtml(last.time) : ''}</span>
                </div>
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                  <span class="chat-list-preview">${last ? escapeHtml(last.text) : 'No messages yet'}</span>
                  ${ch.unreadCount > 0 ? `<span class="unread-badge">${ch.unreadCount}</span>` : ''}
                </div>
              </div>
            </button>
          `;
        })
        .join('');

      listBody.querySelectorAll('[data-select-chat]').forEach((btn) => {
        btn.addEventListener('click', () => {
          activeChatId = btn.getAttribute('data-select-chat');
          const ch = appState.data.directChats.find((c) => c.id === activeChatId);
          if (ch && ch.unreadCount > 0) {
            ch.unreadCount = 0;
            saveState(appState.data);
          }
          replyingToMsgId = null;
          editingMsgId = null;
          renderChats();
        });
      });
    }

    renderActiveThread();
  }

  function renderActiveThread() {
    const chat = appState.data.directChats.find((c) => c.id === activeChatId);
    const contact = chat ? getContact(chat.contactId) : null;
    const emptyEl = document.getElementById('chats-empty-state');
    const activeEl = document.getElementById('chats-active-thread');

    if (!chat || !contact) {
      emptyEl.classList.remove('hidden');
      activeEl.classList.add('hidden');
      return;
    }

    emptyEl.classList.add('hidden');
    activeEl.classList.remove('hidden');

    document.getElementById('dm-header-avatar').textContent = contact.initials;
    document.getElementById('dm-header-name').textContent = contact.displayName.toUpperCase();
    document.getElementById('dm-header-status').textContent = contact.blocked ? 'Blocked' : contact.status;
    document.getElementById('dm-mute-btn').textContent = chat.muted ? 'Unmute' : 'Mute';
    document.getElementById('dm-archive-btn').textContent = chat.archived ? 'Unarchive' : 'Archive';
    document.getElementById('dm-block-btn').textContent = contact.blocked ? 'Unblock' : 'Block';

    const pinnedBar = document.getElementById('dm-pinned-bar');
    const pinnedMsg = chat.pinnedMessageId ? chat.messages.find((m) => m.id === chat.pinnedMessageId) : null;
    if (pinnedMsg) {
      pinnedBar.classList.remove('hidden');
      document.getElementById('dm-pinned-text').textContent = pinnedMsg.text;
    } else {
      pinnedBar.classList.add('hidden');
    }

    const stream = document.getElementById('dm-messages-stream');
    const q = dmSearchQuery.trim().toLowerCase();
    const visibleMsgs = q ? chat.messages.filter((m) => m.text.toLowerCase().includes(q)) : chat.messages;

    if (visibleMsgs.length === 0) {
      stream.innerHTML = `<p style="margin:auto;color:var(--text-muted);font-size:13px;">${q ? 'No matching messages.' : 'Say hello to start the conversation.'}</p>`;
    } else {
      stream.innerHTML = visibleMsgs
        .map((m) => {
          const replySource = m.replyTo ? chat.messages.find((x) => x.id === m.replyTo) : null;
          const tick = m.sender === 'me' ? (m.status === 'read' ? '✓✓' : '✓') : '';
          return `
            <div class="dm-row ${m.sender}">
              <div class="dm-bubble">
                ${replySource ? `<div class="dm-reply-quote">${escapeHtml(replySource.text)}</div>` : ''}
                ${m.text ? `<div>${escapeHtml(m.text)}</div>` : ''}
                ${renderAttachmentsHtml(m.attachments)}
              </div>
              <div class="dm-meta-row">
                <span>${escapeHtml(m.time)}${m.edited ? ' · edited' : ''} ${tick}</span>
                <span class="dm-msg-actions">
                  <button type="button" data-dm-reply="${m.id}">Reply</button>
                  <button type="button" data-dm-pin="${m.id}">${chat.pinnedMessageId === m.id ? 'Unpin' : 'Pin'}</button>
                  <button type="button" data-dm-copy="${m.id}">Copy</button>
                  ${m.sender === 'me' ? `<button type="button" data-dm-edit="${m.id}">Edit</button>` : ''}
                  <button type="button" data-dm-del="${m.id}">Delete</button>
                </span>
              </div>
            </div>
          `;
        })
        .join('');
      stream.scrollTop = stream.scrollHeight;
    }

    // Message action bindings
    stream.querySelectorAll('[data-dm-reply]').forEach((b) =>
      b.addEventListener('click', () => {
        replyingToMsgId = b.getAttribute('data-dm-reply');
        editingMsgId = null;
        const msg = chat.messages.find((m) => m.id === replyingToMsgId);
        document.getElementById('dm-reply-bar').classList.remove('hidden');
        document.getElementById('dm-reply-preview').textContent = msg?.text || '';
        document.getElementById('dm-composer-input').focus();
      })
    );
    stream.querySelectorAll('[data-dm-pin]').forEach((b) =>
      b.addEventListener('click', () => {
        const id = b.getAttribute('data-dm-pin');
        chat.pinnedMessageId = chat.pinnedMessageId === id ? null : id;
        saveState(appState.data);
        renderActiveThread();
      })
    );
    stream.querySelectorAll('[data-dm-copy]').forEach((b) =>
      b.addEventListener('click', () => {
        const msg = chat.messages.find((m) => m.id === b.getAttribute('data-dm-copy'));
        if (msg && navigator.clipboard) navigator.clipboard.writeText(msg.text).catch(() => {});
        showToast('Copied message');
      })
    );
    stream.querySelectorAll('[data-dm-edit]').forEach((b) =>
      b.addEventListener('click', () => {
        editingMsgId = b.getAttribute('data-dm-edit');
        replyingToMsgId = null;
        const msg = chat.messages.find((m) => m.id === editingMsgId);
        const input = document.getElementById('dm-composer-input');
        input.value = msg?.text || '';
        input.focus();
      })
    );
    stream.querySelectorAll('[data-dm-del]').forEach((b) =>
      b.addEventListener('click', () => {
        const id = b.getAttribute('data-dm-del');
        chat.messages = chat.messages.filter((m) => m.id !== id);
        if (chat.pinnedMessageId === id) chat.pinnedMessageId = null;
        saveState(appState.data);
        renderChats();
      })
    );

    const input = document.getElementById('dm-composer-input');
    const sendBtn = document.getElementById('dm-composer-send');
    const attachBtn = document.getElementById('dm-attach-btn');
    input.disabled = contact.blocked;
    sendBtn.disabled = contact.blocked;
    if (attachBtn) attachBtn.disabled = contact.blocked;
    input.placeholder = contact.blocked ? 'Unblock contact to send messages.' : `Message ${contact.displayName}...`;
  }

  document.getElementById('chats-search-input').addEventListener('input', (e) => {
    chatSearchQuery = e.target.value;
    renderChats();
  });

  document.getElementById('chats-filter-tabs').addEventListener('click', (e) => {
    const tab = e.target.closest('[data-chat-filter]');
    if (!tab) return;
    chatFilter = tab.getAttribute('data-chat-filter');
    renderChats();
  });

  document.getElementById('dm-search-toggle').addEventListener('click', () => {
    const inp = document.getElementById('dm-search-input');
    inp.classList.toggle('hidden');
    if (!inp.classList.contains('hidden')) inp.focus();
    else {
      inp.value = '';
      dmSearchQuery = '';
      renderActiveThread();
    }
  });

  document.getElementById('dm-search-input').addEventListener('input', (e) => {
    dmSearchQuery = e.target.value;
    renderActiveThread();
  });

  document.getElementById('dm-unpin-btn').addEventListener('click', () => {
    const chat = appState.data.directChats.find((c) => c.id === activeChatId);
    if (!chat) return;
    chat.pinnedMessageId = null;
    saveState(appState.data);
    renderActiveThread();
  });

  document.getElementById('dm-mute-btn').addEventListener('click', () => {
    const chat = appState.data.directChats.find((c) => c.id === activeChatId);
    if (!chat) return;
    chat.muted = !chat.muted;
    saveState(appState.data);
    renderChats();
  });

  document.getElementById('dm-archive-btn').addEventListener('click', () => {
    const chat = appState.data.directChats.find((c) => c.id === activeChatId);
    if (!chat) return;
    chat.archived = !chat.archived;
    saveState(appState.data);
    renderChats();
    showToast(chat.archived ? 'Conversation archived' : 'Conversation unarchived');
  });

  document.getElementById('dm-block-btn').addEventListener('click', () => {
    const chat = appState.data.directChats.find((c) => c.id === activeChatId);
    const contact = chat ? getContact(chat.contactId) : null;
    if (!contact) return;
    contact.blocked = !contact.blocked;
    saveState(appState.data);
    renderActiveThread();
    showToast(contact.blocked ? `Blocked ${contact.displayName}` : `Unblocked ${contact.displayName}`);
  });

  document.getElementById('dm-cancel-reply').addEventListener('click', () => {
    replyingToMsgId = null;
    document.getElementById('dm-reply-bar').classList.add('hidden');
  });

  const dmFileInput = document.getElementById('dm-file-input');
  const dmPendingBar = document.getElementById('dm-pending-files');

  function refreshDmPendingBar() {
    renderPendingFilesBar(dmPendingBar, dmPendingAttachments, (idx) => {
      dmPendingAttachments.splice(idx, 1);
      refreshDmPendingBar();
    });
  }

  document.getElementById('dm-attach-btn').addEventListener('click', () => {
    dmFileInput.click();
  });

  dmFileInput.addEventListener('change', async (e) => {
    const added = await readFilesAsAttachments(e.target.files);
    dmPendingAttachments = dmPendingAttachments.concat(added);
    dmFileInput.value = '';
    refreshDmPendingBar();
  });

  document.getElementById('dm-composer-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const chat = appState.data.directChats.find((c) => c.id === activeChatId);
    const contact = chat ? getContact(chat.contactId) : null;
    if (!chat || !contact || contact.blocked) return;

    const input = document.getElementById('dm-composer-input');
    const text = input.value.trim();
    if (!text && dmPendingAttachments.length === 0) return;

    if (editingMsgId) {
      const msg = chat.messages.find((m) => m.id === editingMsgId);
      if (msg) {
        msg.text = text;
        msg.edited = true;
      }
      editingMsgId = null;
    } else {
      chat.messages.push({
        id: `dm-${Date.now()}`,
        sender: 'me',
        text,
        attachments: dmPendingAttachments.slice(),
        time: currentTimeHHMM(),
        status: 'delivered',
        replyTo: replyingToMsgId,
        edited: false
      });
      replyingToMsgId = null;
      dmPendingAttachments = [];
      refreshDmPendingBar();
      document.getElementById('dm-reply-bar').classList.add('hidden');
    }

    input.value = '';
    saveState(appState.data);
    renderChats();
  });

  // Cross-tab real-time sync
  if (syncChannel) {
    syncChannel.onmessage = () => {
      appState.data = loadState();
      syncUserIdentityUI();
      if (appState.currentView === 'chats' && window.NoTextApp.activeChatKind !== 'groups') renderChats();
      if (appState.currentView === 'contacts') renderContacts();
      if (appState.currentView === 'profile') renderProfile();
    };
  }

  window.addEventListener('notext:navigate', (e) => {
    const viewName = e.detail?.viewName;
    syncUserIdentityUI();
    if (viewName === 'chats' && window.NoTextApp.activeChatKind !== 'groups') renderChats();
    if (viewName === 'contacts') renderContacts();
    if (viewName === 'profile') renderProfile();
  });

  syncUserIdentityUI();
})();
