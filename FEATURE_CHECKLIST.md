# NOTEXT — FEATURE STATUS CHECKLIST

> **Legend:** `[x]` Implemented (client-side prototype) · `[~]` Partially Implemented (local/UI only) · `[ ]` Pending

## Current Architecture
- **Frontend:** Vanilla HTML, CSS, JavaScript (`index.html`, `css/tokens.css`, `css/styles.css`, `js/data.js`, `js/templates-data.js`, `js/app.js`, `js/chats.js`, `js/templates.js`)
- **Persistence:** Browser `localStorage` (`notext_state_v1`) + `BroadcastChannel` (`notext_sync`) for cross-tab sync — no backend or database yet.

---

## 2. USER AUTHENTICATION & ACCOUNT MANAGEMENT
- [~] User registration and account creation (client-side prototype)
- [~] Login using phone number or email (client-side prototype)
- [~] OTP-based phone verification (simulated 6-digit demo OTP in browser)
- [x] User profile creation & editing (display name, username, phone/email, bio)
- [x] Profile picture upload (stored locally via `FileReader`)
- [x] Logout
- [ ] Change password or account credentials
- [ ] Account deletion
- [ ] Manage active sessions and devices

## 3. NORMAL CHATS (WHATSAPP-STYLE)
- [x] Add contacts, search contacts by name/username/contact, block & unblock contacts
- [x] One-to-one messaging with incoming/outgoing bubbles, timestamps, status ticks (`✓` / `✓✓`)
- [~] Real-time message delivery (cross-tab sync via `BroadcastChannel`; cross-device requires backend)
- [x] Reply to specific messages, edit sent messages, delete messages, copy text
- [x] Search within conversations, pin/unpin messages, archive/unarchive, mute/unmute, unread badges
- [ ] Typing indicators, online/last seen live presence, forward messages, emoji picker, reactions
- [~] Media & Attachments (client-side `+` upload, inline preview & download for images, video, audio, PDFs/files up to 2.5 MB via `FileReader`)
- [x] Group Chats (multi-channel workspace creation via templates/scratch, channel switching, admin-only channels, file sharing & pinning permissions, save as template)
- [ ] Group member invite/kick controls after creation, group profile picture upload

## 4. ANONYMOUS ROOMS — NOTEXT'S UNIQUE FEATURE
### Room Creation
- [x] Create an anonymous room (3-step wizard)
- [x] Generate a unique room ID (`generateCode()`)
- [~] Generate a shareable room link (placeholder format; no live routing)
- [x] Set a custom room name & purpose
- [x] Choose anonymous identity / temporary name / custom name
- [ ] Generate random anonymous usernames
- [x] Select room duration & expiration time
- [x] Choose Open (`Open`) or Locked (`Locked`) access
- [x] Set maximum participant limit
- [~] Password-protected rooms (UI input present; enforcement requires backend)

### Joining Rooms
- [x] Join using room ID (with invalid/expired validation)
- [~] Join using a shareable link (UI tab present; matches active room locally)
- [~] Join using a QR code (placeholder UI; no camera scanner)
- [ ] Preview room information before joining
- [x] Enter a temporary display name or use anonymous symbol
- [x] No phone number or real identity displayed in room UI
- [x] Show active participant count

### Anonymous Messaging & Expiration
- [~] Real-time anonymous messaging (works locally in browser; not across devices yet)
- [x] Anonymous profile avatars & participant list
- [x] Pin decisions, tasks, polls, and Markdown outcomes export
- [x] Visible countdown timer + Muted Plum progress bar & logo marker
- [x] Automatic client-side room expiration & message lock
- [x] Expiration warning banner & "Request more time" modal
- [x] Room creator can manually close a room (with `CLOSE` confirmation modal)
- [~] Retention policies (UI selection & prototype notice; real secure deletion requires backend)
- [ ] Leave room, report users/content, attachments, emoji, replies, reactions

## 5. ANONYMOUS IDENTITY & PRIVACY
- [x] Clear prototype privacy notice distinguishing browser storage from production guarantees
- [ ] Full separation of authenticated account vs anonymous room tokens (requires auth + backend)

## 6. MY SPACE — PERSONAL PRODUCTIVITY AREA
- [ ] My Thoughts
- [ ] My Sketch (canvas, pen/eraser, brush sizes, colors, save/export)
- [ ] My Notes (create, edit, delete, search, organize)
- [ ] Things to Remember (reminders, completion, organize)
- [ ] Tasks (global My Space tasks with deadlines — currently only per-room tasks exist)

## 7. NOTIFICATIONS
- [ ] In-app notification centre, message/group/invite alerts, mute preferences

## 8. SEARCH & DISCOVERY
- [ ] Global search across contacts, chats, messages, groups
- [x] Join anonymous rooms using codes & view active/recent/expired rooms in Workspace

## 9. SETTINGS
- [ ] Profile, account, privacy, notification, chat settings, Light/Dark theme toggle, blocked contacts, storage, security, legal, logout/delete

## 10. PRESET CHAT & WORKSPACE TEMPLATE SYSTEM
- [x] Create New Choice Modal (`Individual Chat`, `Group`, `Anonymous Room`)
- [x] All 6 Template Categories & 56 Predefined Templates (`Projects & Collaboration`, `Education & Learning`, `Events & Communities`, `Anonymous Rooms — NoText`, `Personal & Everyday`, `Professional & Business`)
- [x] Template Browser UI (search, category pills, Featured, Popular, Recently Used, Custom Templates, Start from scratch)
- [x] Template Preview Modal & Group Configuration Screen (name, description, add/remove channels, admin-only toggle, permissions, access type, initial members, notifications)
- [x] Anonymous Room Template Integration (loads duration, max participants, access, anonymous rules into 3-step Room Wizard)
- [x] Custom Templates (create from scratch, save existing group as template, edit, delete, reuse — persisted in `localStorage`)
- [~] Server-side room expiration & cross-device group sync (currently client-side `localStorage` + `BroadcastChannel`; server-side scheduling pending backend)

## 11. TECHNICAL REQUIREMENTS
- [ ] Real-time messaging infrastructure (WebSockets)
- [ ] Secure authentication & database-backed conversations
- [ ] Server-side room expiration scheduling, file uploads, rate limiting, validation
