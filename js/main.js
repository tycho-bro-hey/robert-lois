/* CV files (the dialog), instrument hotspots and the room's behaviour. */
(function () {
  var CV = window.CV, SFX = window.SFX;
  var panel, titleEl, bodyEl, api, lastFocus = null, toastTimer = null;
  var calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (id) { return document.getElementById(id); };

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function me(s) { return esc(s).replace(/Robert Lois/g, "<strong>Robert Lois</strong>"); }
  function bullets(list) {
    if (!list || !list.length) return "";
    return "<ul>" + list.map(function (b) {
      if (typeof b === "string") return "<li>" + esc(b) + "</li>";
      return "<li>" + esc(b.t) + bullets(b.sub) + "</li>";
    }).join("") + "</ul>";
  }
  function jobs(list) {
    return list.map(function (j) {
      return '<article class="entry"><h3>' + esc(j.org) + '</h3><div class="role">' + esc(j.role) + '</div>' +
        '<div class="meta">' + esc(j.dates) + " · " + esc(j.place) + "</div>" + bullets(j.bullets) + "</article>";
    }).join("");
  }

  var PUB_TYPES = [["all", "All"], ["conference", "Conference papers"], ["report", "Sandia reports"], ["thesis", "Thesis"]];
  var PUB_LABEL = { conference: "Conference", report: "Report", thesis: "Thesis" };
  function pubList(filter) {
    var items = CV.publications.filter(function (p) { return filter === "all" || p.type === filter; });
    return '<p class="count">Showing ' + items.length + " of " + CV.publications.length + "</p>" +
      items.map(function (p) {
        return '<article class="entry"><h3>' + esc(p.title) + "</h3><p>" + me(p.authors) + "</p>" +
          '<div class="meta"><span class="badge">' + PUB_LABEL[p.type] + "</span>" + esc(p.venue) + "</div></article>";
      }).join("");
  }

  var render = {
    about: function () {
      return '<p class="lede">' + esc(CV.name) + "</p><div>" + esc(CV.title) + '</div><div class="meta">' + esc(CV.location) + "</div>" +
        '<ul class="links">' + CV.links.map(function (l) {
          return '<li><a href="' + esc(l.href) + '" target="_blank" rel="noopener">' + esc(l.label) + "</a></li>";
        }).join("") + "</ul><h3>Research interests</h3>" +
        '<ul class="pills">' + CV.interests.map(function (i) { return "<li>" + esc(i) + "</li>"; }).join("") + "</ul>";
    },
    research: function () { return jobs(CV.research); },
    industry: function () { return jobs(CV.industry); },
    education: function () {
      return CV.education.map(function (e) {
        return '<article class="entry"><h3>' + esc(e.degree) + '</h3><div class="role">' + esc(e.school) + "</div>" +
          '<div class="meta">' + esc(e.dates) + " · " + esc(e.place) + "</div>" + bullets(e.notes) + "</article>";
      }).join("");
    },
    publications: function () {
      return '<div class="filters" role="group" aria-label="Filter publications">' + PUB_TYPES.map(function (t) {
        return '<button type="button" data-filter="' + t[0] + '" aria-pressed="' + (t[0] === "all") + '">' + t[1] + "</button>";
      }).join("") + '</div><div id="pub-list">' + pubList("all") + "</div>";
    },
    software: function () {
      return CV.software.map(function (s) {
        return '<article class="entry"><h3>' + esc(s.title) + '</h3><div class="meta"><span class="badge">' + esc(s.kind) + "</span></div><p>" + me(s.detail) + "</p></article>";
      }).join("");
    },
    presentations: function () {
      return CV.presentations.map(function (p) {
        return '<article class="entry"><h3>' + esc(p.title) + '</h3><div class="meta">' + esc(p.venue) + " · " + esc(p.date) + "</div></article>";
      }).join("");
    },
    awards: function () {
      return CV.awards.map(function (a) {
        return '<article class="entry"><h3>' + esc(a.title) + '</h3><div class="meta">' + esc(a.where) + " · " + esc(a.date) + "</div><p>" + esc(a.desc) + "</p></article>";
      }).join("");
    }
  };

  function openSection(id, from) {
    var sec = CV.sections.filter(function (s) { return s.id === id; })[0];
    if (!sec || !render[id]) return;
    lastFocus = from || document.activeElement;
    if (api.focus) api.focus(id);
    titleEl.textContent = sec.label;
    bodyEl.innerHTML = render[id]();
    bodyEl.scrollTop = 0;
    if (!panel.open) panel.showModal();
    SFX.paper();
  }
  function activate(el, fn) {
    el.addEventListener("click", fn);
    el.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); el.dispatchEvent(new MouseEvent("click", { bubbles: true })); }
    });
  }
  function toast(msg, ms) {
    var t = $("toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove("show"); }, ms || 3400);
  }

  document.addEventListener("DOMContentLoaded", function () {
    var body = document.body;
    /* the lit 3D board when WebGL is there, the flat SVG board otherwise */
    api = (window.Scene3D && window.Scene3D.build()) || window.Scene.build();
    panel = $("panel"); titleEl = $("panel-title"); bodyEl = $("panel-body");

    /* instruments that open files */
    Array.prototype.forEach.call(document.querySelectorAll(".hot"), function (el) {
      activate(el, function () { openSection(el.getAttribute("data-section"), el); });
      el.addEventListener("pointerenter", function () { SFX.relay(); });
    });
    var chips = $("chips");
    CV.sections.forEach(function (s) {
      var b = document.createElement("button");
      b.type = "button";
      b.textContent = s.label;
      b.addEventListener("click", function () { openSection(s.id, b); });
      chips.appendChild(b);
    });
    $("panel-close").addEventListener("click", function () { panel.close(); });
    panel.addEventListener("click", function (e) { if (e.target === panel) panel.close(); });
    panel.addEventListener("close", function () { SFX.close(); if (api.focus) api.focus(null); if (lastFocus && lastFocus.focus) lastFocus.focus(); });
    bodyEl.addEventListener("click", function (e) {
      var btn = e.target.closest && e.target.closest("[data-filter]");
      if (!btn) return;
      Array.prototype.forEach.call(bodyEl.querySelectorAll("[data-filter]"), function (b) {
        b.setAttribute("aria-pressed", b === btn ? "true" : "false");
      });
      $("pub-list").innerHTML = pubList(btn.getAttribute("data-filter"));
      SFX.relay();
    });

    /* clock keeps the visitor's local time */
    function tick() {
      var d = new Date(), s = d.getSeconds(), m = d.getMinutes() + s / 60, h = (d.getHours() % 12) + m / 60;
      api.clock.s.setAttribute("transform", "rotate(" + s * 6 + ")");
      api.clock.m.setAttribute("transform", "rotate(" + m * 6 + ")");
      api.clock.h.setAttribute("transform", "rotate(" + h * 30 + ")");
    }
    if (api.clock) { tick(); setInterval(tick, 1000); }

    /* oscilloscope trace */
    var trace = $("crt-trace"), glow = $("crt-glow");
    function scope(ts) {
      var t = ts / 1000, d = "";
      for (var i = 0; i <= 64; i++) {
        var x = -90 + i * 2.8125, env = Math.exp(-Math.pow((x + 22 * Math.sin(t * 0.37)) / 55, 2));
        var y = Math.sin(x * 0.085 + t * 2.6) * 30 * env + Math.sin(x * 0.33 - t * 4.1) * 4;
        d += (i ? "L" : "M") + x.toFixed(1) + " " + y.toFixed(1);
      }
      trace.setAttribute("d", d);
      glow.setAttribute("d", d);
      if (!calm) requestAnimationFrame(scope);
    }
    if (api.clock) scope(4200);

    /* panel lighting: tubes strike on arrival, flicker now and then, and can be switched off */
    var lightsOn = true;
    function flicker(times) {
      if (!lightsOn || times <= 0) return;
      body.classList.add("flick");
      setTimeout(function () {
        body.classList.remove("flick");
        setTimeout(function () { flicker(times - 1); }, 60 + Math.random() * 120);
      }, 50 + Math.random() * 70);
    }
    function idleFlicker() {
      setTimeout(function () { flicker(1 + Math.floor(Math.random() * 3)); idleFlicker(); }, 9000 + Math.random() * 17000);
    }
    if (calm) {
      body.classList.remove("lights-off");
    } else {
      [[350, 0], [430, 1], [600, 0], [660, 1], [980, 0]].forEach(function (s) {
        setTimeout(function () { body.classList.toggle("lights-off", !!s[1]); }, s[0]);
      });
      idleFlicker();
    }
    activate($("egg-ltg"), function () {
      lightsOn = !lightsOn;
      api.setLtg(lightsOn);
      body.classList.toggle("lights-off", !lightsOn);
      SFX.clunk();
      if (lightsOn) SFX.starter();
    });

    /* lamp test */
    var testing = false;
    activate($("egg-test"), function () {
      if (testing) return;
      testing = true;
      api.setTest(true);
      body.classList.add("lamptest");
      SFX.clunk();
      setTimeout(function () { body.classList.remove("lamptest"); api.setTest(false); testing = false; SFX.clunk(); }, 1800);
    });

    /* scram: first press lifts the guard, second trips the reactor */
    var guardUp = false, tripped = false;
    activate($("egg-scram"), function () {
      if (tripped) return;
      if (!guardUp) {
        guardUp = true;
        api.setGuard(true);
        SFX.clunk();
        toast("GUARD RAISED.");
        return;
      }
      tripped = true;
      api.setBtn(true);
      body.classList.add("scram");
      SFX.clunk();
      SFX.klaxon(6);
      toast("REACTOR TRIP. ALL RODS IN.", 5600);
      setTimeout(function () {
        body.classList.remove("scram");
        api.setBtn(false);
        api.setGuard(false);
        guardUp = false;
        api.setDays("0000");
        tripped = false;
        toast("TRIP RESET. INCIDENT COUNTER ZEROED.");
      }, 6000);
    });

    /* desk */
    var phone = ["NO DIAL TONE.", "STILL NO DIAL TONE.", "THE EXCHANGE CLOSED YEARS AGO."], pn = 0;
    activate($("egg-phone"), function () { SFX.ring(); toast(phone[pn]); pn = Math.min(pn + 1, phone.length - 1); });
    var log = ["02:10  ALL READINGS NOMINAL.", "03:10  ALL READINGS NOMINAL.", "04:10  ALL READINGS NOMINAL. COFFEE COLD.", "05:10  REPLACED LAMP 14. LAMP 15 NOW OUT."], ln = 0;
    activate($("egg-log"), function () { SFX.paper(); toast(log[ln], 4200); ln = (ln + 1) % log.length; });
    var cups = 0;
    activate($("egg-coffee"), function () { SFX.relay(); toast(cups++ ? "STILL COLD." : "COLD."); });

    /* deep links such as index.html#publications */
    var hash = location.hash.replace("#", "");
    if (render[hash]) openSection(hash, document.querySelector('.hot[data-section="' + hash + '"]'));
  });
})();
