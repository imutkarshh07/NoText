/* ==========================================================================
   NOTEXT — Preset Templates, Custom Templates & Multi-Channel Groups
   ========================================================================== */

(() => {
  const { saveState } = window.NoTextData;
  const { CATEGORIES, PRESET_TEMPLATES } = window.NoTextTemplates;
  const {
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
  } = window.NoTextApp;

  let templateSearch = '';
  let activeCategory = 'all';
  let previewedTemplate = null;
  let customizeDraft = null;
  let editingCustomTemplateId = null;

  // Group Workspace State (inside #subview-chats)
  let chatKind = 'direct'; // 'direct' | 'groups'
  let activeGroupId = appState.data.groups[0]?.id || null;
  let activeChannelIdx = 0;
  let groupPendingAttachments = [];

  function getAllTemplates() {
    return [...(appState.data.customTemplates || []), ...PRESET_TEMPLATES];
  }

  function recordRecentTemplate(tplId) {
    const rec = appState.data.recentTemplateIds || [];
    appState.data.recentTemplateIds = [tplId, ...rec.filter((id) => id !== tplId)].slice(0, 6);
    saveState(appState.data);
  }

  // ========================================================================
  // 1. CREATE NEW CHOICE MODAL
  // ========================================================================

  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-open-create-choice]')) {
      e.preventDefault();
      openModal('modal-create-choice');
    }
  });

  document.getElementById('choice-individual-chat').addEventListener('click', () => {
    closeModal();
    navigate('contacts');
    showToast('Select a contact or add one to start a 1-to-1 chat');
  });

  document.getElementById('choice-group').addEventListener('click', () => {
    closeModal();
    activeCategory = 'projects';
    navigate('templates');
  });

  document.getElementById('choice-anonymous-room').addEventListener('click', () => {
    closeModal();
    activeCategory = 'anonymous';
    navigate('templates');
  });

  // ========================================================================
  // 2. TEMPLATE BROWSER UI
  // ========================================================================

  function renderTemplatesBrowser() {
    const pillsEl = document.getElementById('templates-category-pills');
    pillsEl.innerHTML = CATEGORIES.map(
      (cat) => `
      <button type="button" class="category-pill ${activeCategory === cat.id ? 'active' : ''}" data-tpl-cat="${cat.id}">
        ${escapeHtml(cat.label)}
      </button>
    `
    ).join('');

    pillsEl.querySelectorAll('[data-tpl-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeCategory = btn.getAttribute('data-tpl-cat');
        renderTemplatesBrowser();
      });
    });

    const q = templateSearch.trim().toLowerCase();
    const all = getAllTemplates();
    const filtered = all.filter((tpl) => {
      if (activeCategory === 'custom' && !tpl.isCustom) return false;
      if (activeCategory !== 'all' && activeCategory !== 'custom' && tpl.category !== activeCategory) return false;
      if (!q) return true;
      return (
        tpl.name.toLowerCase().includes(q) ||
        tpl.description.toLowerCase().includes(q) ||
        tpl.category.toLowerCase().includes(q)
      );
    });

    const sectionsEl = document.getElementById('templates-sections');
    let html = '';

    if (!q && activeCategory === 'all') {
      const recent = (appState.data.recentTemplateIds || [])
        .map((id) => all.find((t) => t.id === id))
        .filter(Boolean);
      if (recent.length > 0) {
        html += renderTemplateSection('RECENTLY USED', recent);
      }

      const featured = all.filter((t) => t.featured);
      if (featured.length > 0) {
        html += renderTemplateSection('FEATURED TEMPLATES', featured);
      }

      const popular = all.filter((t) => t.popular && !t.featured);
      if (popular.length > 0) {
        html += renderTemplateSection('POPULAR TEMPLATES', popular.slice(0, 6));
      }
    }

    const heading =
      activeCategory === 'all'
        ? `ALL TEMPLATES (${filtered.length})`
        : `${CATEGORIES.find((c) => c.id === activeCategory)?.label.toUpperCase() || 'TEMPLATES'} (${filtered.length})`;

    html += filtered.length
      ? renderTemplateSection(heading, filtered)
      : `<div class="templates-section-block"><span class="mono-label">${heading}</span><p class="workspace-sub" style="margin-top:12px;">No templates match your filter.</p></div>`;

    sectionsEl.innerHTML = html;

    sectionsEl.querySelectorAll('[data-preview-tpl]').forEach((btn) => {
      btn.addEventListener('click', () => openTemplatePreview(btn.getAttribute('data-preview-tpl')));
    });

    sectionsEl.querySelectorAll('[data-use-tpl]').forEach((btn) => {
      btn.addEventListener('click', () => useTemplate(btn.getAttribute('data-use-tpl')));
    });

    sectionsEl.querySelectorAll('[data-edit-custom-tpl]').forEach((btn) => {
      btn.addEventListener('click', () => openCustomTemplateModal(btn.getAttribute('data-edit-custom-tpl')));
    });

    sectionsEl.querySelectorAll('[data-del-custom-tpl]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-del-custom-tpl');
        appState.data.customTemplates = (appState.data.customTemplates || []).filter((t) => t.id !== id);
        saveState(appState.data);
        renderTemplatesBrowser();
        showToast('Custom template deleted');
      });
    });
  }

  function renderTemplateSection(title, list) {
    return `
      <div class="templates-section-block">
        <span class="mono-label">${escapeHtml(title)}</span>
        <div class="templates-grid">
          ${list
            .map((tpl) => {
              const badge = tpl.kind === 'anonymous' ? 'ANONYMOUS ROOM' : `${tpl.channels?.length || 1} CHANNELS`;
              return `
                <div class="template-browser-card">
                  <div class="template-card-head">
                    <div style="display:flex;align-items:center;gap:10px;">
                      <span class="template-icon-badge">${escapeHtml(tpl.icon || '◈')}</span>
                      <div>
                        <div style="font-weight:600;font-size:14px;">${escapeHtml(tpl.name)}</div>
                        <span class="mono-label" style="font-size:9px;color:var(--accent-plum-light);">${badge}${tpl.isCustom ? ' · CUSTOM' : ''}</span>
                      </div>
                    </div>
                  </div>
                  <p style="font-size:12.5px;color:var(--text-secondary);line-height:1.45;flex:1;">${escapeHtml(tpl.description)}</p>
                  <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:4px;">
                    <button type="button" class="btn btn-outline btn-sm" data-preview-tpl="${tpl.id}">Preview</button>
                    <button type="button" class="btn btn-primary btn-sm" style="flex:1;" data-use-tpl="${tpl.id}">Use template →</button>
                    ${
                      tpl.isCustom
                        ? `<button type="button" class="btn btn-ghost btn-sm" data-edit-custom-tpl="${tpl.id}">Edit</button>
                           <button type="button" class="btn btn-ghost btn-sm" data-del-custom-tpl="${tpl.id}">✕</button>`
                        : ''
                    }
                  </div>
                </div>
              `;
            })
            .join('')}
        </div>
      </div>
    `;
  }

  document.getElementById('templates-search-input').addEventListener('input', (e) => {
    templateSearch = e.target.value;
    renderTemplatesBrowser();
  });

  document.getElementById('templates-scratch-btn').addEventListener('click', () => {
    if (activeCategory === 'anonymous') {
      navigate('create');
    } else {
      openCustomizeGroupModal({
        id: 'scratch-group',
        kind: 'group',
        category: 'projects',
        name: 'Custom Group',
        description: '',
        suggestedGroupName: '',
        suggestedDescription: '',
        access: 'Private',
        channels: [{ name: 'general', description: 'General discussion', adminOnly: false }],
        permissions: { creatorAdmin: true, membersCanSend: true, adminsManageChannels: true, fileSharing: true, pinning: true },
        notifications: 'All messages'
      });
    }
  });

  // ========================================================================
  // 3. TEMPLATE PREVIEW & CUSTOMIZE
  // ========================================================================

  function openTemplatePreview(tplId) {
    const tpl = getAllTemplates().find((t) => t.id === tplId);
    if (!tpl) return;
    previewedTemplate = tpl;

    document.getElementById('preview-tpl-category').textContent =
      tpl.kind === 'anonymous' ? 'ANONYMOUS ROOM TEMPLATE' : 'GROUP WORKSPACE TEMPLATE';
    document.getElementById('preview-tpl-name').textContent = tpl.name;
    document.getElementById('preview-tpl-desc').textContent = tpl.description;

    const bodyEl = document.getElementById('preview-tpl-body');
    if (tpl.kind === 'anonymous') {
      bodyEl.innerHTML = `
        <div class="review-grid" style="margin-bottom:0;">
          <div class="review-cell"><span class="mono-label">DURATION</span><div class="review-cell-val">${tpl.lifetimeVal} ${tpl.lifetimeUnit}</div></div>
          <div class="review-cell"><span class="mono-label">ACCESS</span><div class="review-cell-val">${tpl.access}</div></div>
          <div class="review-cell"><span class="mono-label">IDENTITY</span><div class="review-cell-val">Anonymous aliases only</div></div>
          <div class="review-cell"><span class="mono-label">PARTICIPANTS</span><div class="review-cell-val">Up to ${tpl.maxParticipants}</div></div>
        </div>
      `;
    } else {
      bodyEl.innerHTML = `
        <div style="margin-bottom:14px;">
          <span class="mono-label">INCLUDED CHANNELS</span>
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;">
            ${(tpl.channels || [])
              .map((ch) => `<span class="channel-pill">#${escapeHtml(ch.name)}${ch.adminOnly ? ' (admin)' : ''}</span>`)
              .join('')}
          </div>
        </div>
        <div class="review-grid" style="margin-bottom:0;">
          <div class="review-cell"><span class="mono-label">ACCESS</span><div class="review-cell-val">${escapeHtml(tpl.access || 'Private')}</div></div>
          <div class="review-cell"><span class="mono-label">FILE SHARING</span><div class="review-cell-val">${tpl.permissions?.fileSharing !== false ? 'Enabled' : 'Disabled'}</div></div>
        </div>
      `;
    }

    openModal('modal-template-preview');
  }

  function useTemplate(tplId) {
    const tpl = getAllTemplates().find((t) => t.id === tplId);
    if (!tpl) return;
    recordRecentTemplate(tpl.id);

    if (tpl.kind === 'anonymous') {
      closeModal();
      applyTemplateToWizard(tpl);
      showToast(`Loaded "${tpl.name}" into Room Wizard`);
    } else {
      openCustomizeGroupModal(tpl);
    }
  }

  document.getElementById('preview-tpl-customize-btn').addEventListener('click', () => {
    if (previewedTemplate) useTemplate(previewedTemplate.id);
  });

  document.getElementById('preview-tpl-use-btn').addEventListener('click', () => {
    if (!previewedTemplate) return;
    if (previewedTemplate.kind === 'anonymous') {
      useTemplate(previewedTemplate.id);
    } else {
      openCustomizeGroupModal(previewedTemplate);
    }
  });

  // ========================================================================
  // 4. CUSTOMIZE & CREATE GROUP MODAL
  // ========================================================================

  function openCustomizeGroupModal(tpl) {
    customizeDraft = {
      templateId: tpl.id,
      category: tpl.category || 'projects',
      name: tpl.suggestedGroupName || tpl.name || '',
      description: tpl.suggestedDescription || tpl.description || '',
      access: tpl.access || 'Private',
      channels: (tpl.channels || [{ name: 'general', description: '', adminOnly: false }]).map((c) => ({ ...c })),
      permissions: {
        creatorAdmin: true,
        membersCanSend: tpl.permissions?.membersCanSend !== false,
        adminsManageChannels: true,
        fileSharing: tpl.permissions?.fileSharing !== false,
        pinning: tpl.permissions?.pinning !== false
      },
      notifications: tpl.notifications || 'Mentions & Announcements',
      memberIds: []
    };

    document.getElementById('cust-group-name').value = customizeDraft.name;
    document.getElementById('cust-group-desc').value = customizeDraft.description;
    document.getElementById('cust-group-access').value = customizeDraft.access;
    document.getElementById('cust-group-notif').value = customizeDraft.notifications;
    document.getElementById('cust-perm-send').classList.toggle('active', customizeDraft.permissions.membersCanSend);
    document.getElementById('cust-perm-files').classList.toggle('active', customizeDraft.permissions.fileSharing);
    document.getElementById('cust-perm-pin').classList.toggle('active', customizeDraft.permissions.pinning);
    document.getElementById('cust-save-as-template').checked = false;

    renderCustomizeChannels();
    renderCustomizeMembers();
    openModal('modal-customize-group');
  }

  function renderCustomizeChannels() {
    const listEl = document.getElementById('cust-channels-list');
    listEl.innerHTML = customizeDraft.channels
      .map(
        (ch, idx) => `
        <div class="channel-edit-row">
          <input class="input-box" style="padding:8px 10px;" type="text" value="${escapeHtml(ch.name)}" data-ch-name="${idx}" placeholder="channel-name" />
          <label style="display:flex;align-items:center;gap:6px;font-size:11.5px;color:var(--text-secondary);">
            <input type="checkbox" data-ch-admin="${idx}" ${ch.adminOnly ? 'checked' : ''} />
            <span>Admin only</span>
          </label>
          <button type="button" class="btn btn-ghost btn-sm" data-ch-del="${idx}" ${customizeDraft.channels.length <= 1 ? 'disabled' : ''}>✕</button>
        </div>
      `
      )
      .join('');

    listEl.querySelectorAll('[data-ch-name]').forEach((inp) => {
      inp.addEventListener('input', (e) => {
        const idx = parseInt(inp.getAttribute('data-ch-name'), 10);
        customizeDraft.channels[idx].name = e.target.value.toLowerCase().replace(/\s+/g, '-');
      });
    });

    listEl.querySelectorAll('[data-ch-admin]').forEach((cb) => {
      cb.addEventListener('change', (e) => {
        const idx = parseInt(cb.getAttribute('data-ch-admin'), 10);
        customizeDraft.channels[idx].adminOnly = e.target.checked;
      });
    });

    listEl.querySelectorAll('[data-ch-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (customizeDraft.channels.length <= 1) return;
        const idx = parseInt(btn.getAttribute('data-ch-del'), 10);
        customizeDraft.channels.splice(idx, 1);
        renderCustomizeChannels();
      });
    });
  }

  function renderCustomizeMembers() {
    const picker = document.getElementById('cust-members-picker');
    const contacts = appState.data.contacts || [];
    if (contacts.length === 0) {
      picker.innerHTML = '<span class="workspace-sub" style="font-size:12px;">No contacts available yet.</span>';
      return;
    }
    picker.innerHTML = contacts
      .map((c) => {
        const selected = customizeDraft.memberIds.includes(c.id);
        return `<button type="button" class="member-chip ${selected ? 'selected' : ''}" data-pick-member="${c.id}">${escapeHtml(c.displayName)}</button>`;
      })
      .join('');
    picker.querySelectorAll('[data-pick-member]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-pick-member');
        if (customizeDraft.memberIds.includes(id)) {
          customizeDraft.memberIds = customizeDraft.memberIds.filter((m) => m !== id);
        } else {
          customizeDraft.memberIds.push(id);
        }
        renderCustomizeMembers();
      });
    });
  }

  document.getElementById('cust-add-channel-btn').addEventListener('click', () => {
    customizeDraft.channels.push({ name: `channel-${customizeDraft.channels.length + 1}`, description: '', adminOnly: false });
    renderCustomizeChannels();
  });

  ['cust-perm-send', 'cust-perm-files', 'cust-perm-pin'].forEach((id) => {
    document.getElementById(id).addEventListener('click', (e) => e.currentTarget.classList.toggle('active'));
  });

  document.getElementById('customize-group-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('cust-group-name').value.trim();
    if (!name) {
      showToast('Group name is required');
      return;
    }

    const cleanChannels = customizeDraft.channels
      .map((c) => ({
        id: `ch-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: (c.name || 'general').replace(/[^a-z0-9-_]/gi, '').toLowerCase() || 'general',
        description: c.description || '',
        adminOnly: Boolean(c.adminOnly),
        pinnedMessageId: null,
        messages: [
          {
            id: `gm-${Date.now()}`,
            sender: 'system',
            text: `#${(c.name || 'general').toLowerCase()} channel created.`,
            time: currentTimeHHMM()
          }
        ]
      }));

    const permissions = {
      creatorAdmin: true,
      membersCanSend: document.getElementById('cust-perm-send').classList.contains('active'),
      adminsManageChannels: true,
      fileSharing: document.getElementById('cust-perm-files').classList.contains('active'),
      pinning: document.getElementById('cust-perm-pin').classList.contains('active')
    };

    const newGroup = {
      id: `grp-${Date.now()}`,
      name,
      description: document.getElementById('cust-group-desc').value.trim(),
      access: document.getElementById('cust-group-access').value,
      notifications: document.getElementById('cust-group-notif').value,
      creatorId: appState.data.user.id,
      memberIds: [appState.data.user.id, ...customizeDraft.memberIds],
      permissions,
      channels: cleanChannels,
      muted: false,
      archived: false
    };

    appState.data.groups.unshift(newGroup);

    if (document.getElementById('cust-save-as-template').checked) {
      saveGroupAsCustomTemplate(newGroup, customizeDraft.category);
    }

    saveState(appState.data);
    closeModal();
    chatKind = 'groups';
    window.NoTextApp.activeChatKind = 'groups';
    activeGroupId = newGroup.id;
    activeChannelIdx = 0;
    navigate('chats');
    showToast(`Created group "${newGroup.name}" with ${newGroup.channels.length} channels`);
  });

  // ========================================================================
  // 5. CUSTOM TEMPLATES (CREATE / EDIT / SAVE FROM GROUP)
  // ========================================================================

  function saveGroupAsCustomTemplate(group, category = 'projects') {
    const tpl = {
      id: `ctpl-${Date.now()}`,
      isCustom: true,
      kind: 'group',
      category,
      name: `${group.name} Template`,
      description: group.description || 'Saved from group configuration.',
      icon: '✦',
      suggestedGroupName: group.name,
      suggestedDescription: group.description,
      access: group.access,
      channels: group.channels.map((c) => ({ name: c.name, description: c.description || '', adminOnly: c.adminOnly })),
      permissions: { ...group.permissions },
      notifications: group.notifications
    };
    appState.data.customTemplates.unshift(tpl);
    saveState(appState.data);
  }

  function openCustomTemplateModal(tplId = null) {
    editingCustomTemplateId = tplId;
    const existing = tplId ? (appState.data.customTemplates || []).find((t) => t.id === tplId) : null;
    document.getElementById('custom-tpl-modal-title').textContent = existing ? 'Edit custom template' : 'Create reusable template';
    document.getElementById('custom-tpl-name').value = existing ? existing.name : '';
    document.getElementById('custom-tpl-category').value = existing ? existing.category : 'projects';
    document.getElementById('custom-tpl-desc').value = existing ? existing.description : '';
    document.getElementById('custom-tpl-channels').value = existing
      ? existing.channels.map((c) => c.name).join(', ')
      : 'general, announcements, resources';
    openModal('modal-custom-template');
  }

  document.getElementById('templates-new-custom-btn').addEventListener('click', () => openCustomTemplateModal(null));

  document.getElementById('custom-template-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('custom-tpl-name').value.trim();
    const category = document.getElementById('custom-tpl-category').value;
    const description = document.getElementById('custom-tpl-desc').value.trim();
    const channelsRaw = document.getElementById('custom-tpl-channels').value
      .split(',')
      .map((s) => s.trim().toLowerCase().replace(/[^a-z0-9-_]/g, ''))
      .filter(Boolean);

    if (!name || channelsRaw.length === 0) {
      showToast('Enter a template name and at least one channel');
      return;
    }

    const channels = channelsRaw.map((ch) => ({ name: ch, description: '', adminOnly: ch === 'announcements' }));
    if (editingCustomTemplateId) {
      const target = appState.data.customTemplates.find((t) => t.id === editingCustomTemplateId);
      if (target) {
        target.name = name;
        target.category = category;
        target.description = description;
        target.channels = channels;
      }
    } else {
      appState.data.customTemplates.unshift({
        id: `ctpl-${Date.now()}`,
        isCustom: true,
        kind: 'group',
        category,
        name,
        description: description || 'Custom reusable workspace template.',
        icon: '✦',
        suggestedGroupName: name,
        suggestedDescription: description,
        access: 'Private',
        channels,
        permissions: { creatorAdmin: true, membersCanSend: true, adminsManageChannels: true, fileSharing: true, pinning: true }
      });
    }

    saveState(appState.data);
    closeModal();
    renderTemplatesBrowser();
    showToast(editingCustomTemplateId ? 'Custom template updated' : 'Custom template saved');
  });

  // ========================================================================
  // 6. MULTI-CHANNEL GROUP WORKSPACE (IN #subview-chats)
  // ========================================================================

  function syncChatKindTabs() {
    document.querySelectorAll('#chats-kind-tabs .segmented-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-chat-kind') === chatKind);
    });
    const isGroups = chatKind === 'groups';
    document.getElementById('chats-filter-tabs').classList.toggle('hidden', isGroups);
    document.getElementById('group-save-template-btn').classList.toggle('hidden', !isGroups);
    document.getElementById('group-channels-bar').classList.toggle('hidden', !isGroups);
    document.getElementById('dm-block-btn').classList.toggle('hidden', isGroups);
    document.getElementById('dm-archive-btn').classList.toggle('hidden', isGroups);
    document.getElementById('dm-mute-btn').classList.toggle('hidden', isGroups);
  }

  function renderGroupsWorkspace() {
    syncChatKindTabs();
    const listBody = document.getElementById('chats-list-body');
    const groups = appState.data.groups || [];

    if (groups.length === 0) {
      listBody.innerHTML = `
        <div style="padding:24px 18px;">
          <p style="font-size:12.5px;color:var(--text-muted);margin-bottom:12px;">No groups created yet.</p>
          <button type="button" class="btn btn-primary btn-sm btn-block" id="empty-groups-browse-btn">Browse Group Templates →</button>
        </div>
      `;
      document.getElementById('empty-groups-browse-btn').addEventListener('click', () => {
        activeCategory = 'projects';
        navigate('templates');
      });
      document.getElementById('chats-empty-state').classList.remove('hidden');
      document.getElementById('chats-active-thread').classList.add('hidden');
      return;
    }

    listBody.innerHTML = groups
      .map(
        (grp) => `
        <button type="button" class="chat-list-item ${grp.id === activeGroupId ? 'active' : ''}" data-select-group="${grp.id}">
          <span class="avatar avatar-lg">${escapeHtml(grp.name.slice(0, 2).toUpperCase())}</span>
          <div class="chat-list-meta">
            <div class="chat-list-top">
              <span class="chat-list-name">${escapeHtml(grp.name)}</span>
              <span class="chat-list-time">${grp.channels.length} ch</span>
            </div>
            <div class="chat-list-preview">${escapeHtml(grp.description || grp.access)}</div>
          </div>
        </button>
      `
      )
      .join('');

    listBody.querySelectorAll('[data-select-group]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeGroupId = btn.getAttribute('data-select-group');
        activeChannelIdx = 0;
        renderGroupsWorkspace();
      });
    });

    const grp = groups.find((g) => g.id === activeGroupId) || groups[0];
    if (!grp) return;
    activeGroupId = grp.id;

    document.getElementById('chats-empty-state').classList.add('hidden');
    document.getElementById('chats-active-thread').classList.remove('hidden');

    document.getElementById('dm-header-avatar').textContent = grp.name.slice(0, 2).toUpperCase();
    document.getElementById('dm-header-name').textContent = grp.name.toUpperCase();
    document.getElementById('dm-header-status').textContent = `${grp.memberIds.length} members · ${grp.access} · ${grp.notifications}`;

    const chBar = document.getElementById('group-channels-bar');
    chBar.innerHTML = grp.channels
      .map(
        (ch, i) => `
        <button type="button" class="channel-pill ${i === activeChannelIdx ? 'active' : ''}" data-select-channel="${i}">
          #${escapeHtml(ch.name)}${ch.adminOnly ? ' · Admin' : ''}
        </button>
      `
      )
      .join('');
    chBar.querySelectorAll('[data-select-channel]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeChannelIdx = parseInt(btn.getAttribute('data-select-channel'), 10);
        renderGroupsWorkspace();
      });
    });

    const channel = grp.channels[activeChannelIdx] || grp.channels[0];
    const stream = document.getElementById('dm-messages-stream');
    stream.innerHTML = channel.messages
      .map((m) => {
        if (m.sender === 'system') {
          return `<div class="system-event"><span class="system-event-time">${escapeHtml(m.time)}</span><span>◇ &nbsp;${escapeHtml(m.text)}</span></div>`;
        }
        return `
          <div class="dm-row me">
            <div class="dm-bubble">
              <div class="mono-label" style="font-size:9px;margin-bottom:4px;">${escapeHtml(m.authorName || 'You')}</div>
              ${m.text ? `<div>${escapeHtml(m.text)}</div>` : ''}
              ${renderAttachmentsHtml(m.attachments)}
            </div>
            <div class="dm-meta-row">
              <span>${escapeHtml(m.time)}</span>
              ${grp.permissions.pinning ? `<span class="dm-msg-actions"><button type="button" data-grp-pin="${m.id}">Pin</button></span>` : ''}
            </div>
          </div>
        `;
      })
      .join('');
    stream.scrollTop = stream.scrollHeight;

    stream.querySelectorAll('[data-grp-pin]').forEach((btn) => {
      btn.addEventListener('click', () => {
        channel.pinnedMessageId = btn.getAttribute('data-grp-pin');
        saveState(appState.data);
        renderGroupsWorkspace();
      });
    });

    const pinnedBar = document.getElementById('dm-pinned-bar');
    const pinnedMsg = channel.pinnedMessageId ? channel.messages.find((m) => m.id === channel.pinnedMessageId) : null;
    if (pinnedMsg) {
      pinnedBar.classList.remove('hidden');
      document.getElementById('dm-pinned-text').textContent = pinnedMsg.text;
    } else {
      pinnedBar.classList.add('hidden');
    }

    const input = document.getElementById('dm-composer-input');
    const sendBtn = document.getElementById('dm-composer-send');
    const attachBtn = document.getElementById('dm-attach-btn');
    input.disabled = false;
    sendBtn.disabled = false;
    if (attachBtn) attachBtn.disabled = !grp.permissions.fileSharing;
    input.placeholder = `Message #${channel.name}...`;
  }

  document.getElementById('chats-kind-tabs').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-chat-kind]');
    if (!btn) return;
    chatKind = btn.getAttribute('data-chat-kind');
    window.NoTextApp.activeChatKind = chatKind;
    if (chatKind === 'groups') {
      renderGroupsWorkspace();
    } else {
      syncChatKindTabs();
      window.dispatchEvent(new CustomEvent('notext:navigate', { detail: { viewName: 'chats' } }));
    }
  });

  document.getElementById('group-save-template-btn').addEventListener('click', () => {
    const grp = (appState.data.groups || []).find((g) => g.id === activeGroupId);
    if (!grp) return;
    saveGroupAsCustomTemplate(grp, 'projects');
    showToast(`Saved "${grp.name}" as a reusable custom template`);
  });

  // Intercept #dm-composer-form when in Groups mode
  document.getElementById('dm-composer-form').addEventListener(
    'submit',
    async (e) => {
      if (chatKind !== 'groups') return;
      e.preventDefault();
      e.stopImmediatePropagation();

      const grp = (appState.data.groups || []).find((g) => g.id === activeGroupId);
      const channel = grp?.channels[activeChannelIdx];
      if (!grp || !channel) return;

      const input = document.getElementById('dm-composer-input');
      const text = input.value.trim();
      if (!text && groupPendingAttachments.length === 0) return;

      channel.messages.push({
        id: `gm-${Date.now()}`,
        sender: 'me',
        authorName: appState.data.user.displayName,
        text,
        attachments: groupPendingAttachments.slice(),
        time: currentTimeHHMM()
      });

      input.value = '';
      groupPendingAttachments = [];
      renderPendingFilesBar(document.getElementById('dm-pending-files'), groupPendingAttachments, () => {});
      saveState(appState.data);
      renderGroupsWorkspace();
    },
    true
  );

  // Sync file picker for groups mode
  document.getElementById('dm-file-input').addEventListener(
    'change',
    async (e) => {
      if (chatKind !== 'groups') return;
      e.stopImmediatePropagation();
      const added = await readFilesAsAttachments(e.target.files);
      groupPendingAttachments = groupPendingAttachments.concat(added);
      e.target.value = '';
      const bar = document.getElementById('dm-pending-files');
      const refresh = () =>
        renderPendingFilesBar(bar, groupPendingAttachments, (idx) => {
          groupPendingAttachments.splice(idx, 1);
          refresh();
        });
      refresh();
    },
    true
  );

  window.addEventListener('notext:navigate', (e) => {
    const viewName = e.detail?.viewName;
    if (viewName === 'templates') renderTemplatesBrowser();
    if (viewName === 'chats') {
      if (chatKind === 'groups') renderGroupsWorkspace();
      else syncChatKindTabs();
    }
  });
})();
