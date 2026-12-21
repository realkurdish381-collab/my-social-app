/* ===================================
   My Social App — Main JS v0.7
   Chat Fixes + Voice + Files + Reels + Chat Info
   =================================== */

(function () {
  "use strict";

  var ROUTES = {
    home:     { title: "Home",     viewId: "view-home",     navView: "home" },
    explore:  { title: "Explore",  viewId: "view-explore",  navView: "explore" },
    reels:    { title: "Reels",    viewId: "view-reels",    navView: "reels" },
    create:   { title: "Create",   viewId: "view-create",   navView: "create" },
    messages: { title: "Chats",    viewId: "view-messages", navView: "messages" },
    profile:  { title: "Profile",  viewId: "view-profile",  navView: "profile" },
    settings: { title: "Settings", viewId: "view-settings", navView: "profile" }
  };
  var DEFAULT_VIEW = "home";
  var STORAGE_KEY = "my-social-app:state:v7";
  var TOAST_DURATION = 2400;
  var UNDO_DURATION = 5000;
  var MAX_IMAGE_DIM = 800;
  var MAX_IMAGE_KB = 250;
  var MAX_VIDEO_KB = 500;
  var MAX_FILE_KB = 200;
  var MAX_VOICE_KB = 150;

  var ACCENTS = {
    blue:   { accent: "#1d9bf0", hover: "#1a8cd8" },
    purple: { accent: "#9b5de5", hover: "#8447d1" },
    green:  { accent: "#22c55e", hover: "#16a34a" },
    pink:   { accent: "#ec4899", hover: "#db2777" },
    orange: { accent: "#f97316", hover: "#ea580c" },
    red:    { accent: "#f4212e", hover: "#d91c28" }
  };

  var REACTION_EMOJI = { like: "❤️", love: "💖", haha: "😂", wow: "😮", sad: "😢", angry: "😡" };
  var TRENDING_TAGS = [
    { tag: "kurdistan", count: "12.4K posts" },
    { tag: "tech", count: "8.2K posts" },
    { tag: "design", count: "6.1K posts" },
    { tag: "music", count: "4.8K posts" },
    { tag: "art", count: "3.2K posts" }
  ];
  var ALL_HASHTAGS = ["kurdistan", "tech", "design", "music", "art", "travel", "food", "photography", "coding", "news", "sports", "gaming", "books", "movies", "nature"];
  var CHAT_WALLPAPERS = ["#0f1419", "#1a1f2e", "#2a1f3d", "#1f2e2a", "#2e1f28", "gradient1"];

  var state = null;
  var exploreTag = null;
  var currentProfileTab = "posts";
  var activePostId = null;
  var activeChatId = null;
  var activeMessageId = null;
  var pendingConfirm = null;
  var pendingPrompt = null;
  var pinBuffer = "";
  var pinFailCount = 0;
  var pinLockedUntil = 0;
  var storyTimer = null;
  var storyIndex = 0;
  var longPressTimer = null;
  var longPressTriggered = false;
  var replyToComment = null;
  var chatReplyTo = null;
  var chatSearchQuery = "";
  var voiceMediaRecorder = null;
  var voiceChunks = [];
  var voiceStartTime = 0;
  var voiceTimer = null;
  var voiceStream = null;
  var activeAudio = null;
  var editingMessageId = null;
  var forwardMessageId = null;

  function $(id) { return document.getElementById(id); }
  function findUp(node, matcher) { var cur = node; while (cur && cur !== document && cur.nodeType === 1) { if (matcher(cur)) return cur; cur = cur.parentNode; } return null; }
  function byAttr(node, attr) { return findUp(node, function (el) { return el.hasAttribute && el.hasAttribute(attr); }); }
  function byClass(node, cls) { return findUp(node, function (el) { return el.classList && el.classList.contains(cls); }); }
  function escapeHtml(str) { return String(str == null ? "" : str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;"); }

  function dateKey(d) { d = d || new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function daysAgoKey(n) { var d = new Date(); d.setDate(d.getDate() - n); return dateKey(d); }
  function shortDate(key) { var p = key.split("-"); return p[1] + "/" + p[2]; }
  function formatTimeNow() {
    var d = new Date(), h = d.getHours(), m = String(d.getMinutes()).padStart(2, "0");
    if (state && state.settings && state.settings.timeFormat === "12") {
      var ap = h >= 12 ? "PM" : "AM", h12 = h % 12; if (h12 === 0) h12 = 12;
      return h12 + ":" + m + " " + ap;
    }
    return String(h).padStart(2, "0") + ":" + m;
  }
  function formatBytes(bytes) {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / 1024 / 1024).toFixed(2) + " MB";
  }

  function simpleHash(str) {
    var h = 5381, salt = "mySocialApp_v7_salt_2026", s = salt + "|" + str + "|" + salt;
    for (var i = 0; i < s.length; i++) { h = ((h << 5) + h) + s.charCodeAt(i); h = h & 0xffffffff; }
    return "h" + (h >>> 0).toString(16);
  }

  function genId(prefix) { return (prefix || "m") + Date.now() + Math.floor(Math.random() * 1000); }

  function defaultState() {
    var activity = {};
    var seedVals = [0,2,1,3,5,1,0,4,2,6,1,0,3,2,4,7,1,0,2,5,3,1,0,4,6,2,3,1,4,2];
    for (var i = 29; i >= 0; i--) { var k = daysAgoKey(i), val = seedVals[29 - i] || 0; if (val > 0) activity[k] = val; }
    activity[dateKey()] = (activity[dateKey()] || 0) + 1;

    return {
      version: 7,
      view: DEFAULT_VIEW,
      profile: {
        name: "Ahmad", handle: "ahmad", bio: "خوازەیەک بۆ دروستکردنی ئەپێکی کۆمەڵایەتی نوێ.",
        followers: 12, following: 8, avatarColor: "#1d9bf0", coverColor: "#1d9bf0", verified: false
      },
      settings: {
        notifications: true, notifLikes: true, notifComments: true, notifFollows: true, notifMessages: true,
        soundEnabled: true, quietHours: false, pinEnabled: false, pinHash: "", autoLockMinutes: 0,
        privateAccount: false, hideOnline: false, hideLikes: false, safeMode: false, verified: false,
        showAnalytics: true, accent: "blue", theme: "midnight", font: "medium", fontFamily: "system",
        fontWeight: "regular", lineHeight: "normal", radius: "rounded",
        reduceMotion: false, compactFeed: false, highContrast: false,
        dir: "ltr", timeFormat: "24",
        autoplay: true, dataSaver: false, highQuality: true,
        readReceipts: true, typingIndicator: true,
        messageRequests: true, commentFilters: true, locationSharing: false,
        whoMessage: "everyone", whoFollow: "everyone", profileVis: "everyone",
        autoDownload: true, enterSends: false, showTyping: true, voiceQuality: "medium"
      },
      posts: [
        { id: "p1", author: "ahmad", name: "Ahmad", text: "ئەمە یەکەم پۆستە لە ئەپەکەدا. دواتر بە داتابەیس پڕ دەبێتەوە.", mood: "normal", visibility: "public", time: "2h", likes: 12, liked: false, saved: false, archived: false, pinned: false, comments: 3, repeats: 1, reactions: { like: 8, love: 3, haha: 1 }, userReaction: null, poll: null, quoted: null, verified: false },
        { id: "p2", author: "sara", name: "Sara", text: "ئەپەکە بەرەو پێشەوە دەچێت! هەنگاوی داهاتوو: لاگین و داتابەیس.", mood: "excited", visibility: "public", time: "5h", likes: 8, liked: false, saved: false, archived: false, pinned: false, comments: 0, repeats: 2, reactions: { like: 5, love: 2, wow: 1 }, userReaction: null, poll: null, quoted: null, verified: false },
        { id: "p3", author: "rebin", name: "Rebin", text: "Working on a new #design for my profile. What do you think? #tech", mood: "thinking", visibility: "public", time: "1d", likes: 5, liked: false, saved: false, archived: false, pinned: false, comments: 1, repeats: 0, reactions: { like: 3, haha: 2 }, userReaction: null, poll: null, quoted: null, verified: true },
        { id: "p4", author: "dilan", name: "Dilan", text: "Beautiful sunset today 🌅 #kurdistan #music", mood: "calm", visibility: "public", time: "2d", likes: 21, liked: false, saved: false, archived: false, pinned: false, comments: 4, repeats: 3, reactions: { like: 12, love: 6, wow: 3 }, userReaction: null, poll: { question: "Which is your favorite?", options: [{ text: "Sunrise", votes: 5 }, { text: "Sunset", votes: 12 }, { text: "Night", votes: 3 }] }, quoted: null, verified: false }
      ],
      stories: [
        { id: "s1", user: "ahmad", name: "Ahmad", color: "#1d9bf0", text: "Good morning! ☀️", seen: false, views: 5, reactions: { "❤️": 0, "🔥": 0, "😂": 0, "👏": 0 } },
        { id: "s2", user: "sara", name: "Sara", color: "#9b5de5", text: "New design drop 🎨 #design", seen: false, views: 12, reactions: { "❤️": 3, "🔥": 1, "😂": 0, "👏": 2 } },
        { id: "s3", user: "rebin", name: "Rebin", color: "#22c55e", text: "Coffee time ☕", seen: false, views: 7, reactions: { "❤️": 0, "🔥": 0, "😂": 0, "👏": 0 } },
        { id: "s4", user: "dilan", name: "Dilan", color: "#ec4899", text: "Sunset 🌅 #kurdistan", seen: false, views: 19, reactions: { "❤️": 5, "🔥": 2, "😂": 0, "👏": 1 } }
      ],
      highlights: [
        { id: "h1", name: "Travel", cover: "#1d9bf0", text: "My travel stories" },
        { id: "h2", name: "Food", cover: "#9b5de5", text: "Best food spots" }
      ],
      reels: [
        { id: "r1", author: "ahmad", name: "Ahmad", caption: "Testing reels 🎬", likes: 8, liked: false, comments: 2, shares: 1, media: "", color: "#1d9bf0", time: "1h" },
        { id: "r2", author: "sara", name: "Sara", caption: "New design reel #design", likes: 15, liked: false, comments: 4, shares: 3, media: "", color: "#9b5de5", time: "3h" }
      ],
      notifications: [
        { id: "n1", type: "like", title: "Sara liked your post", text: "Your post from 2h ago received a like.", time: "5m", unread: true },
        { id: "n2", type: "follow", title: "Rebin started following you", text: "You have a new follower.", time: "1h", unread: true },
        { id: "n3", type: "comment", title: "Dilan commented", text: "\"Great post! Keep it up.\"", time: "3h", unread: false }
      ],
      comments: {
        p1: [
          { id: "c1", user: "sara", text: "Awesome start!", time: "1h", likes: 2, liked: false, replies: [] },
          { id: "c2", user: "rebin", text: "Keep going 🚀", time: "30m", likes: 1, liked: false, replies: [{ id: "c2r1", user: "ahmad", text: "Thanks!", time: "20m" }] }
        ],
        p3: [{ id: "c3", user: "dilan", text: "Looks great!", time: "2h", likes: 0, liked: false, replies: [] }],
        p4: [{ id: "c4", user: "ahmad", text: "Beautiful!", time: "5h", likes: 3, liked: false, replies: [] }]
      },
      chats: [
        {
          id: "ch1", name: "Ahmad", color: "#1d9bf0", time: "2m", pinned: true, muted: false, unread: 2, wallpaper: "#0f1419", locked: false, lockPinHash: "",
          messages: [
            { id: "m1", from: "them", type: "text", text: "Hey! How are you?", time: "10:00", status: "seen", replyTo: null, reactions: {}, starred: false },
            { id: "m2", from: "me", type: "text", text: "I'm good, thanks!", time: "10:01", status: "seen", replyTo: null, reactions: {}, starred: false },
            { id: "m3", from: "them", type: "text", text: "Nice! Working on the app?", time: "10:02", status: "seen", replyTo: null, reactions: {}, starred: false }
          ]
        },
        {
          id: "ch2", name: "Sara", color: "#9b5de5", time: "1h", pinned: false, muted: false, unread: 0, wallpaper: "#0f1419", locked: false, lockPinHash: "",
          messages: [
            { id: "m4", from: "them", type: "text", text: "See you tomorrow 👋", time: "09:15", status: "seen", replyTo: null, reactions: {}, starred: false }
          ]
        },
        {
          id: "ch3", name: "Rebin", color: "#22c55e", time: "3h", pinned: false, muted: true, unread: 0, wallpaper: "#0f1419", locked: false, lockPinHash: "",
          messages: [
            { id: "m5", from: "them", type: "text", text: "Sent a photo", time: "08:40", status: "seen", replyTo: null, reactions: {}, starred: false }
          ]
        }
      ],
      blockedUsers: ["spammer1"],
      blockedWords: ["badword", "spam", "scam"],
      following: ["sara", "rebin"],
      followers: ["sara", "rebin", "dilan"],
      closeFriends: ["sara"],
      suggestedUsers: [{ handle: "dilan", name: "Dilan" }, { handle: "lana", name: "Lana" }, { handle: "karwan", name: "Karwan" }],
      activity: activity,
      searchHistory: [],
      securityLog: [],
      drafts: [],
      lastActive: Date.now()
    };
  }

  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var p = JSON.parse(raw);
        if (p && p.profile && p.settings) {
          var def = defaultState();
          for (var k in def.settings) if (typeof p.settings[k] === "undefined") p.settings[k] = def.settings[k];
          if (!p.securityLog) p.securityLog = [];
          if (!p.blockedUsers) p.blockedUsers = [];
          if (!p.blockedWords) p.blockedWords = [];
          if (!p.searchHistory) p.searchHistory = [];
          if (!p.stories) p.stories = def.stories;
          if (!p.highlights) p.highlights = def.highlights;
          if (!p.reels) p.reels = def.reels;
          if (!p.comments) p.comments = {};
          if (!p.chats) p.chats = def.chats;
          if (!p.suggestedUsers) p.suggestedUsers = def.suggestedUsers;
          if (!p.following) p.following = [];
          if (!p.followers) p.followers = [];
          if (!p.closeFriends) p.closeFriends = [];
          if (!p.drafts) p.drafts = [];
          if (!p.profile.avatarColor) p.profile.avatarColor = "#1d9bf0";
          if (!p.profile.coverColor) p.profile.coverColor = "#1d9bf0";
          if (typeof p.profile.verified === "undefined") p.profile.verified = false;
          if (p.posts) p.posts.forEach(function (post) {
            if (!post.reactions) post.reactions = { like: post.likes || 0 };
            if (typeof post.userReaction === "undefined") post.userReaction = post.liked ? "like" : null;
            if (typeof post.archived === "undefined") post.archived = false;
            if (typeof post.pinned === "undefined") post.pinned = false;
          });
          if (p.chats) p.chats.forEach(function (c) {
            if (typeof c.unread === "undefined") c.unread = 0;
            if (typeof c.wallpaper === "undefined") c.wallpaper = "#0f1419";
            if (typeof c.locked === "undefined") c.locked = false;
            if (typeof c.lockPinHash === "undefined") c.lockPinHash = "";
            if (c.messages) c.messages.forEach(function (m) {
              if (!m.id) m.id = genId("m");
              if (!m.type) m.type = "text";
              if (!m.status) m.status = m.from === "me" ? "seen" : "seen";
              if (typeof m.replyTo === "undefined") m.replyTo = null;
              if (!m.reactions) m.reactions = {};
              if (typeof m.starred === "undefined") m.starred = false;
            });
          });
          if (p.stories) p.stories.forEach(function (s) {
            if (typeof s.views === "undefined") s.views = 0;
          });
          return p;
        }
      }
    } catch (e) {}
    return defaultState();
  }

  function saveState() {
    if (state) state.lastActive = Date.now();
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); return true; }
    catch (e) { return false; }
  }

  function trySaveWithWarning() {
    var ok = saveState();
    if (!ok) showToast("⚠️ Storage full! Delete old media to save.");
    return ok;
  }

  function logSecurity(event) {
    if (!state.securityLog) state.securityLog = [];
    state.securityLog.unshift({ time: formatTimeNow() + " · " + dateKey(), event: event });
    if (state.securityLog.length > 30) state.securityLog.pop();
    saveState();
  }

  function bumpActivity(amount) {
    var k = dateKey();
    state.activity[k] = (state.activity[k] || 0) + (amount || 1);
    saveState();
  }

  function showToast(msg) {
    var container = $("toast-container"); if (!container || !msg) return;
    var el = document.createElement("div");
    el.className = "toast"; el.textContent = msg;
    container.appendChild(el);
    void el.offsetHeight; el.classList.add("toast-show");
    setTimeout(function () {
      el.classList.remove("toast-show");
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 300);
    }, TOAST_DURATION);
  }

  function showUndoToast(msg, onUndo) {
    var container = $("toast-container"); if (!container) return;
    var el = document.createElement("div"); el.className = "toast";
    var span = document.createElement("span"); span.textContent = msg;
    var btn = document.createElement("button"); btn.type = "button"; btn.className = "toast-undo"; btn.textContent = "Undo";
    var undone = false;
    btn.addEventListener("click", function () {
      undone = true; el.classList.remove("toast-show");
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 300);
      if (onUndo) onUndo();
    });
    el.appendChild(span); el.appendChild(btn);
    container.appendChild(el); void el.offsetHeight; el.classList.add("toast-show");
    setTimeout(function () {
      if (undone) return;
      el.classList.remove("toast-show");
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 300);
    }, UNDO_DURATION);
  }

  function applySettings() {
    var s = state.settings;
    var accent = ACCENTS[s.accent] || ACCENTS.blue;
    document.documentElement.style.setProperty("--color-accent", accent.accent);
    document.documentElement.style.setProperty("--color-accent-hover", accent.hover);
    document.documentElement.setAttribute("data-theme", s.theme || "midnight");
    document.documentElement.setAttribute("data-font", s.font || "medium");
    document.documentElement.setAttribute("data-font-family", s.fontFamily || "system");
    document.documentElement.setAttribute("data-font-weight", s.fontWeight || "regular");
    document.documentElement.setAttribute("data-line-height", s.lineHeight || "normal");
    document.documentElement.setAttribute("data-radius", s.radius || "rounded");
    document.documentElement.setAttribute("data-reduce-motion", s.reduceMotion ? "true" : "false");
    document.documentElement.setAttribute("data-high-contrast", s.highContrast ? "true" : "false");
    document.documentElement.setAttribute("dir", s.dir === "rtl" ? "rtl" : (s.dir === "auto" ? "auto" : "ltr"));
    document.body.classList.toggle("compact", !!s.compactFeed);

    var switches = document.querySelectorAll(".switch");
    for (var i = 0; i < switches.length; i++) {
      var sw = switches[i], key = sw.getAttribute("data-setting");
      if (key && typeof s[key] === "boolean") sw.setAttribute("aria-checked", String(s[key]));
    }
    var accBtns = document.querySelectorAll(".accent-btn[data-accent]");
    for (var j = 0; j < accBtns.length; j++) accBtns[j].classList.toggle("active", accBtns[j].getAttribute("data-accent") === s.accent);
    var thBtns = document.querySelectorAll("#theme-options .option-btn");
    for (var t = 0; t < thBtns.length; t++) thBtns[t].classList.toggle("active", thBtns[t].getAttribute("data-theme") === s.theme);
    var fBtns = document.querySelectorAll("#font-options .option-btn");
    for (var f = 0; f < fBtns.length; f++) fBtns[f].classList.toggle("active", fBtns[f].getAttribute("data-font") === s.font);
    var ffBtns = document.querySelectorAll("#font-family-options .option-btn");
    for (var ff = 0; ff < ffBtns.length; ff++) ffBtns[ff].classList.toggle("active", ffBtns[ff].getAttribute("data-font-family") === s.fontFamily);
    var fwBtns = document.querySelectorAll("#font-weight-options .option-btn");
    for (var fw = 0; fw < fwBtns.length; fw++) fwBtns[fw].classList.toggle("active", fwBtns[fw].getAttribute("data-font-weight") === s.fontWeight);
    var lhBtns = document.querySelectorAll("#line-height-options .option-btn");
    for (var lh = 0; lh < lhBtns.length; lh++) lhBtns[lh].classList.toggle("active", lhBtns[lh].getAttribute("data-line-height") === s.lineHeight);
    var rBtns = document.querySelectorAll("#radius-options .option-btn");
    for (var r = 0; r < rBtns.length; r++) rBtns[r].classList.toggle("active", rBtns[r].getAttribute("data-radius") === s.radius);
    var dBtns = document.querySelectorAll("#dir-options .option-btn");
    for (var d = 0; d < dBtns.length; d++) dBtns[d].classList.toggle("active", dBtns[d].getAttribute("data-dir") === s.dir);
    var timeBtns = document.querySelectorAll("#time-options .option-btn");
    for (var tm = 0; tm < timeBtns.length; tm++) timeBtns[tm].classList.toggle("active", timeBtns[tm].getAttribute("data-time") === s.timeFormat);
    var autoBtns = document.querySelectorAll("#autolock-options .option-btn");
    for (var a = 0; a < autoBtns.length; a++) autoBtns[a].classList.toggle("active", String(s.autoLockMinutes) === autoBtns[a].getAttribute("data-autolock"));
    var wmBtns = document.querySelectorAll("#who-message-options .option-btn");
    for (var wm = 0; wm < wmBtns.length; wm++) wmBtns[wm].classList.toggle("active", wmBtns[wm].getAttribute("data-who-message") === s.whoMessage);
    var wfBtns = document.querySelectorAll("#who-follow-options .option-btn");
    for (var wf = 0; wf < wfBtns.length; wf++) wfBtns[wf].classList.toggle("active", wfBtns[wf].getAttribute("data-who-follow") === s.whoFollow);
    var pvBtns = document.querySelectorAll("#profile-vis-options .option-btn");
    for (var pv = 0; pv < pvBtns.length; pv++) pvBtns[pv].classList.toggle("active", pvBtns[pv].getAttribute("data-profile-vis") === s.profileVis);
    var vqBtns = document.querySelectorAll("[data-voice-quality]");
    for (var vq = 0; vq < vqBtns.length; vq++) vqBtns[vq].classList.toggle("active", vqBtns[vq].getAttribute("data-voice-quality") === s.voiceQuality);

    var analyticsCard = $("profile-analytics"); if (analyticsCard) analyticsCard.classList.toggle("hidden", !s.showAnalytics);
    var pinLabel = $("s-pin-label"); if (pinLabel) pinLabel.textContent = s.pinHash ? "Change PIN" : "Set PIN";
    var lastEl = $("s-last-active"); if (lastEl) lastEl.textContent = formatTimeNow();
    var blockedCount = $("s-blocked-count"); if (blockedCount) blockedCount.textContent = String(state.blockedUsers.length);
    var bwCount = $("s-blocked-words-count"); if (bwCount) bwCount.textContent = String(state.blockedWords.length);
    var cover = $("profile-cover"); if (cover) cover.style.background = "linear-gradient(135deg, " + (state.profile.coverColor || "#1d9bf0") + ", #bc1888)";
    updateStorageMeter();
  }

  function updateStorageMeter() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY) || "";
      var bytes = raw.length * 2, kb = (bytes / 1024).toFixed(1);
      var maxBytes = 5 * 1024 * 1024, pct = Math.min(100, (bytes / maxBytes) * 100);
      var fill = $("storage-fill"); if (fill) { fill.style.width = pct + "%"; fill.style.background = pct > 85 ? "var(--color-danger)" : pct > 60 ? "#f97316" : "linear-gradient(90deg, var(--color-accent), #bc1888)"; }
      var text = $("storage-text"); if (text) text.textContent = kb + " KB / 5 MB (~" + pct.toFixed(1) + "%)";

      // Breakdown
      var bd = $("storage-breakdown");
      if (bd) {
        var chatsBytes = JSON.stringify(state.chats).length * 2;
        var postsBytes = JSON.stringify(state.posts).length * 2;
        var storiesBytes = JSON.stringify(state.stories).length * 2;
        var reelsBytes = JSON.stringify(state.reels).length * 2;
        var otherBytes = bytes - chatsBytes - postsBytes - storiesBytes - reelsBytes;
        bd.innerHTML = "Chats: " + formatBytes(chatsBytes) + " · Posts: " + formatBytes(postsBytes) + " · Stories: " + formatBytes(storiesBytes) + " · Reels: " + formatBytes(reelsBytes) + " · Other: " + formatBytes(Math.max(0, otherBytes));
      }
    } catch (e) {}
  }

  function runDiagnostics() {
    var cssOk = false;
    try { var t = document.createElement("div"); t.className = "toast"; t.style.position = "absolute"; t.style.left = "-9999px"; document.body.appendChild(t); cssOk = (getComputedStyle(t).borderRadius !== "" && getComputedStyle(t).borderRadius !== "0px"); t.parentNode.removeChild(t); } catch (e) {}
    var cssEl = $("diag-css"); if (cssEl) { cssEl.textContent = cssOk ? "✅ OK" : "❌ Not loaded"; cssEl.style.color = cssOk ? "#22c55e" : "#f4212e"; }
    var jsEl = $("diag-js"); if (jsEl) { jsEl.textContent = "✅ Booted"; jsEl.style.color = "#22c55e"; }
    var stEl = $("diag-storage"), stOk = false; try { localStorage.setItem("__t", "1"); localStorage.removeItem("__t"); stOk = true; } catch (e) {}
    if (stEl) { stEl.textContent = stOk ? "✅ Available" : "❌ Blocked"; stEl.style.color = stOk ? "#22c55e" : "#f4212e"; }
    var prEl = $("diag-protocol"); if (prEl) prEl.textContent = location.protocol || "unknown";
  }

  function updateNotifBadge() {
    var badge = $("notif-badge"); if (!badge) return;
    var u = 0; for (var i = 0; i < state.notifications.length; i++) if (state.notifications[i].unread) u++;
    badge.style.display = u > 0 ? "block" : "none";
  }
  function renderNotifications() {
    var list = $("notif-list"); if (!list) return; list.innerHTML = "";
    if (state.notifications.length === 0) { list.innerHTML = '<p class="placeholder-text" style="text-align:center;padding:20px">No notifications yet.</p>'; return; }
    state.notifications.forEach(function (n) {
      var item = document.createElement("div"); item.className = "notif-item" + (n.unread ? " unread" : "");
      var iid = n.type === "like" ? "i-heart" : n.type === "follow" ? "i-user" : n.type === "comment" ? "i-comment" : "i-bell";
      item.innerHTML = '<div class="notif-icon"><svg width="18" height="18" viewBox="0 0 24 24"><use href="#' + iid + '"/></svg></div><div class="notif-content"><div class="notif-title">' + escapeHtml(n.title) + '</div><div class="notif-text">' + escapeHtml(n.text) + '</div><div class="notif-time">' + escapeHtml(n.time) + '</div></div>';
      list.appendChild(item);
    });
  }
  function markAllRead() { state.notifications.forEach(function (n) { n.unread = false; }); saveState(); updateNotifBadge(); renderNotifications(); showToast("All notifications marked read"); }
  function addNotification(type, title, text) {
    var s = state.settings; if (!s.notifications) return;
    if (type === "like" && !s.notifLikes) return;
    if (type === "comment" && !s.notifComments) return;
    if (type === "follow" && !s.notifFollows) return;
    if (type === "message" && !s.notifMessages) return;
    if (s.quietHours) return;
    state.notifications.unshift({ id: "n" + Date.now(), type: type, title: title, text: text, time: "now", unread: true });
    if (state.notifications.length > 20) state.notifications.pop();
    saveState(); updateNotifBadge(); renderNotifications();
  }

  function isPostVisible(p) {
    if (state.blockedUsers.indexOf(p.author) !== -1) return false;
    if (p.archived && state.view !== "profile") return false;
    if (state.settings.safeMode || state.settings.commentFilters) {
      var txt = (p.text || "").toLowerCase();
      for (var i = 0; i < state.blockedWords.length; i++) if (txt.indexOf(state.blockedWords[i].toLowerCase()) !== -1) return false;
    }
    return true;
  }
  function totalReactions(post) { if (!post.reactions) return post.likes || 0; var total = 0; for (var k in post.reactions) total += post.reactions[k] || 0; return total; }
  function isVerifiedUser(author) { return author === state.profile.handle ? state.profile.verified : (author === "rebin"); }

  function postCardHtml(p) {
    var total = totalReactions(p);
    var likesLabel = state.settings.hideLikes ? "—" : String(total);
    var reactions = p.reactions || { like: 0 };
    var topReactions = Object.keys(reactions).filter(function (k) { return reactions[k] > 0; }).sort(function (a, b) { return reactions[b] - reactions[a]; }).slice(0, 3);
    var reactionsHtml = "";
    if (!state.settings.hideLikes && topReactions.length > 0) {
      reactionsHtml = '<span class="action-btn" style="pointer-events:none;padding:4px 6px">' + topReactions.map(function (k) { return '<span class="reaction-emoji">' + REACTION_EMOJI[k] + '</span>'; }).join("") + '</span>';
    }
    var heartHref = p.userReaction ? "#i-heart-filled" : "#i-heart";
    var bookmarkHref = p.saved ? "#i-bookmark-filled" : "#i-bookmark";
    var moodLabels = { normal: "😊", excited: "🔥", calm: "🌿", thinking: "💭", love: "💖", funny: "😂" };
    var moodIcon = moodLabels[p.mood] || "";
    var visBadge = p.visibility && p.visibility !== "public" ? '<span class="post-vis">' + (p.visibility === "followers" ? "Followers" : p.visibility === "close" ? "Close" : "Private") + '</span>' : "";
    var verified = isVerifiedUser(p.author) ? '<span class="verified-badge"><svg width="14" height="14" viewBox="0 0 24 24"><use href="#i-verified"/></svg></span>' : "";
    var pinnedBadge = p.pinned ? '<span class="post-vis">📌 Pinned</span>' : "";

    var pollHtml = "";
    if (p.poll) {
      var totalVotes = 0; p.poll.options.forEach(function (o) { totalVotes += o.votes || 0; });
      var hasVoted = typeof p.poll.myVote !== "undefined" && p.poll.myVote !== null;
      pollHtml = '<div class="poll-card"><div class="poll-question">' + escapeHtml(p.poll.question) + '</div>';
      p.poll.options.forEach(function (o, idx) {
        var pct = totalVotes > 0 ? Math.round((o.votes / totalVotes) * 100) : 0;
        var isMyVote = hasVoted && p.poll.myVote === idx;
        pollHtml += '<button type="button" class="poll-option' + (isMyVote ? ' voted' : '') + '" data-poll-vote="' + idx + '" data-poll-post="' + escapeHtml(p.id) + '">';
        if (hasVoted) pollHtml += '<span class="poll-option-fill" style="width:' + pct + '%"></span>';
        pollHtml += '<span class="poll-option-label"><span>' + escapeHtml(o.text) + (isMyVote ? " ✓" : "") + '</span>' + (hasVoted ? '<span class="poll-option-pct">' + pct + '%</span>' : '') + '</span></button>';
      });
      pollHtml += '<div class="poll-footer">' + totalVotes + ' votes' + (hasVoted ? "" : " · Tap to vote") + '</div></div>';
    }
    var quotedHtml = "";
    if (p.quoted) {
      quotedHtml = '<div class="poll-card"><div style="font-size:11px;color:var(--color-text-muted);margin-bottom:4px">Quoting @' + escapeHtml(p.quoted.author) + '</div><div style="font-size:13px">' + escapeHtml(p.quoted.text) + '</div></div>';
    }

    return '<article class="post-card" data-post-id="' + escapeHtml(p.id) + '">' +
      '<div class="post-header">' +
        '<div class="post-avatar"><svg width="20" height="20" viewBox="0 0 24 24"><use href="#i-user"/></svg></div>' +
        '<div class="post-user-info"><span class="post-username">@' + escapeHtml(p.author) + verified + visBadge + pinnedBadge + '</span><span class="post-time">' + escapeHtml(p.time) + '</span></div>' +
        (moodIcon ? '<span class="post-mood">' + moodIcon + '</span>' : '') +
        '<button type="button" class="post-more-btn" data-post-menu="' + escapeHtml(p.id) + '" aria-label="More"><svg width="18" height="18" viewBox="0 0 24 24"><use href="#i-more-v"/></svg></button>' +
      '</div>' +
      '<p class="post-body" dir="auto">' + escapeHtml(p.text) + '</p>' +
      quotedHtml + pollHtml +
      '<div class="post-actions">' +
        '<button type="button" class="action-btn' + (p.userReaction ? ' liked' : '') + '" data-action="like" data-post-id="' + escapeHtml(p.id) + '" data-longpress="reaction" aria-pressed="' + (p.userReaction ? 'true' : 'false') + '"><svg class="icon" width="18" height="18" viewBox="0 0 24 24"><use href="' + heartHref + '"/></svg><span class="count">' + likesLabel + '</span></button>' +
        '<button type="button" class="action-btn" data-action="comment" data-post-id="' + escapeHtml(p.id) + '"><svg class="icon" width="18" height="18" viewBox="0 0 24 24"><use href="#i-comment"/></svg><span class="count">' + (p.comments || 0) + '</span></button>' +
        '<button type="button" class="action-btn" data-action="repeat" data-post-id="' + escapeHtml(p.id) + '"><svg class="icon" width="18" height="18" viewBox="0 0 24 24"><use href="#i-repeat"/></svg><span class="count">' + (p.repeats || 0) + '</span></button>' +
        reactionsHtml +
        '<span class="action-spacer"></span>' +
        '<button type="button" class="action-btn' + (p.saved ? ' saved' : '') + '" data-action="save" data-post-id="' + escapeHtml(p.id) + '" aria-label="Save"><svg class="icon" width="18" height="18" viewBox="0 0 24 24"><use href="' + bookmarkHref + '"/></svg></button>' +
      '</div>' +
    '</article>';
  }

  function renderStories() {
    var row = $("stories-row"); if (!row) return;
    var html = '<button type="button" class="story-item" data-action="add-story"><div class="story-ring story-ring-add"><div class="story-avatar"><svg width="24" height="24" viewBox="0 0 24 24"><use href="#i-plus"/></svg></div></div><span class="story-name">Your story</span></button>';
    state.stories.forEach(function (s, idx) {
      html += '<button type="button" class="story-item" data-story-index="' + idx + '"><div class="story-ring' + (s.seen ? ' seen' : '') + '"><div class="story-avatar" style="background:' + escapeHtml(s.color) + ';color:#fff">' + escapeHtml((s.name || "?").charAt(0).toUpperCase()) + '</div></div><span class="story-name">' + escapeHtml(s.name) + '</span></button>';
    });
    row.innerHTML = html;
  }

  function renderHighlights() {
    var row = $("highlights-row"); if (!row) return;
    var html = '<button type="button" class="highlight-item" data-action="add-highlight"><div class="highlight-circle"><svg width="24" height="24" viewBox="0 0 24 24"><use href="#i-plus"/></svg></div><span class="highlight-label">New</span></button>';
    state.highlights.forEach(function (h) {
      html += '<button type="button" class="highlight-item" data-highlight-id="' + escapeHtml(h.id) + '"><div class="highlight-circle" style="background:' + escapeHtml(h.cover) + '">' + escapeHtml(h.name.charAt(0).toUpperCase()) + '</div><span class="highlight-label">' + escapeHtml(h.name) + '</span></button>';
    });
    row.innerHTML = html;
  }

  function renderReels() {
    var feed = $("reels-feed"); if (!feed) return;
    if (state.reels.length === 0) {
      feed.innerHTML = '<div class="reel-empty"><p class="placeholder-text">No reels yet. Tap "+ New" to create one!</p></div>';
      return;
    }
    feed.innerHTML = state.reels.map(function (r) {
      var heartHref = r.liked ? "#i-heart-filled" : "#i-heart";
      return '<div class="reel-card" data-reel-id="' + escapeHtml(r.id) + '">' +
        '<div class="reel-progress"><div class="reel-progress-fill"></div></div>' +
        (r.media ? '<video src="' + r.media + '" autoplay muted loop playsinline></video>' : '<div class="reel-poster" style="background:linear-gradient(135deg,' + escapeHtml(r.color || "#1d9bf0") + ',#bc1888);display:flex;align-items:center;justify-content:center;color:#fff;font-size:48px;font-weight:800">' + escapeHtml((r.name || "?").charAt(0).toUpperCase()) + '</div>') +
        '<div class="reel-overlay">' +
          '<div class="reel-top">' +
            '<div></div>' +
            '<div class="reel-actions">' +
              '<button type="button" class="reel-action' + (r.liked ? ' liked' : '') + '" data-reel-like="' + escapeHtml(r.id) + '"><svg viewBox="0 0 24 24"><use href="' + heartHref + '"/></svg><span>' + (r.likes || 0) + '</span></button>' +
              '<button type="button" class="reel-action" data-reel-comment="' + escapeHtml(r.id) + '"><svg viewBox="0 0 24 24"><use href="#i-comment"/></svg><span>' + (r.comments || 0) + '</span></button>' +
              '<button type="button" class="reel-action" data-reel-share="' + escapeHtml(r.id) + '"><svg viewBox="0 0 24 24"><use href="#i-share"/></svg><span>' + (r.shares || 0) + '</span></button>' +
            '</div>' +
          '</div>' +
          '<div class="reel-bottom">' +
            '<span class="reel-user">@' + escapeHtml(r.author) + '</span>' +
            '<span class="reel-caption" dir="auto">' + escapeHtml(r.caption) + '</span>' +
          '</div>' +
        '</div>' +
      '</div>';
    }).join("");
  }

  function renderHome() {
    renderStories();
    var feed = $("home-feed"); if (!feed) return;
    var list = state.posts.filter(isPostVisible).filter(function (p) { return !p.archived; });
    list.sort(function (a, b) { return (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0); });
    feed.innerHTML = list.length ? list.map(postCardHtml).join("") : '<div class="placeholder small"><div class="placeholder-icon"><svg width="28" height="28" viewBox="0 0 24 24"><use href="#i-home"/></svg></div><p class="placeholder-text">No posts yet.</p></div>';
  }

  function renderExplore() {
    var feed = $("explore-feed"), empty = $("explore-empty"), input = $("explore-search"); if (!feed) return;
    var q = (input && input.value ? input.value : "").trim().toLowerCase();
    var filtered = state.posts.filter(function (p) {
      if (!isPostVisible(p)) return false; if (p.archived) return false;
      var matchQ = !q || p.text.toLowerCase().indexOf(q) !== -1 || p.author.toLowerCase().indexOf(q) !== -1;
      var matchTag = !exploreTag || p.text.toLowerCase().indexOf("#" + exploreTag.toLowerCase()) !== -1;
      return matchQ && matchTag;
    });
    feed.innerHTML = filtered.length ? filtered.map(postCardHtml).join("") : "";
    if (empty) empty.classList.toggle("hidden", filtered.length > 0);

    var tr = $("trending-list");
    if (tr) tr.innerHTML = TRENDING_TAGS.map(function (t) { return '<button type="button" class="trending-item" data-trending-tag="' + escapeHtml(t.tag) + '"><span class="trending-tag">#' + escapeHtml(t.tag) + '</span><span class="trending-count">' + escapeHtml(t.count) + '</span></button>'; }).join("");

    var sug = $("suggested-users");
    if (sug) sug.innerHTML = state.suggestedUsers.map(function (u) {
      var isF = state.following.indexOf(u.handle) !== -1;
      return '<div class="suggested-card"><div class="suggested-avatar">' + escapeHtml(u.name.charAt(0).toUpperCase()) + '</div><span class="suggested-name">' + escapeHtml(u.name) + '</span><span class="suggested-handle">@' + escapeHtml(u.handle) + '</span><button type="button" class="btn-follow' + (isF ? ' following' : '') + '" data-follow="' + escapeHtml(u.handle) + '">' + (isF ? "Following" : "Follow") + '</button></div>';
    }).join("");

    var histEl = $("search-history");
    if (histEl) {
      if (state.searchHistory && state.searchHistory.length > 0 && !q) {
        histEl.classList.remove("hidden");
        histEl.innerHTML = state.searchHistory.slice(0, 5).map(function (h, i) {
          return '<div class="search-history-item"><span>🔍 ' + escapeHtml(h) + '</span>' + (i === 0 ? '<button type="button" class="search-history-clear" data-search-clear="1">Clear all</button>' : '') + '</div>';
        }).join("");
      } else histEl.classList.add("hidden");
    }
  }

  function get30DaySeries() { var arr = []; for (var i = 29; i >= 0; i--) { var k = daysAgoKey(i); arr.push({ key: k, count: state.activity[k] || 0 }); } return arr; }
  function levelFor(c) { if (c <= 0) return 0; if (c === 1) return 1; if (c <= 3) return 2; if (c <= 6) return 3; return 4; }
  function computeStreak(series) { var s = 0; for (var i = series.length - 1; i >= 0; i--) { if (series[i].count > 0) s++; else break; } return s; }

  function renderProfile() {
    var p = state.profile;
    $("profile-name").innerHTML = escapeHtml(p.name) + (p.verified ? ' <span class="verified-badge"><svg width="16" height="16" viewBox="0 0 24 24"><use href="#i-verified"/></svg></span>' : '');
    $("profile-handle").textContent = "@" + p.handle;
    $("profile-bio").textContent = p.bio;
    var av = $("profile-avatar"); av.textContent = (p.name || "?").charAt(0).toUpperCase();
    av.style.background = "linear-gradient(135deg, " + (p.avatarColor || "#1d9bf0") + ", #bc1888)";
    $("profile-status").textContent = state.settings.hideOnline ? "Online status hidden" : "🟢 Active now";

    var userPosts = state.posts.filter(function (x) { return x.author === p.handle && !x.archived; });
    var totalLikes = 0; state.posts.forEach(function (x) { if (x.author === p.handle) totalLikes += totalReactions(x); });
    $("stat-posts").textContent = String(userPosts.length);
    $("stat-followers").textContent = String(state.followers.length);
    $("stat-following").textContent = String(state.following.length);
    $("stat-likes").textContent = state.settings.hideLikes ? "—" : String(totalLikes);

    var series = get30DaySeries(); var total = 0, active = 0;
    series.forEach(function (d) { total += d.count; if (d.count > 0) active++; });
    $("a30-total").textContent = String(total); $("a30-active").textContent = String(active);
    $("a30-streak").textContent = String(computeStreak(series));
    $("analytics-range").textContent = shortDate(series[0].key) + " – " + shortDate(series[series.length - 1].key);

    var heat = $("heatmap-30");
    if (heat) { var todayK = dateKey(); heat.innerHTML = series.map(function (d) { return '<button type="button" class="heat-cell lvl-' + levelFor(d.count) + (d.key === todayK ? ' today' : '') + '" data-heat="' + d.key + '" data-count="' + d.count + '">' + d.key.slice(-2) + '</button>'; }).join(""); }
    renderHighlights();
    renderProfileTab();
  }

  function renderProfileTab() {
    var c = $("profile-tab-content"); if (!c) return;
    if (currentProfileTab === "posts") {
      var up = state.posts.filter(function (x) { return x.author === state.profile.handle && !x.archived; });
      c.innerHTML = up.length ? '<div class="feed">' + up.map(postCardHtml).join("") + '</div>' : '<div class="placeholder small"><div class="placeholder-icon"><svg width="28" height="28" viewBox="0 0 24 24"><use href="#i-edit"/></svg></div><p class="placeholder-text">No posts yet. Tap Create!</p></div>';
    } else if (currentProfileTab === "activity") {
      var series = get30DaySeries().slice().reverse();
      var rows = series.filter(function (d) { return d.count > 0; }).map(function (d) { return '<div class="activity-row"><div><div class="activity-date">' + d.key + '</div><div class="activity-meta">Local activity logged</div></div><span class="activity-count">' + d.count + '</span></div>'; }).join("");
      c.innerHTML = '<div class="activity-list">' + (rows || '<p class="placeholder-text" style="text-align:center;padding:20px">No activity in the last 30 days.</p>') + '</div>';
    } else if (currentProfileTab === "saved") {
      var sv = state.posts.filter(function (x) { return x.saved; });
      c.innerHTML = sv.length ? '<div class="feed">' + sv.map(postCardHtml).join("") + '</div>' : '<div class="placeholder small"><div class="placeholder-icon"><svg width="28" height="28" viewBox="0 0 24 24"><use href="#i-bookmark"/></svg></div><p class="placeholder-text">No saved posts yet.</p></div>';
    } else if (currentProfileTab === "archived") {
      var ar = state.posts.filter(function (x) { return x.author === state.profile.handle && x.archived; });
      c.innerHTML = ar.length ? '<div class="feed">' + ar.map(postCardHtml).join("") + '</div>' : '<div class="placeholder small"><div class="placeholder-icon"><svg width="28" height="28" viewBox="0 0 24 24"><use href="#i-archive"/></svg></div><p class="placeholder-text">No archived posts.</p></div>';
    }
  }

  function findPost(id) { for (var i = 0; i < state.posts.length; i++) if (state.posts[i].id === id) return state.posts[i]; return null; }
  function toggleReaction(id, reaction) {
    var p = findPost(id); if (!p) return;
    if (!p.reactions) p.reactions = { like: 0 };
    var old = p.userReaction;
    if (old === reaction) { p.reactions[reaction] = Math.max(0, (p.reactions[reaction] || 0) - 1); p.userReaction = null; p.liked = false; }
    else { if (old && p.reactions[old]) p.reactions[old] = Math.max(0, p.reactions[old] - 1); p.reactions[reaction] = (p.reactions[reaction] || 0) + 1; p.userReaction = reaction; p.liked = (reaction === "like"); bumpActivity(1); addNotification("like", "You reacted to a post", "Reacted " + REACTION_EMOJI[reaction] + " on @" + p.author + "'s post."); }
    p.likes = totalReactions(p); saveState(); refreshFeeds();
  }
  function toggleSave(id) { var p = findPost(id); if (!p) return; p.saved = !p.saved; if (p.saved) bumpActivity(1); saveState(); refreshFeeds(); showToast(p.saved ? "Post saved" : "Removed from saved"); }
  function toggleRepeat(id) { var p = findPost(id); if (!p) return; p.repeats = (p.repeats || 0) + 1; bumpActivity(1); saveState(); refreshFeeds(); showToast("Reposted ✅"); }
  function refreshFeeds() { renderHome(); renderExplore(); if (state.view === "profile") renderProfile(); }

  function publishPost() {
    var ta = $("composer-text"); if (!ta) return;
    var text = ta.value.trim(); if (!text) { showToast("Write something first"); return; }
    if (text.length > 280) { showToast("Too long (max 280)"); return; }
    var moodBtn = document.querySelector(".mood-btn.active"); var mood = moodBtn ? moodBtn.getAttribute("data-mood") : "normal";
    var visSel = $("composer-visibility"); var visibility = visSel ? visSel.value : "public";
    var poll = null; var pollBuilder = $("poll-builder");
    if (pollBuilder && !pollBuilder.classList.contains("hidden")) {
      var pq = $("poll-question").value.trim(); var opts = [];
      var p1 = $("poll-opt-1").value.trim(), p2 = $("poll-opt-2").value.trim();
      if (p1) opts.push(p1); if (p2) opts.push(p2);
      var extra = document.querySelectorAll(".poll-extra-input");
      for (var e = 0; e < extra.length; e++) { var v = extra[e].value.trim(); if (v) opts.push(v); }
      if (pq && opts.length >= 2) poll = { question: pq, options: opts.map(function (t) { return { text: t, votes: 0 }; }), myVote: null };
    }
    var quoted = null; if (state.composerQuoted) { quoted = state.composerQuoted; state.composerQuoted = null; }
    state.posts.unshift({ id: "p" + Date.now(), author: state.profile.handle, name: state.profile.name, text: text, mood: mood, visibility: visibility, time: "now", likes: 0, liked: false, saved: false, archived: false, pinned: false, comments: 0, repeats: 0, reactions: { like: 0 }, userReaction: null, poll: poll, quoted: quoted, verified: false });
    bumpActivity(2); addNotification("post", "Post published", "Your new post is now in your feed.");
    saveState(); ta.value = "";
    $("composer-count").textContent = "0 / 280"; $("composer-count").classList.remove("over");
    if (pollBuilder) pollBuilder.classList.add("hidden");
    var pq2 = $("poll-question"); if (pq2) pq2.value = "";
    var pp1 = $("poll-opt-1"); if (pp1) pp1.value = "";
    var pp2 = $("poll-opt-2"); if (pp2) pp2.value = "";
    var extraOpts = $("poll-extra-options"); if (extraOpts) extraOpts.innerHTML = "";
    var schedPanel = $("schedule-panel"); if (schedPanel) schedPanel.classList.add("hidden");
    showToast("Post published ✅");
    if (location.hash === "#/home") renderHome(); else location.hash = "#/home";
  }

  function saveDraft() {
    var ta = $("composer-text"); if (!ta) return; var text = ta.value.trim();
    if (!text) { showToast("Write something first"); return; }
    state.drafts.unshift({ id: "d" + Date.now(), text: text, time: formatTimeNow() });
    if (state.drafts.length > 5) state.drafts.pop();
    saveState(); ta.value = ""; $("composer-count").textContent = "0 / 280"; renderDrafts(); showToast("Draft saved ✅");
  }
  function renderDrafts() {
    var list = $("drafts-list"), title = $("drafts-title"); if (!list) return;
    if (state.drafts.length === 0) { if (title) title.classList.add("hidden"); list.innerHTML = ""; return; }
    if (title) title.classList.remove("hidden");
    list.innerHTML = state.drafts.map(function (d) { return '<div class="activity-row" style="margin-bottom:8px"><div style="flex:1;min-width:0"><div class="activity-date" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:200px">' + escapeHtml(d.text.slice(0, 40)) + (d.text.length > 40 ? "…" : "") + '</div><div class="activity-meta">' + escapeHtml(d.time) + '</div></div><button type="button" class="text-btn" data-resume-draft="' + escapeHtml(d.id) + '">Resume</button><button type="button" class="text-btn" style="color:var(--color-danger)" data-delete-draft="' + escapeHtml(d.id) + '">Delete</button></div>'; }).join("");
  }

  function openComments(postId) { activePostId = postId; replyToComment = null; renderCommentsList(); openModal("modal-comments"); }
  function renderCommentsList() {
    var list = $("comments-list"); if (!list || !activePostId) return;
    var arr = (state.comments && state.comments[activePostId]) || [];
    if (arr.length === 0) { list.innerHTML = '<p class="placeholder-text" style="text-align:center;padding:20px">No comments yet. Be the first!</p>'; return; }
    var html = "";
    arr.forEach(function (c) {
      html += '<div class="comment-item"><div class="comment-avatar">' + escapeHtml((c.user || "?").charAt(0).toUpperCase()) + '</div><div class="comment-body"><div class="comment-header"><span class="comment-user">@' + escapeHtml(c.user) + '</span><span class="comment-time">' + escapeHtml(c.time || "now") + '</span></div><div class="comment-text" dir="auto">' + escapeHtml(c.text) + '</div><div class="comment-actions"><span class="comment-action' + (c.liked ? ' liked' : '') + '" data-comment-like="' + escapeHtml(c.id) + '">❤️ ' + (c.likes || 0) + '</span><span class="comment-action" data-comment-reply="' + escapeHtml(c.id) + '">Reply</span>' + (c.user === state.profile.handle ? '<span class="comment-action" style="color:var(--color-danger)" data-comment-delete="' + escapeHtml(c.id) + '">Delete</span>' : '') + '</div></div></div>';
      if (c.replies && c.replies.length > 0) c.replies.forEach(function (r) { html += '<div class="comment-item reply"><div class="comment-avatar" style="width:26px;height:26px;font-size:11px">' + escapeHtml((r.user || "?").charAt(0).toUpperCase()) + '</div><div class="comment-body"><div class="comment-header"><span class="comment-user">@' + escapeHtml(r.user) + '</span><span class="comment-time">' + escapeHtml(r.time || "now") + '</span></div><div class="comment-text" dir="auto">' + escapeHtml(r.text) + '</div></div></div>'; });
    });
    list.innerHTML = html;
  }
  function findComment(id) {
    var arr = (state.comments && state.comments[activePostId]) || [];
    for (var i = 0; i < arr.length; i++) {
      if (arr[i].id === id) return { comment: arr[i], list: arr, isReply: false };
      if (arr[i].replies) for (var j = 0; j < arr[i].replies.length; j++) if (arr[i].replies[j].id === id) return { comment: arr[i].replies[j], list: arr[i].replies, isReply: true };
    }
    return null;
  }
  function addComment() {
    var input = $("comment-input"); if (!input || !activePostId) return;
    var text = input.value.trim(); if (!text) return;
    if (!state.comments) state.comments = {}; if (!state.comments[activePostId]) state.comments[activePostId] = [];
    var newComment = { id: "c" + Date.now(), user: state.profile.handle, text: text, time: formatTimeNow(), likes: 0, liked: false, replies: [] };
    if (replyToComment) {
      var target = findComment(replyToComment);
      if (target && !target.isReply) { target.comment.replies = target.comment.replies || []; target.comment.replies.push({ id: "c" + Date.now(), user: state.profile.handle, text: text, time: formatTimeNow() }); }
      else state.comments[activePostId].push(newComment);
      replyToComment = null; var rb = $("reply-bar"); if (rb) rb.classList.add("hidden");
    } else state.comments[activePostId].push(newComment);
    var p = findPost(activePostId); if (p) p.comments = (p.comments || 0) + 1;
    bumpActivity(1); saveState(); input.value = ""; renderCommentsList(); refreshFeeds(); showToast("Comment added ✅");
  }

  /* ============ CHAT v0.7 ============ */
  function renderChatList() {
    var list = $("chat-list"); if (!list) return;
    var sorted = state.chats.slice().sort(function (a, b) { return (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0); });
    list.innerHTML = sorted.map(function (c) {
      var last = "";
      if (c.messages && c.messages.length) {
        var m = c.messages[c.messages.length - 1];
        if (m.deleted) last = "Message deleted";
        else if (m.type === "image") last = "📷 Image" + (m.text ? " · " + m.text.slice(0, 15) : "");
        else if (m.type === "video") last = "🎬 Video" + (m.text ? " · " + m.text.slice(0, 15) : "");
        else if (m.type === "voice") last = "🎤 Voice message";
        else if (m.type === "file") last = "📄 " + (m.fileName || "File");
        else last = m.text || "";
      }
      var unreadBadge = c.unread > 0 && !c.muted ? '<span class="chat-unread-badge">' + c.unread + '</span>' : '';
      return '<button type="button" class="chat-item" data-chat-id="' + escapeHtml(c.id) + '"><div class="chat-avatar" style="background:' + escapeHtml(c.color || "#1d9bf0") + '">' + escapeHtml(c.name.charAt(0).toUpperCase()) + '</div><div class="chat-info"><span class="chat-name">' + escapeHtml(c.name) + (c.pinned ? ' 📌' : '') + (c.muted ? ' <span class="chat-muted-icon">🔇</span>' : '') + (c.locked ? ' <span class="chat-muted-icon">🔒</span>' : '') + '</span><span class="chat-preview">' + escapeHtml(last) + '</span></div>' + unreadBadge + '<span class="chat-time">' + escapeHtml(c.time || "") + '</span></button>';
    }).join("");
  }

  function findChat(id) { for (var i = 0; i < state.chats.length; i++) if (state.chats[i].id === id) return state.chats[i]; return null; }
  function findMessage(chat, msgId) { if (!chat || !chat.messages) return null; for (var i = 0; i < chat.messages.length; i++) if (chat.messages[i].id === msgId) return chat.messages[i]; return null; }

  function openChat(chatId) {
    activeChatId = chatId;
    var chat = findChat(chatId); if (!chat) return;
    chat.unread = 0;
    $("chat-title").textContent = chat.name;
    $("chat-header-avatar").textContent = chat.name.charAt(0).toUpperCase();
    $("chat-header-avatar").style.background = "linear-gradient(135deg, " + (chat.color || "#1d9bf0") + ", #bc1888)";
    $("chat-header-status").textContent = "online";
    chatReplyTo = null; $("chat-reply-banner").classList.add("hidden");
    $("chat-attach-menu").classList.add("hidden");
    $("chat-emoji-row").classList.add("hidden");
    $("chat-search-bar").classList.add("hidden");
    chatSearchQuery = "";
    // Apply wallpaper
    applyChatWallpaper(chat);
    renderChatMessages();
    saveState();
    openModal("modal-chat");
    setTimeout(function () { var box = $("chat-messages"); if (box) box.scrollTop = box.scrollHeight; }, 100);
  }

  function applyChatWallpaper(chat) {
    var box = $("chat-messages"); if (!box) return;
    var w = chat.wallpaper || "#0f1419";
    if (w === "gradient1") { box.style.background = "linear-gradient(135deg, #1d9bf0, #bc1888)"; }
    else { box.style.background = w; }
  }

  function renderChatMessages() {
    var box = $("chat-messages"); if (!box || !activeChatId) return;
    var chat = findChat(activeChatId); if (!chat) return;
    if (!chat.messages || chat.messages.length === 0) {
      box.innerHTML = '<div class="chat-empty">No messages yet. Say hi! 👋</div>';
      return;
    }
    var html = "";
    chat.messages.forEach(function (m) {
      // Search filter
      if (chatSearchQuery) {
        var found = false;
        if (m.text && m.text.toLowerCase().indexOf(chatSearchQuery.toLowerCase()) !== -1) found = true;
        if (!found) return;
      }
      var isMe = m.from === "me";
      var cls = "chat-bubble " + (isMe ? "me" : "them");
      var hasMedia = m.type === "image" || m.type === "video";
      if (hasMedia) cls += " has-media";
      if (chatSearchQuery) cls += " search-hit";

      var replyHtml = "";
      if (m.replyTo) {
        var target = findMessage(chat, m.replyTo);
        if (target) {
          var tPrev = target.deleted ? "[Deleted]" : (target.type === "image" ? "📷 Image" : target.type === "video" ? "🎬 Video" : target.type === "voice" ? "🎤 Voice" : target.type === "file" ? "📄 " + (target.fileName || "File") : (target.text || "").slice(0, 40));
          replyHtml = '<div class="chat-bubble-reply"><div class="chat-bubble-reply-user">' + (target.from === "me" ? "You" : escapeHtml(chat.name)) + '</div>' + escapeHtml(tPrev) + (tPrev.length > 40 ? "…" : "") + '</div>';
        }
      }

      var content = "";
      if (m.deleted) {
        content = '<div style="font-style:italic;opacity:.6">Message deleted</div>';
      } else {
        if (m.type === "image" && m.media) {
          content += '<img src="' + m.media + '" class="chat-bubble-media-img" data-view-image="' + escapeHtml(m.media) + '" alt="Image" />';
          if (m.text) content += '<div class="chat-bubble-caption" dir="auto">' + escapeHtml(m.text) + '</div>';
        } else if (m.type === "video" && m.media) {
          content += '<video class="chat-bubble-media-video" controls preload="metadata"><source src="' + m.media + '" type="video/mp4"></video>';
          if (m.text) content += '<div class="chat-bubble-caption" dir="auto">' + escapeHtml(m.text) + '</div>';
        } else if (m.type === "voice" && m.media) {
          content += '<div class="chat-bubble-voice" data-voice-id="' + escapeHtml(m.id) + '">' +
            '<button type="button" class="voice-play-btn" data-voice-play="' + escapeHtml(m.id) + '" aria-label="Play"><svg width="18" height="18" viewBox="0 0 24 24"><use href="#i-play"/></svg></button>' +
            '<div class="voice-wave">' + voiceWaveHtml(m.duration || 0) + '</div>' +
            '<span class="voice-duration">' + formatDuration(m.duration || 0) + '</span>' +
            '</div>';
        } else if (m.type === "file" && m.media) {
          content += '<div class="chat-bubble-file"><div class="chat-file-icon"><svg width="20" height="20" viewBox="0 0 24 24"><use href="#i-file"/></svg></div><div class="chat-file-info"><div class="chat-file-name">' + escapeHtml(m.fileName || "file") + '</div><div class="chat-file-size">' + escapeHtml(formatBytes(m.fileSize || 0)) + '</div></div></div>';
        } else {
          content = escapeHtml(m.text || "") || "";
          if (!content) content = '<span style="opacity:.5">(empty)</span>';
        }
      }

      var statusHtml = "";
      if (isMe && !m.deleted) {
        var stIcon = m.status === "seen" ? "i-check-double" : "i-check";
        statusHtml = '<svg class="chat-status-icon" viewBox="0 0 24 24"><use href="#' + stIcon + '"/></svg>';
      }
      var metaHtml = '<div class="chat-bubble-meta">' + escapeHtml(m.time || "") + statusHtml + '</div>';

      var reactionsHtml = "";
      if (m.reactions) {
        var rKeys = Object.keys(m.reactions).filter(function (k) { return m.reactions[k] > 0; });
        if (rKeys.length > 0) {
          reactionsHtml = '<div class="chat-bubble-reactions">' + rKeys.map(function (k) { return k + (m.reactions[k] > 1 ? ' ' + m.reactions[k] : ''); }).join("") + '</div>';
        }
      }

      var starredHtml = m.starred ? '<div class="chat-bubble-starred">⭐</div>' : '';

      html += '<div class="' + cls + '" data-msg-id="' + escapeHtml(m.id) + '" data-longpress="message">' + starredHtml + replyHtml + content + metaHtml + reactionsHtml + '</div>';
    });
    if (!html) html = '<div class="chat-empty">No matches</div>';
    box.innerHTML = html;
    box.scrollTop = box.scrollHeight;
  }

  function voiceWaveHtml(duration) {
    // Simple pseudo-random bars based on duration
    var bars = Math.max(8, Math.min(30, Math.floor(duration * 4)));
    var html = "";
    for (var i = 0; i < bars; i++) {
      var h = 8 + ((i * 7 + duration * 13) % 22);
      html += '<div class="voice-wave-bar" style="height:' + h + 'px"></div>';
    }
    return html;
  }

  function formatDuration(seconds) {
    seconds = Math.round(seconds || 0);
    var m = Math.floor(seconds / 60), s = seconds % 60;
    return m + ":" + String(s).padStart(2, "0");
  }

  function sendChat() {
    var input = $("chat-input"); if (!input || !activeChatId) return;
    var text = input.value.trim();
    if (!text) return;
    var chat = findChat(activeChatId); if (!chat) return;
    var msg = {
      id: genId("m"), from: "me", type: "text", text: text, time: formatTimeNow(),
      status: "sent", replyTo: chatReplyTo, reactions: {}, starred: false
    };
    chat.messages.push(msg);
    chat.time = "now";
    input.value = ""; input.style.height = "auto";
    chatReplyTo = null; $("chat-reply-banner").classList.add("hidden");
    bumpActivity(1);
    if (!trySaveWithWarning()) {
      chat.messages.pop();
      return;
    }
    renderChatMessages(); renderChatList();
    simulateReply(chat);
  }

  function simulateReply(chat) {
    setTimeout(function () {
      if (chat.messages.length > 0) {
        var last = chat.messages[chat.messages.length - 1];
        if (last.from === "me") { last.status = "seen"; if (trySaveWithWarning()) { if (activeChatId === chat.id) renderChatMessages(); } }
      }
    }, 600);
    if (state.settings.typingIndicator && state.settings.showTyping) {
      setTimeout(function () {
        var box = $("chat-messages");
        if (box && activeChatId === chat.id) {
          var typing = document.createElement("div");
          typing.className = "chat-typing"; typing.id = "chat-typing-indicator";
          typing.textContent = chat.name + " is typing...";
          box.appendChild(typing);
          box.scrollTop = box.scrollHeight;
        }
      }, 800);
    }
    setTimeout(function () {
      var typingEl = $("chat-typing-indicator"); if (typingEl && typingEl.parentNode) typingEl.parentNode.removeChild(typingEl);
      var lastMine = null;
      for (var i = chat.messages.length - 1; i >= 0; i--) { if (chat.messages[i].from === "me") { lastMine = chat.messages[i]; break; } }
      var replyText = "👍";
      if (lastMine && lastMine.text) replyText = "👍 " + lastMine.text.slice(0, 25);
      chat.messages.push({ id: genId("m"), from: "them", type: "text", text: replyText, time: formatTimeNow(), status: "seen", replyTo: lastMine ? lastMine.id : null, reactions: {}, starred: false });
      if (trySaveWithWarning()) {
        if (activeChatId === chat.id) renderChatMessages();
        renderChatList();
      }
    }, state.settings.typingIndicator ? 1600 : 900);
  }

  // Image resize
  function resizeImageAndSend(file) {
    if (!file) return;
    if (!file.type.startsWith("image/")) { showToast("Not an image file"); return; }
    showToast("Processing image...");
    var reader = new FileReader();
    reader.onload = function (e) {
      var img = new Image();
      img.onload = function () {
        var canvas = document.createElement("canvas");
        var ratio = Math.min(MAX_IMAGE_DIM / img.width, MAX_IMAGE_DIM / img.height, 1);
        var w = Math.round(img.width * ratio), h = Math.round(img.height * ratio);
        canvas.width = w; canvas.height = h;
        canvas.getContext("2d").drawImage(img, 0, 0, w, h);
        var quality = 0.75;
        var dataUrl = canvas.toDataURL("image/jpeg", quality);
        var attempts = 0;
        while (dataUrl.length > MAX_IMAGE_KB * 1024 * 1.37 && attempts < 6) {
          attempts++; quality -= 0.1; if (quality < 0.2) quality = 0.2;
          dataUrl = canvas.toDataURL("image/jpeg", quality);
        }
        if (dataUrl.length > MAX_IMAGE_KB * 1024 * 1.37) { showToast("Image too large after resize"); return; }
        attachAndSendMedia("image", dataUrl);
      };
      img.onerror = function () { showToast("Failed to load image"); };
      img.src = e.target.result;
    };
    reader.onerror = function () { showToast("Failed to read file"); };
    reader.readAsDataURL(file);
  }

  function sendVideo(file) {
    if (!file) return;
    if (!file.type.startsWith("video/")) { showToast("Not a video file"); return; }
    if (file.size > MAX_VIDEO_KB * 1024) { showToast("Video too large (" + Math.round(file.size / 1024) + " KB). Max " + MAX_VIDEO_KB + " KB."); return; }
    showToast("Loading video...");
    var reader = new FileReader();
    reader.onload = function (e) { attachAndSendMedia("video", e.target.result); };
    reader.onerror = function () { showToast("Failed to read video"); };
    reader.readAsDataURL(file);
  }

  function sendFile(file) {
    if (!file) return;
    if (file.size > MAX_FILE_KB * 1024) { showToast("File too large (" + Math.round(file.size / 1024) + " KB). Max " + MAX_FILE_KB + " KB."); return; }
    showToast("Loading file...");
    var reader = new FileReader();
    reader.onload = function (e) {
      if (!activeChatId) return;
      var chat = findChat(activeChatId); if (!chat) return;
      var msg = {
        id: genId("m"), from: "me", type: "file", text: "", media: e.target.result,
        fileName: file.name || "file", fileSize: file.size || 0,
        time: formatTimeNow(), status: "sent", replyTo: chatReplyTo, reactions: {}, starred: false
      };
      chat.messages.push(msg);
      chat.time = "now";
      chatReplyTo = null; $("chat-reply-banner").classList.add("hidden");
      bumpActivity(1);
      if (!trySaveWithWarning()) { chat.messages.pop(); return; }
      renderChatMessages(); renderChatList();
      showToast("File sent 📄");
    };
    reader.onerror = function () { showToast("Failed to read file"); };
    reader.readAsDataURL(file);
  }

  function attachAndSendMedia(type, dataUrl) {
    if (!activeChatId) return;
    var chat = findChat(activeChatId); if (!chat) return;
    var msg = {
      id: genId("m"), from: "me", type: type, text: "", media: dataUrl,
      time: formatTimeNow(), status: "sent", replyTo: chatReplyTo, reactions: {}, starred: false
    };
    chat.messages.push(msg);
    chat.time = "now";
    chatReplyTo = null; $("chat-reply-banner").classList.add("hidden");
    bumpActivity(1);
    if (!trySaveWithWarning()) { chat.messages.pop(); return; }
    renderChatMessages(); renderChatList();
    showToast(type === "image" ? "Image sent 📷" : "Video sent 🎬");
    simulateReply(chat);
  }

  /* ============ VOICE RECORDING ============ */
  function openVoiceRecorder() {
    openModal("modal-voice-recorder");
    resetVoiceUI();
    // Check HTTPS
    var hint = $("voice-recorder-hint");
    if (location.protocol !== "https:" && location.protocol !== "http:") {
      hint.textContent = "⚠️ Voice requires HTTPS. Will work after Netlify deploy. Recording disabled.";
      hint.style.color = "var(--color-danger)";
      $("btn-voice-start").disabled = true;
    } else if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      hint.textContent = "⚠️ MediaRecorder not supported on this browser.";
      hint.style.color = "var(--color-danger)";
      $("btn-voice-start").disabled = true;
    } else {
      hint.textContent = "Tap Start to record. Max 60s.";
      hint.style.color = "var(--color-text-muted)";
      $("btn-voice-start").disabled = false;
    }
  }

  function resetVoiceUI() {
    if (voiceTimer) { clearInterval(voiceTimer); voiceTimer = null; }
    $("voice-recorder-timer").textContent = "00:00";
    $("voice-recorder-status").textContent = "Ready to record";
    $("btn-voice-start").classList.remove("hidden");
    $("btn-voice-stop").classList.add("hidden");
    $("voice-recorder-wave").innerHTML = "";
    if (voiceMediaRecorder && voiceMediaRecorder.state !== "inactive") { try { voiceMediaRecorder.stop(); } catch (e) {} }
    if (voiceStream) { voiceStream.getTracks().forEach(function (t) { t.stop(); }); voiceStream = null; }
    voiceChunks = [];
  }

  function startVoiceRecording() {
    var quality = state.settings.voiceQuality || "medium";
    var bitrate = quality === "low" ? 16000 : quality === "high" ? 64000 : 32000;
    navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
      voiceStream = stream;
      voiceChunks = [];
      try {
        voiceMediaRecorder = new MediaRecorder(stream, { audioBitsPerSecond: bitrate });
      } catch (e) { voiceMediaRecorder = new MediaRecorder(stream); }
      voiceMediaRecorder.ondataavailable = function (e) { if (e.data && e.data.size > 0) voiceChunks.push(e.data); };
      voiceMediaRecorder.onstop = function () {
        var blob = new Blob(voiceChunks, { type: "audio/webm" });
        if (blob.size > MAX_VOICE_KB * 1024) { showToast("Voice too large — try shorter"); resetVoiceUI(); return; }
        var reader = new FileReader();
        reader.onload = function (e) { sendVoiceData(e.target.result, (Date.now() - voiceStartTime) / 1000); };
        reader.readAsDataURL(blob);
        if (voiceStream) { voiceStream.getTracks().forEach(function (t) { t.stop(); }); voiceStream = null; }
      };
      voiceMediaRecorder.start();
      voiceStartTime = Date.now();
      $("voice-recorder-status").textContent = "Recording...";
      $("btn-voice-start").classList.add("hidden");
      $("btn-voice-stop").classList.remove("hidden");
      var barCount = 0;
      voiceTimer = setInterval(function () {
        var sec = Math.floor((Date.now() - voiceStartTime) / 1000);
        var m = Math.floor(sec / 60), s = sec % 60;
        $("voice-recorder-timer").textContent = String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
        // Wave
        var wave = $("voice-recorder-wave");
        var b = document.createElement("div");
        b.className = "voice-recorder-wave-bar";
        b.style.height = (10 + Math.random() * 40) + "px";
        wave.appendChild(b);
        if (wave.children.length > 20) wave.removeChild(wave.firstChild);
        if (sec >= 60) { stopVoiceRecording(); }
      }, 100);
    }).catch(function (err) {
      showToast("⚠️ Microphone access denied or unavailable");
      $("voice-recorder-status").textContent = "Permission denied";
    });
  }

  function stopVoiceRecording() {
    if (voiceTimer) { clearInterval(voiceTimer); voiceTimer = null; }
    if (voiceMediaRecorder && voiceMediaRecorder.state !== "inactive") {
      try { voiceMediaRecorder.stop(); } catch (e) {}
    }
    $("voice-recorder-status").textContent = "Processing...";
    $("btn-voice-stop").classList.add("hidden");
    $("btn-voice-start").classList.remove("hidden");
  }

  function sendVoiceData(dataUrl, duration) {
    if (!activeChatId) return;
    var chat = findChat(activeChatId); if (!chat) return;
    var msg = {
      id: genId("m"), from: "me", type: "voice", text: "", media: dataUrl,
      duration: duration || 1,
      time: formatTimeNow(), status: "sent", replyTo: chatReplyTo, reactions: {}, starred: false
    };
    chat.messages.push(msg);
    chat.time = "now";
    chatReplyTo = null; $("chat-reply-banner").classList.add("hidden");
    bumpActivity(1);
    if (!trySaveWithWarning()) { chat.messages.pop(); return; }
    closeAllModals();
    // Re-open chat if not open
    if (!$("modal-chat").classList.contains("hidden")) { renderChatMessages(); renderChatList(); }
    else { openChat(chat.id); }
    showToast("Voice message sent 🎤");
  }

  function playVoiceMessage(msgId) {
    if (!activeChatId) return;
    var chat = findChat(activeChatId); if (!chat) return;
    var m = findMessage(chat, msgId); if (!m || !m.media) return;
    if (activeAudio) { try { activeAudio.pause(); activeAudio = null; } catch (e) {} }
    activeAudio = new Audio(m.media);
    activeAudio.play().then(function () {
      showToast("🎤 Playing...");
    }, function () { showToast("Cannot play audio"); });
    activeAudio.onended = function () {
      // Mark bars as played
      var bubble = document.querySelector('[data-voice-id="' + msgId + '"] .voice-wave');
      if (bubble) { var bars = bubble.querySelectorAll(".voice-wave-bar"); for (var i = 0; i < bars.length; i++) bars[i].classList.add("played"); }
    };
  }

  /* ============ CHAT INFO ============ */
  function openChatInfo() {
    if (!activeChatId) return;
    var chat = findChat(activeChatId); if (!chat) return;
    $("chat-info-avatar").textContent = chat.name.charAt(0).toUpperCase();
    $("chat-info-avatar").style.background = "linear-gradient(135deg, " + (chat.color || "#1d9bf0") + ", #bc1888)";
    $("chat-info-name").textContent = chat.name;
    $("chat-info-status").textContent = "online";
    // Media count
    var mediaCount = 0;
    chat.messages.forEach(function (m) { if (m.type === "image" || m.type === "video") mediaCount++; });
    $("chat-info-media-count").textContent = String(mediaCount);
    // Starred count
    var starredCount = 0;
    chat.messages.forEach(function (m) { if (m.starred) starredCount++; });
    $("chat-info-starred-count").textContent = String(starredCount);
    $("switch-chat-mute").setAttribute("aria-checked", String(!!chat.muted));
    $("switch-chat-pin").setAttribute("aria-checked", String(!!chat.pinned));
    openModal("modal-chat-info");
  }

  function openSharedMedia() {
    if (!activeChatId) return;
    var chat = findChat(activeChatId); if (!chat) return;
    var gallery = $("media-gallery");
    var items = [];
    chat.messages.forEach(function (m) { if ((m.type === "image" || m.type === "video") && m.media) items.push(m); });
    if (items.length === 0) { gallery.innerHTML = '<p class="placeholder-text" style="text-align:center;padding:20px;grid-column:1/-1">No media yet</p>'; }
    else gallery.innerHTML = items.map(function (m) {
      return '<div class="media-tile ' + (m.type === "image" ? "image-tile" : "") + '" data-view-image="' + (m.type === "image" ? escapeHtml(m.media) : "") + '">' + (m.type === "image" ? '<img src="' + m.media + '" alt="">' : '<video src="' + m.media + '"></video>') + '</div>';
    }).join("");
    openModal("modal-shared-media");
  }

  function openStarred() {
    if (!activeChatId) return;
    var chat = findChat(activeChatId); if (!chat) return;
    var box = $("starred-list");
    var items = chat.messages.filter(function (m) { return m.starred; });
    if (items.length === 0) { box.innerHTML = '<p class="placeholder-text" style="text-align:center;padding:20px">No starred messages</p>'; }
    else box.innerHTML = items.map(function (m) {
      var text = m.deleted ? "[Deleted]" : m.type === "image" ? "📷 Image" : m.type === "video" ? "🎬 Video" : m.type === "voice" ? "🎤 Voice" : m.type === "file" ? "📄 " + (m.fileName || "") : (m.text || "");
      return '<div class="activity-row" style="margin-bottom:8px"><div style="flex:1;min-width:0"><div class="activity-date">' + escapeHtml(text.slice(0, 50)) + '</div><div class="activity-meta">' + escapeHtml(m.time || "") + ' · ' + (m.from === "me" ? "You" : escapeHtml(chat.name)) + '</div></div></div>';
    }).join("");
    openModal("modal-starred");
  }

  function openChatSearch() {
    $("chat-search-bar").classList.toggle("hidden");
    var inp = $("chat-search-input");
    if (!$("chat-search-bar").classList.contains("hidden")) { inp.value = ""; chatSearchQuery = ""; inp.focus(); renderChatMessages(); }
  }

  function applyChatSearch() {
    chatSearchQuery = $("chat-search-input").value.trim();
    renderChatMessages();
  }

  function openChatMenu() {
    if (!activeChatId) return;
    var chat = findChat(activeChatId); if (!chat) return;
    $("chat-menu-header").textContent = chat.name;
    $("chat-menu-body").innerHTML =
      '<button type="button" class="menu-item" data-chat-action="info"><svg class="menu-item-icon" viewBox="0 0 24 24"><use href="#i-info"/></svg> Chat Info</button>' +
      '<button type="button" class="menu-item" data-chat-action="search"><svg class="menu-item-icon" viewBox="0 0 24 24"><use href="#i-search"/></svg> Search</button>' +
      '<button type="button" class="menu-item" data-chat-action="pin"><svg class="menu-item-icon" viewBox="0 0 24 24"><use href="#i-pin"/></svg> ' + (chat.pinned ? "Unpin" : "Pin") + '</button>' +
      '<button type="button" class="menu-item" data-chat-action="mute"><svg class="menu-item-icon" viewBox="0 0 24 24"><use href="#i-volume-x"/></svg> ' + (chat.muted ? "Unmute" : "Mute") + '</button>' +
      '<button type="button" class="menu-item" data-chat-action="lock"><svg class="menu-item-icon" viewBox="0 0 24 24"><use href="#i-lock"/></svg> ' + (chat.locked ? "Unlock Chat" : "Lock Chat") + '</button>' +
      '<button type="button" class="menu-item danger" data-chat-action="delete"><svg class="menu-item-icon" viewBox="0 0 24 24"><use href="#i-trash"/></svg> Delete Chat</button>';
    openModal("modal-chat-menu");
  }

  function handleChatAction(action) {
    var chat = findChat(activeChatId); if (!chat) return;
    if (action === "info") { closeAllModals(); setTimeout(openChatInfo, 200); }
    else if (action === "search") { closeAllModals(); $("chat-search-bar").classList.remove("hidden"); setTimeout(function () { $("chat-search-input").focus(); }, 200); }
    else if (action === "pin") { chat.pinned = !chat.pinned; saveState(); renderChatList(); showToast(chat.pinned ? "Pinned 📌" : "Unpinned"); closeAllModals(); }
    else if (action === "mute") { chat.muted = !chat.muted; saveState(); renderChatList(); showToast(chat.muted ? "Muted 🔇" : "Unmuted"); closeAllModals(); }
    else if (action === "lock") {
      if (chat.locked) {
        // unlock
        openPrompt("Unlock Chat", "Enter chat PIN", "PIN", "", function (pin) {
          if (simpleHash(pin.trim()) === chat.lockPinHash) { chat.locked = false; saveState(); renderChatList(); showToast("Chat unlocked ✅"); }
          else showToast("Wrong PIN");
        });
      } else {
        openPrompt("Lock Chat", "Set 4-digit PIN for this chat", "PIN", "", function (pin) {
          pin = pin.trim();
          if (!/^\d{4}$/.test(pin)) { showToast("Must be 4 digits"); return; }
          chat.locked = true; chat.lockPinHash = simpleHash(pin);
          saveState(); renderChatList(); showToast("Chat locked 🔒");
        });
      }
      closeAllModals();
    }
    else if (action === "delete") {
      openConfirm("Delete chat?", "This will permanently delete this conversation.", function () {
        state.chats = state.chats.filter(function (c) { return c.id !== activeChatId; });
        activeChatId = null; saveState(); renderChatList(); closeAllModals(); showToast("Chat deleted");
      });
    }
  }

  /* ============ MESSAGE ACTIONS ============ */
  function openMessageActions(msgId) {
    if (!activeChatId) return;
    var chat = findChat(activeChatId); if (!chat) return;
    var m = findMessage(chat, msgId); if (!m) return;
    activeMessageId = msgId;
    var header = "Message";
    if (m.type === "image") header = "📷 Image";
    else if (m.type === "video") header = "🎬 Video";
    else if (m.type === "voice") header = "🎤 Voice";
    else if (m.type === "file") header = "📄 " + (m.fileName || "File");
    else if (m.text) header = "💬 " + m.text.slice(0, 30) + (m.text.length > 30 ? "…" : "");
    $("message-actions-header").textContent = header;

    var body = "";
    if (m.type === "text" && m.text && !m.deleted) body += '<button type="button" class="menu-item" data-msg-action="copy"><svg class="menu-item-icon" viewBox="0 0 24 24"><use href="#i-copy"/></svg> Copy text</button>';
    if (!m.deleted) body += '<button type="button" class="menu-item" data-msg-action="reply"><svg class="menu-item-icon" viewBox="0 0 24 24"><use href="#i-reply"/></svg> Reply</button>';
    if (!m.deleted) body += '<button type="button" class="menu-item" data-msg-action="forward"><svg class="menu-item-icon" viewBox="0 0 24 24"><use href="#i-forward"/></svg> Forward</button>';
    if (!m.deleted) body += '<button type="button" class="menu-item" data-msg-action="star"><svg class="menu-item-icon" viewBox="0 0 24 24"><use href="#i-star' + (m.starred ? '-filled' : '') + '"/></svg> ' + (m.starred ? "Unstar" : "Star") + '</button>';
    if (m.from === "me" && !m.deleted && m.type === "text") body += '<button type="button" class="menu-item" data-msg-action="edit"><svg class="menu-item-icon" viewBox="0 0 24 24"><use href="#i-edit"/></svg> Edit</button>';
    if (m.from === "me" && !m.deleted) body += '<button type="button" class="menu-item danger" data-msg-action="delete"><svg class="menu-item-icon" viewBox="0 0 24 24"><use href="#i-trash"/></svg> Delete</button>';
    $("message-actions-body").innerHTML = body;
    openModal("modal-message-actions");
  }

  function handleMessageAction(action) {
    if (!activeChatId || !activeMessageId) return;
    var chat = findChat(activeChatId); if (!chat) return;
    var m = findMessage(chat, activeMessageId); if (!m) return;
    if (action === "copy") {
      if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(m.text).then(function () { showToast("Copied ✅"); }, function () { showToast("Copy failed"); }); }
      else showToast("Copy not available");
    } else if (action === "reply") {
      chatReplyTo = m.id;
      var preview = m.deleted ? "[Deleted]" : (m.type === "image" ? "📷 Image" : m.type === "video" ? "🎬 Video" : m.type === "voice" ? "🎤 Voice" : m.type === "file" ? "📄 " + (m.fileName || "") : (m.text || "").slice(0, 40));
      $("chat-reply-preview").innerHTML = "<strong>" + (m.from === "me" ? "Replying to yourself" : "Replying to " + escapeHtml(chat.name)) + "</strong>" + escapeHtml(preview);
      $("chat-reply-banner").classList.remove("hidden");
      setTimeout(function () { $("chat-input").focus(); }, 100);
    } else if (action === "star") {
      m.starred = !m.starred;
      if (trySaveWithWarning()) { renderChatMessages(); showToast(m.starred ? "Starred ⭐" : "Unstarred"); }
      else { m.starred = !m.starred; }
    } else if (action === "forward") {
      forwardMessageId = m.id;
      openForwardModal();
    } else if (action === "edit") {
      editingMessageId = m.id;
      openPrompt("Edit message", "Edit your message", "Text", m.text, function (newText) {
        newText = newText.trim();
        if (!newText) { showToast("Cannot be empty"); return; }
        m.text = newText;
        if (trySaveWithWarning()) { renderChatMessages(); showToast("Message edited ✅"); }
      });
    } else if (action === "delete") {
      m.deleted = true; m.text = ""; m.media = null;
      if (trySaveWithWarning()) { renderChatMessages(); renderChatList(); showToast("Message deleted"); }
      else { m.deleted = false; }
    }
    closeAllModals();
  }

  function openForwardModal() {
    var box = $("forward-list");
    box.innerHTML = state.chats.map(function (c) {
      return '<button type="button" class="chat-item" data-forward-to="' + escapeHtml(c.id) + '"><div class="chat-avatar" style="background:' + escapeHtml(c.color || "#1d9bf0") + '">' + escapeHtml(c.name.charAt(0).toUpperCase()) + '</div><div class="chat-info"><span class="chat-name">' + escapeHtml(c.name) + '</span></div></button>';
    }).join("");
    openModal("modal-forward");
  }

  function forwardMessageTo(chatId) {
    if (!activeChatId || !forwardMessageId) return;
    var srcChat = findChat(activeChatId); if (!srcChat) return;
    var m = findMessage(srcChat, forwardMessageId); if (!m) return;
    var targetChat = findChat(chatId); if (!targetChat) return;
    var newMsg = {
      id: genId("m"), from: "me", type: m.type, text: m.text || "", media: m.media || null,
      fileName: m.fileName, fileSize: m.fileSize, duration: m.duration,
      time: formatTimeNow(), status: "sent", replyTo: null, reactions: {}, starred: false, forwarded: true
    };
    targetChat.messages.push(newMsg);
    targetChat.time = "now";
    bumpActivity(1);
    if (trySaveWithWarning()) {
      showToast("Forwarded to " + targetChat.name + " ✅");
      closeAllModals();
      renderChatList();
    } else { targetChat.messages.pop(); }
  }

  function reactToMessage(emoji) {
    if (!activeChatId || !activeMessageId) return;
    var chat = findChat(activeChatId); if (!chat) return;
    var m = findMessage(chat, activeMessageId); if (!m) return;
    if (!m.reactions) m.reactions = {};
    m.reactions[emoji] = (m.reactions[emoji] || 0) + 1;
    if (trySaveWithWarning()) { renderChatMessages(); showToast("Reacted " + emoji); }
    closeAllModals();
  }

  /* ============ STORIES ============ */
  function openStory(idx) { if (!state.stories[idx]) return; storyIndex = idx; showStoryAt(idx); openModal("modal-story"); }
  function showStoryAt(idx) {
    var s = state.stories[idx]; if (!s) { closeStory(); return; }
    s.seen = true; s.views = (s.views || 0) + 1; saveState(); renderStories();
    $("story-viewer-user").textContent = s.name + " · " + formatTimeNow();
    $("story-views-count").textContent = String(s.views || 0);
    var body = $("story-viewer-body"); body.style.background = "linear-gradient(135deg, " + s.color + ", #000)"; body.textContent = s.text;
    var fill = $("story-progress-fill");
    if (fill) {
      fill.style.width = "0%"; var start = Date.now(), dur = 4500;
      if (storyTimer) clearInterval(storyTimer);
      storyTimer = setInterval(function () {
        var pct = Math.min(100, ((Date.now() - start) / dur) * 100); fill.style.width = pct + "%";
        if (pct >= 100) { clearInterval(storyTimer); storyTimer = null; if (storyIndex + 1 < state.stories.length) { storyIndex++; showStoryAt(storyIndex); } else closeStory(); }
      }, 100);
    }
  }
  function closeStory() { if (storyTimer) { clearInterval(storyTimer); storyTimer = null; } closeAllModals(); }

  function saveStoryToHighlights() {
    var s = state.stories[storyIndex]; if (!s) return;
    openPrompt("Save to Highlights", "Name this highlight", "Name", s.name + "'s story", function (name) {
      name = name.trim(); if (!name) return;
      state.highlights.unshift({ id: "h" + Date.now(), name: name, cover: s.color || "#1d9bf0", text: s.text });
      saveState(); renderHighlights(); showToast("Saved to highlights ✅");
    });
  }

  /* ============ REELS ============ */
  function createReel() {
    if (!state.settings.notifications) { showToast("Notifications off"); }
    openPrompt("New Reel", "Caption (optional)", "Caption", "", function (caption) {
      // Try to pick video
      $("reel-video-input").click();
      state.pendingReelCaption = caption.trim() || "My reel 🎬";
    });
  }

  function addReelWithVideo(file) {
    if (!file) { showToast("Cancelled"); return; }
    if (!file.type.startsWith("video/")) { showToast("Not a video"); return; }
    if (file.size > MAX_VIDEO_KB * 1024) { showToast("Video too large (max " + MAX_VIDEO_KB + " KB). Real uploads via Supabase in Phase 5."); return; }
    var reader = new FileReader();
    reader.onload = function (e) {
      state.reels.unshift({
        id: "r" + Date.now(), author: state.profile.handle, name: state.profile.name,
        caption: state.pendingReelCaption || "My reel 🎬", likes: 0, liked: false,
        comments: 0, shares: 0, media: e.target.result, color: ACCENTS[state.settings.accent].accent, time: "now"
      });
      state.pendingReelCaption = null;
      bumpActivity(2);
      if (trySaveWithWarning()) { renderReels(); showToast("Reel published 🎬"); }
      else { state.reels.shift(); }
    };
    reader.readAsDataURL(file);
  }

  /* ============ MODALS ============ */
  function openModal(id) { var m = $(id); if (m) m.classList.remove("hidden"); }
  function closeAllModals() {
    var modals = document.querySelectorAll(".modal");
    for (var i = 0; i < modals.length; i++) modals[i].classList.add("hidden");
    if (storyTimer) { clearInterval(storyTimer); storyTimer = null; }
    if (activeAudio) { try { activeAudio.pause(); activeAudio = null; } catch (e) {} }
  }

  function openEditProfile() { $("input-name").value = state.profile.name; $("input-handle").value = state.profile.handle; $("input-bio").value = state.profile.bio; $("input-cover").value = state.profile.coverColor || "#1d9bf0"; $("input-cover-text").textContent = state.profile.coverColor || "#1d9bf0"; openModal("modal-edit-profile"); }
  function saveProfile() {
    var name = $("input-name").value.trim(); var handle = $("input-handle").value.trim().replace(/^@/, "").replace(/\s+/g, ""); var bio = $("input-bio").value.trim(); var cover = $("input-cover").value;
    if (!name || !handle) { showToast("Name and username are required"); return; }
    var oldHandle = state.profile.handle; state.profile.name = name; state.profile.handle = handle; state.profile.bio = bio; state.profile.coverColor = cover;
    state.posts.forEach(function (p) { if (p.author === oldHandle) { p.author = handle; p.name = name; } });
    state.stories.forEach(function (s) { if (s.user === oldHandle) s.user = handle; });
    bumpActivity(1); saveState(); logSecurity("Profile edited (@" + handle + ")"); closeAllModals(); renderProfile(); renderHome(); showToast("Profile updated ✅");
  }

  function openShare() { $("share-link").textContent = "mysocial.app/@" + state.profile.handle; openModal("modal-share"); }
  function copyShareLink() { var link = $("share-link").textContent; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(link).then(function () { showToast("Link copied ✅"); }, function () { showToast("Link: " + link); }); else showToast("Link: " + link); }

  function openQR() {
    var container = $("qr-container"); $("qr-handle").textContent = "@" + state.profile.handle;
    var seed = 0; for (var i = 0; i < state.profile.handle.length; i++) seed = (seed * 31 + state.profile.handle.charCodeAt(i)) & 0xffff;
    var size = 21, cell = 10, total = size * cell;
    var svg = '<svg width="' + total + '" height="' + total + '" xmlns="http://www.w3.org/2000/svg">';
    svg += '<rect width="' + total + '" height="' + total + '" fill="#fff"/>';
    function finder(x, y) { svg += '<rect x="' + (x*cell) + '" y="' + (y*cell) + '" width="' + (7*cell) + '" height="' + (7*cell) + '" fill="#000"/>'; svg += '<rect x="' + ((x+1)*cell) + '" y="' + ((y+1)*cell) + '" width="' + (5*cell) + '" height="' + (5*cell) + '" fill="#fff"/>'; svg += '<rect x="' + ((x+2)*cell) + '" y="' + ((y+2)*cell) + '" width="' + (3*cell) + '" height="' + (3*cell) + '" fill="#000"/>'; }
    finder(0,0); finder(size-7,0); finder(0,size-7);
    var s = seed;
    for (var yy = 0; yy < size; yy++) for (var xx = 0; xx < size; xx++) {
      if ((xx < 8 && yy < 8) || (xx >= size-8 && yy < 8) || (xx < 8 && yy >= size-8)) continue;
      s = (s * 1103515245 + 12345) & 0x7fffffff;
      if ((s >> 16) & 1) svg += '<rect x="' + (xx*cell) + '" y="' + (yy*cell) + '" width="' + cell + '" height="' + cell + '" fill="#000"/>';
    }
    svg += '</svg>'; if (container) container.innerHTML = svg; openModal("modal-qr");
  }

  function openConfirm(title, msg, onYes) { $("confirm-title").textContent = title; $("confirm-message").textContent = msg; pendingConfirm = onYes; openModal("modal-confirm"); }
  function runConfirmYes() { var fn = pendingConfirm; pendingConfirm = null; closeAllModals(); if (typeof fn === "function") fn(); }
  function openPrompt(title, msg, label, init, onOk) { $("prompt-title").textContent = title; $("prompt-message").textContent = msg; $("prompt-label").textContent = label; $("prompt-input").value = init || ""; pendingPrompt = onOk; openModal("modal-prompt"); }
  function runPromptOk() { var v = $("prompt-input").value; var fn = pendingPrompt; pendingPrompt = null; closeAllModals(); if (typeof fn === "function") fn(v); }

  function clearLocalData() { openConfirm("Clear ALL local data?", "Removes profile, posts, settings, PIN, chats, activity. Cannot be undone.", function () { try { localStorage.removeItem(STORAGE_KEY); } catch (e) {} state = defaultState(); saveState(); applySettings(); updateNotifBadge(); renderNotifications(); renderHome(); renderExplore(); renderProfile(); renderChatList(); renderReels(); logSecurity("Cleared all local data"); showToast("All data cleared"); }); }
  function resetDemoData() { openConfirm("Reset demo data?", "Restores default posts, stories, chats, activity.", function () { var bk = state.settings; state = defaultState(); state.settings = bk; saveState(); applySettings(); updateNotifBadge(); renderNotifications(); renderHome(); renderExplore(); renderProfile(); renderChatList(); renderReels(); logSecurity("Reset demo data"); showToast("Demo reset"); }); }
  function clearCacheAndSearch() { state.searchHistory = []; state.stories.forEach(function (s) { s.seen = false; }); saveState(); renderStories(); logSecurity("Cleared cache & search"); showToast("Cache cleared"); }
  function exportData() { $("export-json").textContent = JSON.stringify(state, null, 2); logSecurity("Exported backup"); openModal("modal-export"); }
  function copyExport() { var t = $("export-json").textContent; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { showToast("Backup copied ✅"); }, function () { showToast("Select & copy"); }); else showToast("Select & copy"); }
  function openImport() { $("import-json").value = ""; openModal("modal-import"); }
  function doImport() {
    var raw = $("import-json").value.trim(); if (!raw) { showToast("Paste JSON first"); return; }
    try {
      var p = JSON.parse(raw); if (!p.profile || !p.settings) throw new Error("Invalid");
      state = p; var def = defaultState();
      for (var k in def.settings) if (typeof state.settings[k] === "undefined") state.settings[k] = def.settings[k];
      if (!state.blockedUsers) state.blockedUsers = []; if (!state.blockedWords) state.blockedWords = [];
      if (!state.securityLog) state.securityLog = []; if (!state.searchHistory) state.searchHistory = [];
      if (!state.comments) state.comments = {}; if (!state.chats) state.chats = def.chats;
      if (!state.stories) state.stories = def.stories; if (!state.highlights) state.highlights = def.highlights;
      if (!state.reels) state.reels = def.reels;
      if (!state.suggestedUsers) state.suggestedUsers = def.suggestedUsers;
      if (!state.following) state.following = []; if (!state.followers) state.followers = [];
      if (!state.closeFriends) state.closeFriends = [];
      if (!state.drafts) state.drafts = [];
      saveState(); applySettings(); updateNotifBadge(); renderNotifications(); renderHome(); renderExplore(); renderProfile(); renderChatList(); renderReels();
      logSecurity("Imported backup"); closeAllModals(); showToast("Backup restored ✅");
    } catch (e) { showToast("Invalid JSON: " + e.message); }
  }

  function renderBlockedList() { var box = $("blocked-list"); if (!box) return; if (state.blockedUsers.length === 0) { box.innerHTML = '<p class="placeholder-text" style="text-align:center;padding:20px">No blocked users.</p>'; return; } box.innerHTML = state.blockedUsers.map(function (u) { return '<div class="block-row"><span>@' + escapeHtml(u) + '</span><button type="button" data-unblock="' + escapeHtml(u) + '">Unblock</button></div>'; }).join(""); }
  function addBlockedUser() { var input = $("block-input"); if (!input) return; var u = input.value.trim().replace(/^@/, "").toLowerCase(); if (!u) return; if (state.blockedUsers.indexOf(u) === -1) { state.blockedUsers.push(u); saveState(); logSecurity("Blocked @" + u); input.value = ""; renderBlockedList(); renderHome(); renderExplore(); var c = $("s-blocked-count"); if (c) c.textContent = String(state.blockedUsers.length); showToast("Blocked @" + u); } else showToast("Already blocked"); }
  function unblockUser(u) { state.blockedUsers = state.blockedUsers.filter(function (x) { return x !== u; }); saveState(); logSecurity("Unblocked @" + u); renderBlockedList(); renderHome(); renderExplore(); var c = $("s-blocked-count"); if (c) c.textContent = String(state.blockedUsers.length); showToast("Unblocked @" + u); }

  function renderBlockedWordsList() { var box = $("blocked-words-list"); if (!box) return; if (state.blockedWords.length === 0) { box.innerHTML = '<p class="placeholder-text" style="text-align:center;padding:20px">No blocked words.</p>'; return; } box.innerHTML = state.blockedWords.map(function (w) { return '<div class="word-row"><span>' + escapeHtml(w) + '</span><button type="button" data-unblock-word="' + escapeHtml(w) + '">Remove</button></div>'; }).join(""); }
  function addBlockedWord() { var input = $("blocked-word-input"); if (!input) return; var w = input.value.trim().toLowerCase(); if (!w) return; if (state.blockedWords.indexOf(w) === -1) { state.blockedWords.push(w); saveState(); input.value = ""; renderBlockedWordsList(); renderHome(); renderExplore(); var c = $("s-blocked-words-count"); if (c) c.textContent = String(state.blockedWords.length); showToast("Word blocked"); } else showToast("Already blocked"); }
  function removeBlockedWord(w) { state.blockedWords = state.blockedWords.filter(function (x) { return x !== w; }); saveState(); renderBlockedWordsList(); renderHome(); renderExplore(); var c = $("s-blocked-words-count"); if (c) c.textContent = String(state.blockedWords.length); showToast("Word removed"); }

  function renderSecurityLog() { var box = $("security-log-list"); if (!box) return; if (state.securityLog.length === 0) { box.innerHTML = '<p class="placeholder-text" style="text-align:center;padding:20px">No security events yet.</p>'; return; } box.innerHTML = state.securityLog.map(function (l) { return '<div class="log-row"><div>' + escapeHtml(l.event) + '</div><div class="log-time">' + escapeHtml(l.time) + '</div></div>'; }).join(""); }

  function updatePinDots() { var dots = document.querySelectorAll("#pin-dots .pin-dot"); for (var i = 0; i < dots.length; i++) dots[i].classList.toggle("filled", i < pinBuffer.length); }
  function showLockScreen(reason) { var ls = $("lock-screen"); if (!ls) return; pinBuffer = ""; updatePinDots(); $("lock-error").textContent = reason || ""; ls.classList.remove("hidden"); }
  function hideLockScreen() { var ls = $("lock-screen"); if (ls) ls.classList.add("hidden"); }
  function handlePinDigit(d) {
    if (Date.now() < pinLockedUntil) { $("lock-error").textContent = "Too many attempts. Wait..."; return; }
    if (pinBuffer.length >= 4) return; pinBuffer += d; updatePinDots();
    if (pinBuffer.length === 4) {
      var h = simpleHash(pinBuffer);
      if (h === state.settings.pinHash) { pinBuffer = ""; pinFailCount = 0; updatePinDots(); hideLockScreen(); logSecurity("Unlocked with PIN"); showToast("Unlocked ✅"); }
      else { pinFailCount++; pinBuffer = ""; updatePinDots(); if (pinFailCount >= 5) { pinLockedUntil = Date.now() + 30000; $("lock-error").textContent = "Locked 30 seconds (5 wrong)"; pinFailCount = 0; } else $("lock-error").textContent = "Wrong PIN (" + (5 - pinFailCount) + " left)"; }
    }
  }
  function lockNow() { if (!state.settings.pinHash) { showToast("Set a PIN first"); return; } logSecurity("Panic lock"); closeAllModals(); showLockScreen("Locked by user"); }
  function setupPinFlow() {
    if (state.settings.pinHash) {
      openPrompt("Change PIN", "Enter current PIN", "Current PIN", "", function (cur) {
        if (simpleHash(cur.trim()) !== state.settings.pinHash) { showToast("Wrong current PIN"); return; }
        openPrompt("New PIN", "Enter 4-digit PIN", "New PIN", "", function (np) { np = np.trim(); if (!/^\d{4}$/.test(np)) { showToast("Must be 4 digits"); return; } state.settings.pinHash = simpleHash(np); state.settings.pinEnabled = true; saveState(); applySettings(); logSecurity("PIN changed"); showToast("PIN updated ✅"); });
      });
    } else {
      openPrompt("Set PIN", "Choose 4-digit PIN", "PIN", "", function (np) { np = np.trim(); if (!/^\d{4}$/.test(np)) { showToast("Must be 4 digits"); return; } state.settings.pinHash = simpleHash(np); state.settings.pinEnabled = true; saveState(); applySettings(); logSecurity("PIN set"); showToast("PIN set ✅"); });
    }
  }

  function toggleSwitch(sw) {
    var key = sw.getAttribute("data-setting"); if (!key || typeof state.settings[key] !== "boolean") return;
    if (key === "pinEnabled") {
      if (state.settings.pinEnabled) { state.settings.pinEnabled = false; saveState(); applySettings(); logSecurity("App Lock disabled"); showToast("App Lock disabled"); }
      else { if (!state.settings.pinHash) { setupPinFlow(); return; } state.settings.pinEnabled = true; saveState(); applySettings(); logSecurity("App Lock enabled"); showToast("App Lock enabled"); }
      return;
    }
    state.settings[key] = !state.settings[key]; saveState(); applySettings();
    if (key === "privateAccount") { showToast(state.settings.privateAccount ? "Account private" : "Account public"); logSecurity("Private: " + (state.settings.privateAccount ? "ON" : "OFF")); }
    else if (key === "notifications") showToast(state.settings.notifications ? "Notifications ON" : "Notifications OFF");
    else if (key === "safeMode") { renderHome(); renderExplore(); showToast(state.settings.safeMode ? "Safe Mode ON" : "Safe Mode OFF"); }
    else if (key === "hideLikes") { renderHome(); renderExplore(); renderProfile(); showToast(state.settings.hideLikes ? "Likes hidden" : "Likes shown"); }
    else if (key === "hideOnline") { renderProfile(); showToast(state.settings.hideOnline ? "Online hidden" : "Online visible"); }
    else if (key === "verified") { state.profile.verified = state.settings.verified; saveState(); renderProfile(); renderHome(); showToast(state.settings.verified ? "✅ Verified (demo)" : "Verification removed"); }
    else showToast("Setting updated");
  }

  function filterSettings(q) {
    q = (q || "").toLowerCase().trim();
    var groups = document.querySelectorAll("#settings-groups-container .settings-group"); var matches = 0;
    groups.forEach(function (g) {
      var groupVisible = false; var title = (g.querySelector(".settings-group-title") || {}).textContent || "";
      if (title.toLowerCase().indexOf(q) !== -1) groupVisible = true;
      var rows = g.querySelectorAll(".settings-row");
      rows.forEach(function (r) {
        var text = (r.textContent || "").toLowerCase(); var dataKey = (r.getAttribute("data-setting-row") || "").toLowerCase();
        if (text.indexOf(q) !== -1 || dataKey.indexOf(q) !== -1) { r.classList.remove("hidden"); groupVisible = true; matches++; }
        else r.classList.toggle("hidden", !!q);
      });
      g.classList.toggle("hidden", !!q && !groupVisible);
    });
    var noRes = $("settings-no-results"); if (noRes) noRes.classList.toggle("hidden", !q || matches > 0);
    var clearBtn = $("settings-search-clear"); if (clearBtn) clearBtn.classList.toggle("hidden", !q);
  }

  function openPostMenu(postId) {
    var p = findPost(postId); if (!p) return;
    $("post-menu-header").textContent = "Post by @" + p.author + " · " + p.time;
    var isMine = p.author === state.profile.handle; var body = $("post-menu-body"); var html = "";
    if (isMine) html += '<button type="button" class="menu-item" data-menu-action="edit-post" data-post-id="' + escapeHtml(postId) + '"><svg class="menu-item-icon" viewBox="0 0 24 24"><use href="#i-edit"/></svg> Edit</button>';
    html += '<button type="button" class="menu-item" data-menu-action="pin-post" data-post-id="' + escapeHtml(postId) + '"><svg class="menu-item-icon" viewBox="0 0 24 24"><use href="#i-pin"/></svg> ' + (p.pinned ? "Unpin" : "Pin") + '</button>';
    html += '<button type="button" class="menu-item" data-menu-action="archive-post" data-post-id="' + escapeHtml(postId) + '"><svg class="menu-item-icon" viewBox="0 0 24 24"><use href="#i-archive"/></svg> ' + (p.archived ? "Unarchive" : "Archive") + '</button>';
    html += '<button type="button" class="menu-item" data-menu-action="share-post" data-post-id="' + escapeHtml(postId) + '"><svg class="menu-item-icon" viewBox="0 0 24 24"><use href="#i-share"/></svg> Share</button>';
    html += '<button type="button" class="menu-item" data-menu-action="copy-post" data-post-id="' + escapeHtml(postId) + '"><svg class="menu-item-icon" viewBox="0 0 24 24"><use href="#i-copy"/></svg> Copy text</button>';
    if (isMine) html += '<button type="button" class="menu-item danger" data-menu-action="delete-post" data-post-id="' + escapeHtml(postId) + '"><svg class="menu-item-icon" viewBox="0 0 24 24"><use href="#i-trash"/></svg> Delete</button>';
    body.innerHTML = html; openModal("modal-post-menu");
  }

  function deletePost(postId, withUndo) {
    var idx = -1; for (var i = 0; i < state.posts.length; i++) if (state.posts[i].id === postId) idx = i;
    if (idx === -1) return; var backup = state.posts[idx]; state.posts.splice(idx, 1); saveState(); refreshFeeds();
    if (withUndo) showUndoToast("Post deleted", function () { state.posts.splice(idx, 0, backup); saveState(); refreshFeeds(); showToast("Post restored ✅"); });
    else showToast("Post deleted");
  }

  function editPostOpen(postId) { var p = findPost(postId); if (!p) return; activePostId = postId; $("edit-post-text").value = p.text; openModal("modal-edit-post"); }
  function editPostSave() { var p = findPost(activePostId); if (!p) return; var text = $("edit-post-text").value.trim(); if (!text) { showToast("Cannot be empty"); return; } p.text = text; saveState(); closeAllModals(); refreshFeeds(); renderProfile(); showToast("Post updated ✅"); }

  function sharePostOpen(postId) { activePostId = postId; $("share-post-link").textContent = "mysocial.app/p/" + postId; openModal("modal-share-post"); }
  function copyPostLink() { var l = $("share-post-link").textContent; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(l).then(function () { showToast("Link copied ✅"); }, function () { showToast("Link: " + l); }); else showToast("Link: " + l); }
  function quotePost() { var p = findPost(activePostId); if (!p) return; state.composerQuoted = { author: p.author, text: p.text }; closeAllModals(); location.hash = "#/create"; var ta = $("composer-text"); if (ta) { ta.value = ""; ta.focus(); } showToast("Quoting @" + p.author); }

  function openUserList(type) {
    var users = type === "followers" ? state.followers : type === "following" ? state.following : [];
    $("user-list-title").textContent = type === "followers" ? "Followers" : type === "following" ? "Following" : "Posts";
    var body = $("user-list-body");
    if (users.length === 0) { body.innerHTML = '<p class="placeholder-text" style="text-align:center;padding:20px">No users yet.</p>'; openModal("modal-user-list"); return; }
    body.innerHTML = users.map(function (h) { var isF = state.following.indexOf(h) !== -1; return '<div class="block-row" style="justify-content:space-between"><div style="display:flex;align-items:center;gap:10px"><div class="chat-avatar" style="width:36px;height:36px;font-size:14px">' + escapeHtml(h.charAt(0).toUpperCase()) + '</div><span style="font-weight:600">@' + escapeHtml(h) + '</span></div><button type="button" class="btn-follow' + (isF ? ' following' : '') + '" data-list-follow="' + escapeHtml(h) + '">' + (isF ? "Following" : "Follow") + '</button></div>'; }).join("");
    openModal("modal-user-list");
  }

  function isValidView(n) { return typeof n === "string" && Object.prototype.hasOwnProperty.call(ROUTES, n); }
  function getViewFromHash() { var h = location.hash; if (h && h.indexOf("#/") === 0) return h.slice(2); return null; }
  function renderView(name) {
    if (!isValidView(name)) { name = DEFAULT_VIEW; if (history.replaceState) history.replaceState(null, "", "#/" + name); }
    var route = ROUTES[name]; var views = document.querySelectorAll(".view");
    for (var i = 0; i < views.length; i++) views[i].classList.toggle("hidden", views[i].id !== route.viewId);
    var navItems = document.querySelectorAll(".nav-item");
    for (var j = 0; j < navItems.length; j++) { var active = navItems[j].getAttribute("data-view") === route.navView; navItems[j].classList.toggle("active", active); if (active) navItems[j].setAttribute("aria-current", "page"); else navItems[j].removeAttribute("aria-current"); }
    $("app-title").textContent = route.title; state.view = name; saveState();
    if (name === "profile") renderProfile(); if (name === "explore") renderExplore(); if (name === "home") renderHome();
    if (name === "messages") renderChatList(); if (name === "create") renderDrafts(); if (name === "reels") renderReels();
    if (name === "settings") { applySettings(); runDiagnostics(); }
    window.scrollTo(0, 0);
  }

  function maybeLockOnBoot() { if (!state.settings.pinEnabled || !state.settings.pinHash) return false; var mins = state.settings.autoLockMinutes; if (mins === 0) return true; var last = state.lastActive || 0; return (Date.now() - last) / 60000 >= mins; }

  function boot() {
    state = loadState(); bumpActivity(1); applySettings(); updateNotifBadge(); renderNotifications(); renderHome(); renderExplore(); renderProfile(); renderChatList(); renderDrafts(); renderReels(); bindDirect();
    var hv = getViewFromHash(); var initial = isValidView(hv) ? hv : (isValidView(state.view) ? state.view : DEFAULT_VIEW);
    if (location.hash !== "#/" + initial && history.replaceState) history.replaceState(null, "", "#/" + initial);
    renderView(initial);
    if (maybeLockOnBoot()) { showLockScreen("Enter PIN to unlock"); logSecurity("Auto-lock shown"); }
    runDiagnostics();
    window.__APP_BOOTED__ = true; var diag = $("diag-overlay"); if (diag) diag.classList.add("hidden");
  }

  /* ============ LONG PRESS ============ */
  function handleLongPress(el) {
    longPressTriggered = true;
    var lp = el.getAttribute("data-longpress");
    if (lp === "reaction") {
      var pid = el.getAttribute("data-post-id"); if (pid) { activePostId = pid; openModal("modal-reactions"); }
    } else if (lp === "message") {
      var mid = el.getAttribute("data-msg-id"); if (mid) openMessageActions(mid);
    }
  }

  function attachLongPress() {
    var startX = 0, startY = 0, moved = false;
    document.addEventListener("touchstart", function (e) {
      var el = byAttr(e.target, "data-longpress"); if (!el) return;
      longPressTriggered = false; moved = false;
      var t = e.touches[0]; startX = t.clientX; startY = t.clientY;
      longPressTimer = setTimeout(function () { if (!moved) handleLongPress(el); }, 500);
    }, { passive: true });
    document.addEventListener("touchmove", function (e) {
      if (!longPressTimer) return;
      var t = e.touches[0];
      if (Math.abs(t.clientX - startX) > 10 || Math.abs(t.clientY - startY) > 10) { moved = true; clearTimeout(longPressTimer); longPressTimer = null; }
    }, { passive: true });
    document.addEventListener("touchend", function () { if (longPressTimer) { clearTimeout(longPressTimer); longPressTimer = null; } });
    document.addEventListener("touchcancel", function () { if (longPressTimer) { clearTimeout(longPressTimer); longPressTimer = null; } });
    document.addEventListener("mousedown", function (e) {
      var el = byAttr(e.target, "data-longpress"); if (!el) return;
      longPressTriggered = false;
      longPressTimer = setTimeout(function () { handleLongPress(el); }, 500);
    });
    document.addEventListener("mouseup", function () { if (longPressTimer) { clearTimeout(longPressTimer); longPressTimer = null; } });
  }

  /* ============ GLOBAL CLICK ============ */
  document.addEventListener("click", function (e) {
    var target = e.target;

    if (longPressTriggered) { longPressTriggered = false; return; }

    var vi = byAttr(target, "data-view-image");
    if (vi) {
      var src = vi.getAttribute("data-view-image");
      if (src) { var img = $("image-viewer-img"); if (img) img.src = src; openModal("modal-image-viewer"); }
      return;
    }

    if (byAttr(target, "data-close-modal")) { closeAllModals(); return; }

    var pinKey = byAttr(target, "data-pin-digit"); if (pinKey) { handlePinDigit(pinKey.getAttribute("data-pin-digit")); return; }
    var pinAct = byAttr(target, "data-pin-action"); if (pinAct && pinAct.getAttribute("data-pin-action") === "del") { pinBuffer = pinBuffer.slice(0, -1); updatePinDots(); return; }

    var sw = byClass(target, "switch"); if (sw && !sw.id) { toggleSwitch(sw); return; }

    var acc = byAttr(target, "data-accent"); if (acc && acc.tagName === "BUTTON") { state.settings.accent = acc.getAttribute("data-accent"); saveState(); applySettings(); showToast("Accent updated"); return; }
    var th = byAttr(target, "data-theme"); if (th && th.tagName === "BUTTON") { state.settings.theme = th.getAttribute("data-theme"); saveState(); applySettings(); showToast("Theme updated"); return; }
    var ft = byAttr(target, "data-font"); if (ft && ft.tagName === "BUTTON") { state.settings.font = ft.getAttribute("data-font"); saveState(); applySettings(); showToast("Font updated"); return; }
    var ff = byAttr(target, "data-font-family"); if (ff && ff.tagName === "BUTTON") { state.settings.fontFamily = ff.getAttribute("data-font-family"); saveState(); applySettings(); showToast("Font family updated"); return; }
    var fw = byAttr(target, "data-font-weight"); if (fw && fw.tagName === "BUTTON") { state.settings.fontWeight = fw.getAttribute("data-font-weight"); saveState(); applySettings(); showToast("Font weight updated"); return; }
    var lh = byAttr(target, "data-line-height"); if (lh && lh.tagName === "BUTTON") { state.settings.lineHeight = lh.getAttribute("data-line-height"); saveState(); applySettings(); showToast("Line height updated"); return; }
    var rd = byAttr(target, "data-radius"); if (rd && rd.tagName === "BUTTON") { state.settings.radius = rd.getAttribute("data-radius"); saveState(); applySettings(); showToast("Radius updated"); return; }
    var dr = byAttr(target, "data-dir"); if (dr && dr.tagName === "BUTTON") { state.settings.dir = dr.getAttribute("data-dir"); saveState(); applySettings(); showToast("Direction: " + state.settings.dir.toUpperCase()); return; }
    var tf = byAttr(target, "data-time"); if (tf && tf.tagName === "BUTTON") { state.settings.timeFormat = tf.getAttribute("data-time"); saveState(); applySettings(); showToast("Time: " + state.settings.timeFormat + "h"); return; }
    var al = byAttr(target, "data-autolock"); if (al && al.tagName === "BUTTON") { state.settings.autoLockMinutes = parseInt(al.getAttribute("data-autolock"), 10) || 0; saveState(); applySettings(); showToast("Auto-lock: " + (state.settings.autoLockMinutes === 0 ? "Reload" : state.settings.autoLockMinutes + " min")); return; }
    var wm = byAttr(target, "data-who-message"); if (wm && wm.tagName === "BUTTON") { state.settings.whoMessage = wm.getAttribute("data-who-message"); saveState(); applySettings(); showToast("Message: " + state.settings.whoMessage); return; }
    var wf = byAttr(target, "data-who-follow"); if (wf && wf.tagName === "BUTTON") { state.settings.whoFollow = wf.getAttribute("data-who-follow"); saveState(); applySettings(); showToast("Follow: " + state.settings.whoFollow); return; }
    var pv = byAttr(target, "data-profile-vis"); if (pv && pv.tagName === "BUTTON") { state.settings.profileVis = pv.getAttribute("data-profile-vis"); saveState(); applySettings(); showToast("Visibility: " + state.settings.profileVis); return; }
    var vq = byAttr(target, "data-voice-quality"); if (vq && vq.tagName === "BUTTON") { state.settings.voiceQuality = vq.getAttribute("data-voice-quality"); saveState(); applySettings(); showToast("Voice quality: " + state.settings.voiceQuality); return; }

    var qt = byAttr(target, "data-quick-toggle"); if (qt) { var k = qt.getAttribute("data-quick-toggle"); if (typeof state.settings[k] === "boolean") { state.settings[k] = !state.settings[k]; saveState(); applySettings(); qt.classList.toggle("active", state.settings[k]); showToast(k + ": " + (state.settings[k] ? "ON" : "OFF")); } return; }
    var qth = byAttr(target, "data-quick-theme"); if (qth) { state.settings.theme = qth.getAttribute("data-quick-theme"); saveState(); applySettings(); showToast("Theme: " + state.settings.theme); return; }

    var re = byAttr(target, "data-reaction"); if (re && re.classList.contains("reaction-opt")) { var r = re.getAttribute("data-reaction"); if (activePostId) { toggleReaction(activePostId, r); closeAllModals(); } return; }

    var mr = byAttr(target, "data-msg-react"); if (mr) { reactToMessage(mr.getAttribute("data-msg-react")); return; }
    var ma2 = byAttr(target, "data-msg-action"); if (ma2) { handleMessageAction(ma2.getAttribute("data-msg-action")); return; }

    // Forward target
    var ft2 = byAttr(target, "data-forward-to"); if (ft2) { forwardMessageTo(ft2.getAttribute("data-forward-to")); return; }

    // Voice play
    var vp = byAttr(target, "data-voice-play"); if (vp) { playVoiceMessage(vp.getAttribute("data-voice-play")); return; }

    // Chat info wallpaper
    var wp = byAttr(target, "data-wallpaper"); if (wp) {
      if (!activeChatId) return;
      var chat = findChat(activeChatId); if (!chat) return;
      chat.wallpaper = wp.getAttribute("data-wallpaper");
      saveState(); applyChatWallpaper(chat);
      // Mark active
      var wpBtns = document.querySelectorAll("[data-wallpaper]");
      for (var wi = 0; wi < wpBtns.length; wi++) wpBtns[wi].classList.toggle("active", wpBtns[wi].getAttribute("data-wallpaper") === chat.wallpaper);
      showToast("Wallpaper updated");
      return;
    }

    // Reel actions
    var rl = byAttr(target, "data-reel-like"); if (rl) {
      var rid = rl.getAttribute("data-reel-like");
      for (var ri = 0; ri < state.reels.length; ri++) if (state.reels[ri].id === rid) {
        var reel = state.reels[ri];
        reel.liked = !reel.liked; reel.likes = (reel.likes || 0) + (reel.liked ? 1 : -1);
        if (reel.liked) bumpActivity(1);
        saveState(); renderReels(); break;
      }
      return;
    }
    var rc = byAttr(target, "data-reel-comment"); if (rc) { showToast("Reel comments coming soon"); return; }
    var rs = byAttr(target, "data-reel-share"); if (rs) {
      var rid2 = rs.getAttribute("data-reel-share");
      for (var ri2 = 0; ri2 < state.reels.length; ri2++) if (state.reels[ri2].id === rid2) {
        state.reels[ri2].shares = (state.reels[ri2].shares || 0) + 1;
        saveState(); renderReels(); showToast("Reel shared ✅"); break;
      }
      return;
    }

    var pollVote = byAttr(target, "data-poll-vote"); if (pollVote) { var pvIdx = parseInt(pollVote.getAttribute("data-poll-vote"), 10); var pvPost = pollVote.getAttribute("data-poll-post"); var pvp = findPost(pvPost); if (pvp && pvp.poll && pvp.poll.myVote === null) { pvp.poll.myVote = pvIdx; pvp.poll.options[pvIdx].votes = (pvp.poll.options[pvIdx].votes || 0) + 1; bumpActivity(1); saveState(); refreshFeeds(); showToast("Vote counted ✅"); } return; }

    if (target && target.id === "btn-poll-add-option") { var extra = $("poll-extra-options"); if (extra && extra.children.length < 2) { var inp = document.createElement("input"); inp.type = "text"; inp.className = "poll-input poll-extra-input"; inp.placeholder = "Option " + (3 + extra.children.length); inp.maxLength = 40; inp.setAttribute("dir", "auto"); extra.appendChild(inp); } return; }

    var emojiBtn = byClass(target, "emoji-btn");
    if (emojiBtn) {
      if (emojiBtn.classList.contains("chat-emoji-btn")) {
        var ta2 = $("chat-input");
        if (ta2) { ta2.value += emojiBtn.textContent; ta2.focus(); autoResizeTextarea(ta2); }
      } else {
        var ta3 = $("composer-text"); if (ta3) { ta3.value += emojiBtn.textContent; ta3.focus(); updateComposerCount(); }
      }
      return;
    }

    var rd2 = byAttr(target, "data-resume-draft"); if (rd2) { var did = rd2.getAttribute("data-resume-draft"); for (var i = 0; i < state.drafts.length; i++) if (state.drafts[i].id === did) { $("composer-text").value = state.drafts[i].text; updateComposerCount(); state.drafts.splice(i, 1); saveState(); renderDrafts(); showToast("Draft loaded"); break; } return; }
    var dd = byAttr(target, "data-delete-draft"); if (dd) { var did2 = dd.getAttribute("data-delete-draft"); state.drafts = state.drafts.filter(function (d) { return d.id !== did2; }); saveState(); renderDrafts(); showToast("Draft deleted"); return; }

    var ma = byAttr(target, "data-menu-action"); if (ma) {
      var act = ma.getAttribute("data-menu-action"); var pid = ma.getAttribute("data-post-id"); closeAllModals();
      if (act === "edit-post") editPostOpen(pid);
      else if (act === "pin-post") { var p = findPost(pid); if (p) { p.pinned = !p.pinned; saveState(); refreshFeeds(); showToast(p.pinned ? "Pinned 📌" : "Unpinned"); } }
      else if (act === "archive-post") { var p = findPost(pid); if (p) { p.archived = !p.archived; saveState(); refreshFeeds(); showToast(p.archived ? "Archived" : "Unarchived"); } }
      else if (act === "share-post") sharePostOpen(pid);
      else if (act === "copy-post") { var p = findPost(pid); if (p) { if (navigator.clipboard) navigator.clipboard.writeText(p.text); showToast("Copied"); } }
      else if (act === "delete-post") deletePost(pid, true);
      return;
    }

    var pmenu = byAttr(target, "data-post-menu"); if (pmenu) { openPostMenu(pmenu.getAttribute("data-post-menu")); return; }

    var actBtn = byAttr(target, "data-action"); if (actBtn) {
      var action = actBtn.getAttribute("data-action"); var pid = actBtn.getAttribute("data-post-id");
      if (action === "like" && pid) { var cur = findPost(pid); if (cur) toggleReaction(pid, cur.userReaction || "like"); return; }
      if (action === "save" && pid) { toggleSave(pid); return; }
      if (action === "comment" && pid) { openComments(pid); return; }
      if (action === "repeat" && pid) { toggleRepeat(pid); return; }
      if (action === "add-story") { openPrompt("New Story", "Write your story text", "Story text", "", function (txt) { txt = txt.trim(); if (!txt) return; state.stories.unshift({ id: "s" + Date.now(), user: state.profile.handle, name: state.profile.name, color: ACCENTS[state.settings.accent].accent, text: txt, seen: false, views: 0, reactions: { "❤️": 0, "🔥": 0, "😂": 0, "👏": 0 } }); bumpActivity(1); saveState(); renderStories(); showToast("Story added ✅"); }); return; }
      if (action === "add-highlight") { openPrompt("New Highlight", "Name this highlight", "Name", "", function (name) { name = name.trim(); if (!name) return; state.highlights.unshift({ id: "h" + Date.now(), name: name, cover: ACCENTS[state.settings.accent].accent, text: name }); saveState(); renderHighlights(); showToast("Highlight created ✅"); }); return; }
    }

    var stIdx = byAttr(target, "data-story-index"); if (stIdx) { openStory(parseInt(stIdx.getAttribute("data-story-index"), 10)); return; }

    var hl = byAttr(target, "data-highlight-id"); if (hl) { showToast("Highlight viewer coming soon"); return; }

    var sr = byAttr(target, "data-story-react"); if (sr) { var emoji = sr.getAttribute("data-story-react"); var s = state.stories[storyIndex]; if (s) { if (!s.reactions) s.reactions = {}; s.reactions[emoji] = (s.reactions[emoji] || 0) + 1; saveState(); bumpActivity(1); showToast("Reacted " + emoji); } return; }

    var cl = byAttr(target, "data-comment-like"); if (cl) { var r = findComment(cl.getAttribute("data-comment-like")); if (r && !r.isReply) { r.comment.liked = !r.comment.liked; r.comment.likes = (r.comment.likes || 0) + (r.comment.liked ? 1 : -1); saveState(); renderCommentsList(); } return; }
    var cr = byAttr(target, "data-comment-reply"); if (cr) { replyToComment = cr.getAttribute("data-comment-reply"); var rb = $("reply-bar"); if (rb) { rb.classList.remove("hidden"); $("reply-to-label").textContent = "Replying to comment"; } $("comment-input").focus(); return; }
    var cd = byAttr(target, "data-comment-delete"); if (cd) { var cid2 = cd.getAttribute("data-comment-delete"); var arr = state.comments[activePostId] || []; state.comments[activePostId] = arr.filter(function (c) { return c.id !== cid2; }); var p = findPost(activePostId); if (p) p.comments = Math.max(0, (p.comments || 0) - 1); saveState(); renderCommentsList(); refreshFeeds(); showToast("Comment deleted"); return; }

    var fol = byAttr(target, "data-follow"); if (fol) { var h = fol.getAttribute("data-follow"); if (state.following.indexOf(h) === -1) { state.following.push(h); addNotification("follow", "Following @" + h, "You started following @" + h); showToast("Following @" + h); } else { state.following = state.following.filter(function (x) { return x !== h; }); showToast("Unfollowed @" + h); } saveState(); renderExplore(); renderProfile(); return; }
    var lf = byAttr(target, "data-list-follow"); if (lf) { var h2 = lf.getAttribute("data-list-follow"); if (state.following.indexOf(h2) === -1) { state.following.push(h2); showToast("Following @" + h2); } else { state.following = state.following.filter(function (x) { return x !== h2; }); showToast("Unfollowed @" + h2); } saveState(); renderProfile(); lf.textContent = lf.textContent === "Following" ? "Follow" : "Following"; lf.classList.toggle("following"); return; }

    var ptab = byAttr(target, "data-tab"); if (ptab) { currentProfileTab = ptab.getAttribute("data-tab"); var tabs = document.querySelectorAll(".profile-tab"); for (var i2 = 0; i2 < tabs.length; i2++) tabs[i2].classList.toggle("active", tabs[i2].getAttribute("data-tab") === currentProfileTab); renderProfileTab(); return; }

    var ol = byAttr(target, "data-open-list"); if (ol) { var t = ol.getAttribute("data-open-list"); if (t === "posts") { currentProfileTab = "posts"; var tabs2 = document.querySelectorAll(".profile-tab"); for (var i3 = 0; i3 < tabs2.length; i3++) tabs2[i3].classList.toggle("active", tabs2[i3].getAttribute("data-tab") === "posts"); renderProfileTab(); } else openUserList(t); return; }

    var mood = byAttr(target, "data-mood"); if (mood) { var moods = document.querySelectorAll(".mood-btn"); for (var m2 = 0; m2 < moods.length; m2++) moods[m2].classList.remove("active"); mood.classList.add("active"); return; }

    var chip = byAttr(target, "data-tag"); if (chip) { var tag = chip.getAttribute("data-tag"); exploreTag = (exploreTag === tag) ? null : tag; var chips = document.querySelectorAll(".tag-chip"); for (var c2 = 0; c2 < chips.length; c2++) chips[c2].classList.toggle("active", chips[c2].getAttribute("data-tag") === exploreTag); renderExplore(); return; }
    var tt = byAttr(target, "data-trending-tag"); if (tt) { var ttag = tt.getAttribute("data-trending-tag"); exploreTag = ttag; var inp = $("explore-search"); if (inp) inp.value = "#" + ttag; renderExplore(); return; }

    var sc = byAttr(target, "data-search-clear"); if (sc) { state.searchHistory = []; saveState(); renderExplore(); showToast("History cleared"); return; }

    var heat = byAttr(target, "data-heat"); if (heat) { showToast(heat.getAttribute("data-heat") + " · " + heat.getAttribute("data-count") + " actions"); return; }

    var chatItem = byAttr(target, "data-chat-id"); if (chatItem) { openChat(chatItem.getAttribute("data-chat-id")); return; }

    var ub = byAttr(target, "data-unblock"); if (ub) { unblockUser(ub.getAttribute("data-unblock")); return; }
    var uw = byAttr(target, "data-unblock-word"); if (uw) { removeBlockedWord(uw.getAttribute("data-unblock-word")); return; }

    var toastEl = byAttr(target, "data-toast"); if (toastEl) { showToast(toastEl.getAttribute("data-toast")); return; }
  });

  function updateComposerCount() {
    var ta = $("composer-text"); if (!ta) return;
    var len = ta.value.length; var cnt = $("composer-count");
    if (cnt) { cnt.textContent = len + " / 280"; cnt.classList.toggle("over", len > 280); }
  }

  function autoResizeTextarea(el) {
    if (!el) return;
    el.style.height = "auto";
    var newH = Math.min(el.scrollHeight, 96);
    el.style.height = newH + "px";
  }

  function checkHashtag() {
    var ta = $("composer-text"); if (!ta) return;
    var val = ta.value, pos = ta.selectionStart, before = val.slice(0, pos);
    var match = before.match(/#(\w*)$/); var sug = $("hashtag-suggest"); if (!sug) return;
    if (match) {
      var q = match[1].toLowerCase();
      var matches = ALL_HASHTAGS.filter(function (h) { return h.indexOf(q) === 0; }).slice(0, 5);
      if (matches.length > 0) { sug.classList.remove("hidden"); sug.innerHTML = matches.map(function (h) { return '<div class="hashtag-suggest-item" data-hashtag="' + escapeHtml(h) + '">#' + escapeHtml(h) + '</div>'; }).join(""); }
      else sug.classList.add("hidden");
    } else sug.classList.add("hidden");
  }

  function bindDirect() {
    var eyeBtn = $("btn-eye-profile"); if (eyeBtn) eyeBtn.addEventListener("click", function () { location.hash = "#/profile"; showToast("Profile"); });
    var quickBtn = $("btn-quick-settings"); if (quickBtn) quickBtn.addEventListener("click", function () { openModal("modal-quick-settings"); syncQuickTiles(); });
    var notifBtn = $("btn-notifications"); if (notifBtn) notifBtn.addEventListener("click", function () { renderNotifications(); openModal("modal-notifications"); });
    var markBtn = $("btn-mark-read"); if (markBtn) markBtn.addEventListener("click", markAllRead);

    var publishBtn = $("btn-publish-post"); if (publishBtn) publishBtn.addEventListener("click", publishPost);
    var saveDraftBtn = $("btn-save-draft"); if (saveDraftBtn) saveDraftBtn.addEventListener("click", saveDraft);
    var compText = $("composer-text"); if (compText) compText.addEventListener("input", function () { updateComposerCount(); checkHashtag(); });
    var addPollBtn = $("btn-add-poll"); if (addPollBtn) addPollBtn.addEventListener("click", function () { var pb = $("poll-builder"); pb.classList.toggle("hidden"); addPollBtn.classList.toggle("active"); });
    var addEmojiBtn = $("btn-add-emoji"); if (addEmojiBtn) addEmojiBtn.addEventListener("click", function () { var ep = $("emoji-picker"); ep.classList.toggle("hidden"); addEmojiBtn.classList.toggle("active"); });
    var schedBtn = $("btn-schedule-post"); if (schedBtn) schedBtn.addEventListener("click", function () { var sp = $("schedule-panel"); sp.classList.toggle("hidden"); schedBtn.classList.toggle("active"); });

    document.addEventListener("click", function (e) {
      var sh = byAttr(e.target, "data-hashtag"); if (!sh) return;
      var ta = $("composer-text"); if (!ta) return;
      var val = ta.value, pos = ta.selectionStart, before = val.slice(0, pos);
      var m = before.match(/#(\w*)$/);
      if (m) { var tag = sh.getAttribute("data-hashtag"); ta.value = before.slice(0, pos - m[0].length) + "#" + tag + " " + val.slice(pos); ta.focus(); ta.selectionStart = ta.selectionEnd = ta.value.length; updateComposerCount(); var sug = $("hashtag-suggest"); if (sug) sug.classList.add("hidden"); }
    });

    var editBtn = $("btn-edit-profile"); if (editBtn) editBtn.addEventListener("click", openEditProfile);
    var sEdit = $("s-edit-profile"); if (sEdit) sEdit.addEventListener("click", openEditProfile);
    var saveProf = $("btn-save-profile"); if (saveProf) saveProf.addEventListener("click", saveProfile);
    var shareBtn = $("btn-share-profile"); if (shareBtn) shareBtn.addEventListener("click", openShare);
    var copyBtn = $("btn-copy-link"); if (copyBtn) copyBtn.addEventListener("click", copyShareLink);
    var qrBtn = $("btn-qr-profile"); if (qrBtn) qrBtn.addEventListener("click", openQR);

    var confirmYes = $("btn-confirm-yes"); if (confirmYes) confirmYes.addEventListener("click", runConfirmYes);
    var promptOk = $("btn-prompt-ok"); if (promptOk) promptOk.addEventListener("click", runPromptOk);

    var addCommentBtn = $("btn-add-comment"); if (addCommentBtn) addCommentBtn.addEventListener("click", addComment);
    var cancelReplyBtn = $("btn-cancel-reply"); if (cancelReplyBtn) cancelReplyBtn.addEventListener("click", function () { replyToComment = null; $("reply-bar").classList.add("hidden"); });

    // Chat bindings
    var sendChatBtn = $("btn-send-chat"); if (sendChatBtn) sendChatBtn.addEventListener("click", sendChat);
    var chatInput = $("chat-input"); if (chatInput) {
      chatInput.addEventListener("input", function () { autoResizeTextarea(chatInput); });
      chatInput.addEventListener("keydown", function (e) {
        if (e.key === "Enter" && !e.shiftKey && state.settings.enterSends) { e.preventDefault(); sendChat(); }
        else if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); sendChat(); }
      });
    }
    var chatMenuBtn = $("btn-chat-menu"); if (chatMenuBtn) chatMenuBtn.addEventListener("click", openChatMenu);
    var chatInfoBtn = $("chat-header-info"); if (chatInfoBtn) chatInfoBtn.addEventListener("click", openChatInfo);
    var chatSearchBtn = $("btn-chat-search"); if (chatSearchBtn) chatSearchBtn.addEventListener("click", openChatSearch);
    var chatSearchInput = $("chat-search-input"); if (chatSearchInput) chatSearchInput.addEventListener("input", applyChatSearch);
    var chatSearchClose = $("btn-chat-search-close"); if (chatSearchClose) chatSearchClose.addEventListener("click", function () { $("chat-search-bar").classList.add("hidden"); chatSearchQuery = ""; renderChatMessages(); });

    // Chat info bindings
    var infoMediaBtn = $("btn-chat-info-media"); if (infoMediaBtn) infoMediaBtn.addEventListener("click", openSharedMedia);
    var infoStarredBtn = $("btn-chat-info-starred"); if (infoStarredBtn) infoStarredBtn.addEventListener("click", openStarred);
    var infoDeleteBtn = $("btn-chat-info-delete"); if (infoDeleteBtn) infoDeleteBtn.addEventListener("click", function () {
      openConfirm("Delete chat?", "Cannot be undone.", function () {
        state.chats = state.chats.filter(function (c) { return c.id !== activeChatId; });
        activeChatId = null; saveState(); renderChatList(); closeAllModals(); showToast("Chat deleted");
      });
    });
    var muteSwitch = $("switch-chat-mute"); if (muteSwitch) muteSwitch.addEventListener("click", function () {
      var chat = findChat(activeChatId); if (!chat) return;
      chat.muted = !chat.muted; saveState(); renderChatList();
      muteSwitch.setAttribute("aria-checked", String(chat.muted)); showToast(chat.muted ? "Muted 🔇" : "Unmuted");
    });
    var pinSwitch = $("switch-chat-pin"); if (pinSwitch) pinSwitch.addEventListener("click", function () {
      var chat = findChat(activeChatId); if (!chat) return;
      chat.pinned = !chat.pinned; saveState(); renderChatList();
      pinSwitch.setAttribute("aria-checked", String(chat.pinned)); showToast(chat.pinned ? "Pinned 📌" : "Unpinned");
    });

    // Chat attach menu
    var attachBtn = $("btn-chat-attach"); if (attachBtn) attachBtn.addEventListener("click", function () { $("chat-attach-menu").classList.toggle("hidden"); $("chat-emoji-row").classList.add("hidden"); });
    var chatEmojiBtn = $("btn-chat-emoji"); if (chatEmojiBtn) chatEmojiBtn.addEventListener("click", function () { $("chat-emoji-row").classList.toggle("hidden"); $("chat-attach-menu").classList.add("hidden"); });
    var pickImageBtn = $("btn-pick-image"); if (pickImageBtn) pickImageBtn.addEventListener("click", function () { $("chat-attach-menu").classList.add("hidden"); $("chat-image-input").click(); });
    var pickVideoBtn = $("btn-pick-video"); if (pickVideoBtn) pickVideoBtn.addEventListener("click", function () { $("chat-attach-menu").classList.add("hidden"); $("chat-video-input").click(); });
    var pickFileBtn = $("btn-pick-file"); if (pickFileBtn) pickFileBtn.addEventListener("click", function () { $("chat-attach-menu").classList.add("hidden"); $("chat-file-input").click(); });
    var pickVoiceBtn = $("btn-pick-voice"); if (pickVoiceBtn) pickVoiceBtn.addEventListener("click", function () { $("chat-attach-menu").classList.add("hidden"); openVoiceRecorder(); });

    var imageInput = $("chat-image-input"); if (imageInput) imageInput.addEventListener("change", function (e) { if (e.target.files && e.target.files[0]) { resizeImageAndSend(e.target.files[0]); e.target.value = ""; } });
    var videoInput = $("chat-video-input"); if (videoInput) videoInput.addEventListener("change", function (e) { if (e.target.files && e.target.files[0]) { sendVideo(e.target.files[0]); e.target.value = ""; } });
    var fileInput = $("chat-file-input"); if (fileInput) fileInput.addEventListener("change", function (e) { if (e.target.files && e.target.files[0]) { sendFile(e.target.files[0]); e.target.value = ""; } });
    var reelInput = $("reel-video-input"); if (reelInput) reelInput.addEventListener("change", function (e) { if (e.target.files && e.target.files[0]) { addReelWithVideo(e.target.files[0]); e.target.value = ""; } });

    var cancelChatReply = $("btn-cancel-chat-reply"); if (cancelChatReply) cancelChatReply.addEventListener("click", function () { chatReplyTo = null; $("chat-reply-banner").classList.add("hidden"); });

    // Voice recorder
    var voiceStart = $("btn-voice-start"); if (voiceStart) voiceStart.addEventListener("click", startVoiceRecording);
    var voiceStop = $("btn-voice-stop"); if (voiceStop) voiceStop.addEventListener("click", stopVoiceRecording);

    // Reels
    var addReelBtn = $("btn-add-reel"); if (addReelBtn) addReelBtn.addEventListener("click", createReel);
    var storyHlBtn = $("btn-story-highlight"); if (storyHlBtn) storyHlBtn.addEventListener("click", saveStoryToHighlights);

    // Settings
    var sPin = $("s-change-pin"); if (sPin) sPin.addEventListener("click", setupPinFlow);
    var sLockNow = $("s-lock-now"); if (sLockNow) sLockNow.addEventListener("click", lockNow);
    var sBlocked = $("s-blocked"); if (sBlocked) sBlocked.addEventListener("click", function () { renderBlockedList(); openModal("modal-blocked"); });
    var addBlockBtn = $("btn-add-block"); if (addBlockBtn) addBlockBtn.addEventListener("click", addBlockedUser);
    var sBlockedW = $("s-blocked-words"); if (sBlockedW) sBlockedW.addEventListener("click", function () { renderBlockedWordsList(); openModal("modal-blocked-words"); });
    var addWordBtn = $("btn-add-word"); if (addWordBtn) addWordBtn.addEventListener("click", addBlockedWord);
    var sSecLog = $("s-security-log"); if (sSecLog) sSecLog.addEventListener("click", function () { renderSecurityLog(); openModal("modal-security-log"); });
    var sExport = $("s-export-data"); if (sExport) sExport.addEventListener("click", exportData);
    var copyExp = $("btn-copy-export"); if (copyExp) copyExp.addEventListener("click", copyExport);
    var sImport = $("s-import-data"); if (sImport) sImport.addEventListener("click", openImport);
    var doImp = $("btn-do-import"); if (doImp) doImp.addEventListener("click", doImport);
    var sReset = $("s-reset-demo"); if (sReset) sReset.addEventListener("click", resetDemoData);
    var sClearCache = $("s-clear-cache"); if (sClearCache) sClearCache.addEventListener("click", clearCacheAndSearch);
    var clearBtn = $("s-clear-data"); if (clearBtn) clearBtn.addEventListener("click", clearLocalData);
    var runTestBtn = $("s-run-test"); if (runTestBtn) runTestBtn.addEventListener("click", function () { runDiagnostics(); showToast("Self test ran"); });

    var searchInput = $("explore-search"); if (searchInput) searchInput.addEventListener("input", renderExplore);
    if (searchInput) searchInput.addEventListener("keydown", function (e) {
      if (e.key === "Enter") { var q = searchInput.value.trim(); if (q) { state.searchHistory = [q].concat(state.searchHistory.filter(function (h) { return h !== q; })).slice(0, 5); saveState(); } searchInput.blur(); }
    });

    var settingsSearch = $("settings-search"); if (settingsSearch) settingsSearch.addEventListener("input", function () { filterSettings(settingsSearch.value); });
    var settingsClear = $("settings-search-clear"); if (settingsClear) settingsClear.addEventListener("click", function () { settingsSearch.value = ""; filterSettings(""); });

    var editPostSaveBtn = $("btn-save-edit-post"); if (editPostSaveBtn) editPostSaveBtn.addEventListener("click", editPostSave);
    var copyPostLinkBtn = $("btn-copy-post-link"); if (copyPostLinkBtn) copyPostLinkBtn.addEventListener("click", copyPostLink);
    var quoteBtn = $("btn-quote-post"); if (quoteBtn) quoteBtn.addEventListener("click", quotePost);

    var inputCover = $("input-cover"); if (inputCover) inputCover.addEventListener("input", function () { $("input-cover-text").textContent = inputCover.value; });

    // Re-open chat menu action
    document.addEventListener("click", function (e) {
      var ca = byAttr(e.target, "data-chat-action"); if (!ca) return;
      handleChatAction(ca.getAttribute("data-chat-action"));
    });
  }

  function syncQuickTiles() {
    var tiles = document.querySelectorAll("[data-quick-toggle]");
    for (var i = 0; i < tiles.length; i++) { var k = tiles[i].getAttribute("data-quick-toggle"); tiles[i].classList.toggle("active", !!state.settings[k]); }
    var thbtns = document.querySelectorAll("[data-quick-theme]");
    for (var j = 0; j < thbtns.length; j++) thbtns[j].classList.toggle("active", thbtns[j].getAttribute("data-quick-theme") === state.settings.theme);
  }

  window.addEventListener("hashchange", function () { var hv = getViewFromHash(); renderView(isValidView(hv) ? hv : DEFAULT_VIEW); });
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) saveState();
    else if (state && state.settings.pinEnabled && state.settings.pinHash && state.settings.autoLockMinutes > 0) {
      var elapsed = (Date.now() - (state.lastActive || 0)) / 60000;
      if (elapsed >= state.settings.autoLockMinutes) showLockScreen("Auto-locked");
    }
  });

  // Viewport fix
  (function () {
    function updateVvh() {
      var h = (window.visualViewport ? window.visualViewport.height : window.innerHeight);
      if (h && h > 100) document.documentElement.style.setProperty("--vvh", h + "px");
    }
    window.addEventListener("resize", updateVvh);
    window.addEventListener("orientationchange", function () { setTimeout(updateVvh, 200); });
    if (window.visualViewport) { window.visualViewport.addEventListener("resize", updateVvh); window.visualViewport.addEventListener("scroll", updateVvh); }
    updateVvh();
  })();

  attachLongPress();

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();