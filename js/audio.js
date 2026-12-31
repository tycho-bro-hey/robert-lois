/* Synthesised sound (Web Audio, no audio files). Off by default. */
(function () {
  var ctx = null, hum = null, on = false, noiseBuf = null, humTimer = 0;
  try { on = localStorage.getItem("cv-sound") === "on"; } catch (e) {}

  function ac() {
    if (!ctx) {
      var C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      ctx = new C();
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }
  function tone(o) {
    if (!on) return;
    var c = ac();
    if (!c) return;
    var t = c.currentTime + (o.at || 0), osc = c.createOscillator(), g = c.createGain();
    osc.type = o.type || "sine";
    osc.frequency.setValueAtTime(o.f, t);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + o.d);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(o.v || 0.06, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + o.d);
    osc.connect(g); g.connect(c.destination);
    osc.start(t); osc.stop(t + o.d + 0.03);
  }
  function noise(d, v, freq, at) {
    if (!on) return;
    var c = ac();
    if (!c) return;
    if (!noiseBuf) {
      noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate);
      var data = noiseBuf.getChannelData(0);
      for (var i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    var t = c.currentTime + (at || 0), src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    src.buffer = noiseBuf;
    f.type = "bandpass"; f.frequency.value = freq;
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    src.connect(f); f.connect(g); g.connect(c.destination);
    src.start(t); src.stop(t + d + 0.02);
  }
  /* the room: mains hum, ventilation, and now and then a relay somewhere behind the panels */
  function startHum() {
    if (!on || hum) return;
    var c = ac();
    if (!c) return;
    var g = c.createGain(), a = c.createOscillator(), b = c.createOscillator();
    g.gain.value = 0.02;
    a.frequency.value = 60; b.frequency.value = 120; b.type = "triangle";
    a.connect(g); b.connect(g); g.connect(c.destination);
    a.start(); b.start();
    var len = c.sampleRate * 3, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0), v = 0, i;
    for (i = 0; i < len; i++) { v = v * 0.985 + (Math.random() * 2 - 1) * 0.015; d[i] = v * 6; }
    for (i = 0; i < 2000; i++) { var k = i / 2000; d[i] = d[i] * k + d[len - 2000 + i] * (1 - k); }
    var air = c.createBufferSource(), lp = c.createBiquadFilter(), ag = c.createGain();
    air.buffer = buf; air.loop = true; air.loopEnd = (len - 2000) / c.sampleRate;
    lp.type = "lowpass"; lp.frequency.value = 420;
    ag.gain.value = 0.05;
    air.connect(lp); lp.connect(ag); ag.connect(c.destination);
    air.start();
    hum = [a, b, air];
    (function chatter() {
      humTimer = setTimeout(function () {
        if (!hum) return;
        noise(0.02, 0.012 + Math.random() * 0.015, 1800 + Math.random() * 1600);
        if (Math.random() > 0.6) noise(0.02, 0.012, 2200, 0.07 + Math.random() * 0.08);
        chatter();
      }, 2500 + Math.random() * 7000);
    })();
  }
  function stopHum() {
    if (!hum) return;
    hum.forEach(function (o) { try { o.stop(); } catch (e) {} });
    hum = null;
    clearTimeout(humTimer);
  }

  var sfx = {
    relay: function () { noise(0.03, 0.05, 2600); },
    clunk: function () { noise(0.07, 0.22, 700); tone({ f: 140, to: 70, d: 0.09, v: 0.12 }); },
    paper: function () { noise(0.28, 0.07, 3200); noise(0.2, 0.05, 1800, 0.1); },
    close: function () { noise(0.16, 0.06, 1500); },
    ring: function () {
      for (var i = 0; i < 2; i++) for (var k = 0; k < 12; k++) {
        tone({ f: 1250, d: 0.035, v: 0.05, at: i * 1.1 + k * 0.05, type: "triangle" });
        tone({ f: 1650, d: 0.035, v: 0.04, at: i * 1.1 + k * 0.05 + 0.025, type: "triangle" });
      }
    },
    klaxon: function (secs) {
      for (var i = 0; i < secs; i++) {
        tone({ f: 380, to: 520, d: 0.48, type: "sawtooth", v: 0.08, at: i });
        tone({ f: 380, to: 520, d: 0.48, type: "sawtooth", v: 0.08, at: i + 0.5 });
      }
    },
    starter: function () { noise(0.05, 0.08, 4200); noise(0.05, 0.08, 4200, 0.22); tone({ f: 120, d: 0.5, v: 0.03, at: 0.3 }); }
  };

  function render(btn) {
    btn.setAttribute("aria-pressed", on ? "true" : "false");
    btn.textContent = on ? "Sound on" : "Sound off";
  }
  document.addEventListener("DOMContentLoaded", function () {
    var btn = document.getElementById("sound-toggle");
    render(btn);
    btn.addEventListener("click", function () {
      on = !on;
      try { localStorage.setItem("cv-sound", on ? "on" : "off"); } catch (e) {}
      render(btn);
      if (on) { startHum(); sfx.clunk(); } else { stopHum(); }
    });
    document.addEventListener("pointerdown", startHum, { once: true });
  });

  window.SFX = sfx;
})();
