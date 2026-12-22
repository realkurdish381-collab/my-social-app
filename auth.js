/* ===================================
   My Social App — Real Auth (v0.8)
   =================================== */

(function () {
  "use strict";

  window.__AUTH_LOADED__ = true;

  // ===================================
  // ⚠️ لەم دوو دێڕەدا زانیارییەکانی خۆت دابنێ:
  // ===================================
  var SUPABASE_URL = "https://qfnsnrsebfbrncdesbzx.supabase.co";
  var SUPABASE_KEY = "sb_publishable_y92EaP184DlfleQI3Avg8g_Z9I3xz9U";

  if (!window.supabase) {
    console.error("Supabase SDK not loaded");
    return;
  }

  if (SUPABASE_KEY.indexOf("PASTE_") === 0) {
    setTimeout(function () {
      var ov = document.createElement("div");
      ov.style.cssText = "position:fixed;inset:0;z-index:99999;background:#0f1419;color:#fff;display:flex;align-items:center;justify-content:center;padding:24px;text-align:center;font-family:sans-serif;line-height:1.7";
      ov.innerHTML = "<div><h2 style='color:#f4212e;margin-bottom:10px'>⚠️ کلیلەکە دانەنراوە</h2><p>فایلی <b>auth.js</b> بکەرەوە و شوێنی <code>PASTE_YOUR_PUBLISHABLE_KEY_HERE</code> کلیلەکەی خۆت دابنێ (ئەوەی بە <code>sb_publis...</code> دەست پێدەکات).</p></div>";
      document.body.appendChild(ov);
    }, 300);
    return;
  }

  var sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
  window.__sb = sb;

  var currentUser = null;
  var authOverlay = null;

  function buildAuthUI() {
    var ov = document.createElement("div");
    ov.id = "auth-overlay";
    ov.style.cssText = "position:fixed;inset:0;z-index:9000;background:#0f1419;display:flex;align-items:center;justify-content:center;padding:20px;overflow-y:auto;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif";

    ov.innerHTML =
      '<div style="width:100%;max-width:380px;background:#16181c;border:1px solid #2f3336;border-radius:20px;padding:24px 20px;box-shadow:0 12px 32px rgba(0,0,0,0.5)">' +
        '<div style="width:72px;height:72px;border-radius:20px;background:linear-gradient(135deg,#1d9bf0,#bc1888);display:flex;align-items:center;justify-content:center;color:#fff;font-size:34px;font-weight:900;margin:0 auto 14px">S</div>' +
        '<div style="text-align:center;font-size:22px;font-weight:800;color:#e7e9ea;margin-bottom:6px">My Social App</div>' +
        '<div style="text-align:center;font-size:13px;color:#7b8794;margin-bottom:18px">بەخێربێی! ئەکاونتێک دروست بکە یان بچۆ ژوورەوە</div>' +
        '<div style="display:flex;background:#1e2228;border-radius:9999px;padding:4px;margin-bottom:18px">' +
          '<button type="button" id="auth-tab-login" style="flex:1;padding:9px 10px;border-radius:9999px;font-size:13px;font-weight:700;background:#1d9bf0;color:#fff;border:none;cursor:pointer">چوونەژوورەوە</button>' +
          '<button type="button" id="auth-tab-signup" style="flex:1;padding:9px 10px;border-radius:9999px;font-size:13px;font-weight:700;background:transparent;color:#7b8794;border:none;cursor:pointer">دروستکردنی ئەکاونت</button>' +
        '</div>' +
        '<div id="auth-msg"></div>' +
        '<div id="auth-login-fields">' +
          '<div style="display:flex;flex-direction:column;gap:6px;margin-bottom:12px"><label style="font-size:11px;font-weight:700;color:#7b8794;text-transform:uppercase">Email</label><input type="email" id="auth-email" autocomplete="email" placeholder="you@example.com" style="background:#1e2228;border:1px solid #2f3336;border-radius:10px;padding:12px 14px;font-size:16px;color:#e7e9ea;width:100%;box-sizing:border-box" /></div>' +
          '<div style="display:flex;flex-direction:column;gap:6px;margin-bottom:12px"><label style="font-size:11px;font-weight:700;color:#7b8794;text-transform:uppercase">Password</label><input type="password" id="auth-pass" autocomplete="current-password" placeholder="••••••••" style="background:#1e2228;border:1px solid #2f3336;border-radius:10px;padding:12px 14px;font-size:16px;color:#e7e9ea;width:100%;box-sizing:border-box" /></div>' +
          '<button type="button" id="auth-btn-login" style="width:100%;padding:13px;border-radius:12px;background:#1d9bf0;color:#fff;font-size:15px;font-weight:700;border:none;cursor:pointer;margin-top:6px;box-shadow:0 4px 16px rgba(29,155,240,0.35)">چوونەژوورەوە</button>' +
        '</div>' +
        '<div id="auth-signup-fields" style="display:none">' +
          '<div style="display:flex;flex-direction:column;gap:6px;margin-bottom:12px"><label style="font-size:11px;font-weight:700;color:#7b8794;text-transform:uppercase">Display Name</label><input type="text" id="auth-name" maxlength="40" placeholder="Ahmad" style="background:#1e2228;border:1px solid #2f3336;border-radius:10px;padding:12px 14px;font-size:16px;color:#e7e9ea;width:100%;box-sizing:border-box" /></div>' +
          '<div style="display:flex;flex-direction:column;gap:6px;margin-bottom:12px"><label style="font-size:11px;font-weight:700;color:#7b8794;text-transform:uppercase">Username</label><input type="text" id="auth-username" maxlength="20" placeholder="ahmad (بێ @)" style="background:#1e2228;border:1px solid #2f3336;border-radius:10px;padding:12px 14px;font-size:16px;color:#e7e9ea;width:100%;box-sizing:border-box" /></div>' +
          '<div style="display:flex;flex-direction:column;gap:6px;margin-bottom:12px"><label style="font-size:11px;font-weight:700;color:#7b8794;text-transform:uppercase">Email</label><input type="email" id="auth-email2" autocomplete="email" placeholder="you@example.com" style="background:#1e2228;border:1px solid #2f3336;border-radius:10px;padding:12px 14px;font-size:16px;color:#e7e9ea;width:100%;box-sizing:border-box" /></div>' +
          '<div style="display:flex;flex-direction:column;gap:6px;margin-bottom:12px"><label style="font-size:11px;font-weight:700;color:#7b8794;text-transform:uppercase">Password (min 6)</label><input type="password" id="auth-pass2" autocomplete="new-password" placeholder="••••••••" style="background:#1e2228;border:1px solid #2f3336;border-radius:10px;padding:12px 14px;font-size:16px;color:#e7e9ea;width:100%;box-sizing:border-box" /></div>' +
          '<button type="button" id="auth-btn-signup" style="width:100%;padding:13px;border-radius:12px;background:#1d9bf0;color:#fff;font-size:15px;font-weight:700;border:none;cursor:pointer;margin-top:6px;box-shadow:0 4px 16px rgba(29,155,240,0.35)">دروستکردنی ئەکاونت</button>' +
        '</div>' +
        '<p style="font-size:11px;color:#7b8794;text-align:center;margin-top:14px;line-height:1.6">بە دروستکردنی ئەکاونت، تۆ ڕازی دەبیت بە پاراستنی داتاکەت لەسەر سێرڤەری Supabase.</p>' +
      '</div>';

    document.body.appendChild(ov);
    authOverlay = ov;

    document.getElementById("auth-tab-login").addEventListener("click", function () {
      this.style.background = "#1d9bf0"; this.style.color = "#fff";
      document.getElementById("auth-tab-signup").style.background = "transparent";
      document.getElementById("auth-tab-signup").style.color = "#7b8794";
      document.getElementById("auth-login-fields").style.display = "block";
      document.getElementById("auth-signup-fields").style.display = "none";
      document.getElementById("auth-msg").innerHTML = "";
    });
    document.getElementById("auth-tab-signup").addEventListener("click", function () {
      this.style.background = "#1d9bf0"; this.style.color = "#fff";
      document.getElementById("auth-tab-login").style.background = "transparent";
      document.getElementById("auth-tab-login").style.color = "#7b8794";
      document.getElementById("auth-login-fields").style.display = "none";
      document.getElementById("auth-signup-fields").style.display = "block";
      document.getElementById("auth-msg").innerHTML = "";
    });

    document.getElementById("auth-btn-login").addEventListener("click", doLogin);
    document.getElementById("auth-btn-signup").addEventListener("click", doSignup);
    document.getElementById("auth-pass").addEventListener("keydown", function (e) { if (e.key === "Enter") doLogin(); });
    document.getElementById("auth-pass2").addEventListener("keydown", function (e) { if (e.key === "Enter") doSignup(); });
  }

  function showMsg(text, isError) {
    var el = document.getElementById("auth-msg");
    if (!el) return;
    var color = isError ? "#f4212e" : "#22c55e";
    var bg = isError ? "rgba(244,33,46,0.12)" : "rgba(34,197,94,0.12)";
    el.innerHTML = '<div style="background:' + bg + ';border:1px solid ' + color + ';color:' + color + ';padding:10px;border-radius:10px;font-size:13px;margin-bottom:12px;text-align:center">' + text + '</div>';
  }

  function setBtnLoading(btnId, loading, orig) {
    var b = document.getElementById(btnId);
    if (!b) return;
    b.disabled = loading;
    b.textContent = loading ? "تکایە چاوەڕێ بکە..." : orig;
  }

  function doSignup() {
    var name = (document.getElementById("auth-name").value || "").trim();
    var username = (document.getElementById("auth-username").value || "").trim().replace(/^@/, "").toLowerCase().replace(/\s+/g, "");
    var email = (document.getElementById("auth-email2").value || "").trim();
    var pass = document.getElementById("auth-pass2").value || "";

    if (!name) { showMsg("تکایە ناوی پیشاندان بنووسە", true); return; }
    if (!username || !/^[a-z0-9_]{3,20}$/.test(username)) { showMsg("Username دەبێت ٣-٢٠ پیت بێت (تەنها پیت و ژمارە و _)", true); return; }
    if (!email || email.indexOf("@") === -1) { showMsg("Email ی ڕاست بنووسە", true); return; }
    if (pass.length < 6) { showMsg("Password دەبێت لانیکەم ٦ پیت بێت", true); return; }

    setBtnLoading("auth-btn-signup", true, "دروستکردنی ئەکاونت");
    showMsg("تکایە چاوەڕێ بکە...", false);

    sb.from("profiles").select("id").eq("username", username).maybeSingle().then(function (chk) {
      if (chk.data) {
        setBtnLoading("auth-btn-signup", false, "دروستکردنی ئەکاونت");
        showMsg("ئەم username ە پێشتر بەکارهاتووە. یەکێکی تر هەڵبژێرە.", true);
        return;
      }

      sb.auth.signUp({
        email: email, password: pass,
        options: { data: { username: username, display_name: name } }
      }).then(function (res) {
        if (res.error) {
          setBtnLoading("auth-btn-signup", false, "دروستکردنی ئەکاونت");
          showMsg("هەڵە: " + res.error.message, true);
          return;
        }
        if (res.data && res.data.user && res.data.session) {
          showMsg("ئەکاونت دروستکرا! دەچیتە ژوورەوە...", false);
          setTimeout(function () { onAuthSuccess(res.data.user); }, 800);
        } else if (res.data && res.data.user) {
          setBtnLoading("auth-btn-signup", false, "دروستکردنی ئەکاونت");
          showMsg("ئەکاونت دروستکرا! بچۆ بۆ email ەکەت و پشتڕاستی بکەرەوە، پاشان بچۆ ژوورەوە.", false);
        }
      }).catch(function (err) {
        setBtnLoading("auth-btn-signup", false, "دروستکردنی ئەکاونت");
        showMsg("کێشەی تۆڕ: " + (err.message || "هەڵە"), true);
      });
    }).catch(function () {
      setBtnLoading("auth-btn-signup", false, "دروستکردنی ئەکاونت");
      showMsg("کێشەی تۆڕ. تکایە دووبارە هەوڵ بدە.", true);
    });
  }

  function doLogin() {
    var email = (document.getElementById("auth-email").value || "").trim();
    var pass = document.getElementById("auth-pass").value || "";
    if (!email || !pass) { showMsg("Email و Password پێویستن", true); return; }

    setBtnLoading("auth-btn-login", true, "چوونەژوورەوە");
    showMsg("تکایە چاوەڕێ بکە...", false);

    sb.auth.signInWithPassword({ email: email, password: pass }).then(function (res) {
      setBtnLoading("auth-btn-login", false, "چوونەژوورەوە");
      if (res.error) { showMsg("هەڵە: " + res.error.message, true); return; }
      if (res.data && res.data.user) { onAuthSuccess(res.data.user); }
    }).catch(function (err) {
      setBtnLoading("auth-btn-login", false, "چوونەژوورەوە");
      showMsg("کێشەی تۆڕ: " + (err.message || "هەڵە"), true);
    });
  }

  function onAuthSuccess(user) {
    currentUser = user;
    window.__authUser = user;
    var attempts = 0;
    function tryFetch() {
      attempts++;
      sb.from("profiles").select("*").eq("id", user.id).single().then(function (res) {
        if (!res.data) {
          if (attempts < 6) { setTimeout(tryFetch, 700); return; }
          writeFallbackProfile(user);
          hideAuth(); bootApp(); return;
        }
        writeRealProfile(res.data, user);
        hideAuth(); bootApp();
      }).catch(function () {
        if (attempts < 6) setTimeout(tryFetch, 700);
        else { writeFallbackProfile(user); hideAuth(); bootApp(); }
      });
    }
    tryFetch();
  }

  function writeFallbackProfile(user) {
    var p = {
      display_name: user.email ? user.email.split("@")[0] : "User",
      username: (user.user_metadata && user.user_metadata.username) || ("user_" + user.id.substr(0, 6)),
      bio: "", avatar_color: "#1d9bf0", cover_color: "#1d9bf0",
      verified: false, followers_count: 0, following_count: 0
    };
    saveProfileToLocalStorage(p, user);
  }
  function writeRealProfile(p, user) { saveProfileToLocalStorage(p, user); }

  function saveProfileToLocalStorage(p, user) {
    try {
      var key = "my-social-app:state:v8";
      var raw = localStorage.getItem(key);
      var st = null;
      try { st = raw ? JSON.parse(raw) : null; } catch (e) { st = null; }

      if (!st || st.ownerId !== user.id) {
        st = {
          version: 8, ownerId: user.id, view: "home",
          profile: {}, settings: {},
          posts: [], stories: [], highlights: [], reels: [],
          chats: [], comments: {}, notifications: [],
          suggestedUsers: [], following: [], followers: [], closeFriends: [],
          blockedUsers: [], blockedWords: ["badword", "spam", "scam"],
          drafts: [], activity: {}, searchHistory: [], securityLog: [],
          lastActive: Date.now()
        };
      }

      st.profile = {
        name: p.display_name || "User",
        handle: p.username || "user",
        bio: p.bio || "",
        avatarColor: p.avatar_color || "#1d9bf0",
        coverColor: p.cover_color || "#1d9bf0",
        verified: !!p.verified,
        followers: p.followers_count || 0,
        following: p.following_count || 0
      };
      localStorage.setItem(key, JSON.stringify(st));
    } catch (e) { console.error("saveProfileToLocalStorage error", e); }
  }

  function hideAuth() { if (authOverlay) authOverlay.style.display = "none"; }
  function showAuth() { if (authOverlay) authOverlay.style.display = "flex"; }
  function bootApp() { if (window.__appBootAfterAuth) window.__appBootAfterAuth(); }

  window.__doLogout = function () {
    if (!window.confirm("دڵنیایی لە چوونەدەرەوە؟")) return;
    sb.auth.signOut().then(function () {
      window.__authUser = null;
      try { localStorage.removeItem("my-social-app:state:v8"); } catch (e) {}
      location.reload();
    });
  };

  document.addEventListener("click", function (e) {
    var cur = e.target;
    while (cur && cur !== document && cur.nodeType === 1) {
      if (cur.id === "s-logout") { window.__doLogout(); return; }
      cur = cur.parentNode;
    }
  });

  document.addEventListener("click", function (e) {
    if (!e.target || e.target.id !== "btn-save-profile") return;
    setTimeout(function () {
      if (!currentUser) return;
      var nameEl = document.getElementById("input-name");
      var handleEl = document.getElementById("input-handle");
      var bioEl = document.getElementById("input-bio");
      var coverEl = document.getElementById("input-cover");
      if (!nameEl || !handleEl) return;
      sb.from("profiles").update({
        display_name: nameEl.value.trim(),
        username: handleEl.value.trim().replace(/^@/, "").toLowerCase(),
        bio: bioEl.value.trim(),
        cover_color: coverEl ? coverEl.value : "#1d9bf0"
      }).eq("id", currentUser.id).then(function (res) {
        if (res.error) console.warn("Profile update failed:", res.error.message);
      });
    }, 150);
  });

  function bootAuth() {
    buildAuthUI();
    showAuth();
    sb.auth.getSession().then(function (res) {
      if (res.data && res.data.session && res.data.session.user) {
        onAuthSuccess(res.data.session.user);
      }
    }).catch(function () {});
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bootAuth);
  else bootAuth();
})();