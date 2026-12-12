(() => {
  const canvas = document.getElementById("snow-canvas");
  const ctx = canvas.getContext("2d");
  const toast = document.getElementById("toast");
  const beaconFill = document.getElementById("beacon-fill");
  const beaconPct = document.getElementById("beacon-pct");
  const statsEl = document.getElementById("stats");
  const lighthouse = document.getElementById("lighthouse");
  const droidsLayer = document.getElementById("droids-layer");
  const lanternsLayer = document.getElementById("lanterns-layer");
  const btnLanterns = document.getElementById("btn-lanterns");
  const btnSound = document.getElementById("btn-sound");

  let width = 0;
  let height = 0;
  let soundOn = true;
  let driftActive = false;
  let driftTimer = null;
  let brightness = 0;
  let lanternsCaught = 0;
  const litDocks = new Set();
  const totalDocks = document.querySelectorAll(".dock").length;

  let audioCtx = null;
  function chime(freq = 523.25, dur = 0.2) {
    if (!soundOn) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + dur);
    } catch (_) {}
  }

  function updateHUD() {
    const pct = Math.min(100, Math.round(brightness));
    beaconFill.style.width = `${pct}%`;
    beaconPct.textContent = `${pct}%`;
    statsEl.textContent = `Lit: ${litDocks.size}/${totalDocks} · Lanterns Caught: ${lanternsCaught}`;
    if (pct >= 100 && !lighthouse.classList.contains("lit")) {
      lighthouse.classList.add("lit");
      toast.textContent = "100% Beacon Brightness! The Harbor Lighthouse beam is active!";
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => setTimeout(() => chime(f, 0.28), i * 100));
    }
  }

  function addBrightness(n) {
    brightness = Math.min(100, brightness + n);
    updateHUD();
  }

  const notes = [440, 523.25, 659.25, 783.99];
  document.querySelectorAll(".dock").forEach((el, idx) => {
    const activate = () => {
      const first = !el.classList.contains("lit");
      el.classList.add("lit");
      litDocks.add(el.dataset.name);
      chime(notes[idx % notes.length]);
      toast.textContent = `${el.dataset.name}: ${el.dataset.note}`;
      addBrightness(first ? 20 : 3);
      if (droidsLayer.children.length < 3) {
        const d = document.createElement("div");
        d.className = "tug-droid";
        d.style.animationDuration = `${8 + Math.random() * 4}s`;
        droidsLayer.appendChild(d);
      }
    };
    el.tabIndex = 0;
    el.setAttribute("role", "button");
    el.addEventListener("click", activate);
    el.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        activate();
      }
    });
  });

  const toggleLighthouse = () => {
    lighthouse.classList.toggle("lit");
    chime(880);
    toast.textContent = lighthouse.classList.contains("lit")
      ? "Harbor Lighthouse beam on!"
      : "Harbor Lighthouse beam dimmed.";
  };
  lighthouse.tabIndex = 0;
  lighthouse.setAttribute("role", "button");
  lighthouse.addEventListener("click", toggleLighthouse);
  lighthouse.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      toggleLighthouse();
    }
  });

  const icons = ["🏮", "⭐", "❄️", "🎁", "⚓"];
  function spawnLantern() {
    if (!driftActive) return;
    const item = document.createElement("span");
    item.className = "lantern";
    item.textContent = icons[Math.floor(Math.random() * icons.length)];
    item.style.left = `${10 + Math.random() * 80}%`;
    const dur = 3200 + Math.random() * 1800;
    const start = performance.now();

    item.addEventListener("click", () => {
      lanternsCaught += 1;
      addBrightness(10);
      chime(987.77, 0.14);
      item.remove();
    });
    lanternsLayer.appendChild(item);

    function drop(now) {
      if (!item.isConnected) return;
      const p = (now - start) / dur;
      if (p >= 1) { item.remove(); return; }
      item.style.top = `${-40 + p * (window.innerHeight - 60)}px`;
      requestAnimationFrame(drop);
    }
    requestAnimationFrame(drop);
  }

  btnLanterns.addEventListener("click", () => {
    driftActive = !driftActive;
    btnLanterns.textContent = driftActive ? "Stop Lantern Drift" : "Start Lantern Drift";
    if (driftActive) {
      toast.textContent = "Lantern Drift active! Click falling lanterns to power the Lighthouse!";
      spawnLantern();
      driftTimer = setInterval(spawnLantern, 800);
    } else {
      clearInterval(driftTimer);
      lanternsLayer.innerHTML = "";
    }
  });

  btnSound.addEventListener("click", () => {
    soundOn = !soundOn;
    btnSound.textContent = soundOn ? "Sound: On" : "Sound: Off";
  });

  let flakes = [];
  function resize() {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
    flakes = Array.from({ length: Math.min(130, Math.floor(width / 10)) }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 1 + Math.random() * 2,
      s: 0.5 + Math.random() * 1.1,
    }));
  }

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function tick() {
    ctx.clearRect(0, 0, width, height);
    if (reduceMotion) return;
    ctx.fillStyle = "rgba(253, 255, 252, 0.72)";
    for (const f of flakes) {
      f.y += f.s;
      f.x += 0.2;
      if (f.y > height) { f.y = -4; f.x = Math.random() * width; }
      if (f.x > width) f.x = 0;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    }
    requestAnimationFrame(tick);
  }

  window.addEventListener("resize", resize);
  resize();
  tick();
  updateHUD();
})();
