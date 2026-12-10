/* ============================================================
   SIMULASI PUSHDOWN AUTOMATA (PDA)
   Cruise Control Sepeda Motor

   Untuk memasang lagu permanen di GitHub Pages:
   1. Unggah file audio ke folder assets/music/.
   2. Isi DEFAULT_TRACK dengan lokasi file tersebut.
      Contoh: const DEFAULT_TRACK = "assets/music/backsound.mp3";
   ============================================================ */

const DEFAULT_TRACK = "assets/music/backsound.mp3";

const state = {
  current: "q0",
  lastEdge: null,
  stack: [{ symbol: "Z₀", desc: "Dasar Stack (Kosong)", type: "base", speed: 0 }],
  speed: 0,
  maxSpeed: 100,
  minCruiseSpeed: 30,
  gasHeld: false,
  brakeHeld: false,
  roadPos: 0,
  wheelRot: 0,
  lastTime: 0
};

const STATE_META = {
  q0: { label: "q₀ (Diam)", stroke: "#94a3b8", fill: "#1e293b", glow: "rgba(148, 163, 184, .55)" },
  q1: { label: "q₁ (Jalan Manual)", stroke: "#10b981", fill: "#064e3b", glow: "rgba(16, 185, 129, .6)" },
  q2: { label: "q₂ (Cruise Aktif)", stroke: "#38bdf8", fill: "#0c4a6e", glow: "rgba(56, 189, 248, .65)" },
  q3: { label: "q₃ (Overtake)", stroke: "#f59e0b", fill: "#78350f", glow: "rgba(245, 158, 11, .6)" }
};

const $ = (id) => document.getElementById(id);
const canvas = $("roadCanvas");
const ctx = canvas.getContext("2d");
const elSpeedText = $("speedText");
const elCruiseStatus = $("cruiseStatusText");
const elHeaderBadge = $("headerStateBadge");
const elFormalBox = $("formalTransitionBox");
const elStackList = $("stackVisualList");
const elStackOp = $("stackOpText");
const btnGas = $("btnGas");
const btnCruise = $("btnCruise");
const btnCruiseSub = $("btnCruiseSub");
const btnBrake = $("btnBrake");

function topStack() {
  return state.stack[state.stack.length - 1];
}

function getLockedSpeed() {
  const item = state.stack.find((entry) => entry.type === "cruise");
  return item ? item.speed : null;
}

function renderStack(operationLabel) {
  elStackOp.textContent = `Operasi: ${operationLabel}`;
  elStackList.replaceChildren();

  state.stack.forEach((item, index) => {
    const isTop = index === state.stack.length - 1;
    const row = document.createElement("div");
    row.className = "stack-item";
    if (item.type === "cruise") row.classList.add("cruise-item");
    if (item.type === "overtake") row.classList.add("overtake-item");

    const info = document.createElement("span");
    const symbol = document.createElement("strong");
    symbol.textContent = item.symbol;
    const description = document.createElement("small");
    description.textContent = item.desc;
    info.append(symbol, description);
    row.append(info);

    if (isTop) {
      const topTag = document.createElement("b");
      topTag.textContent = "TOP";
      row.append(topTag);
    }
    elStackList.append(row);
  });
}

function renderDiagram() {
  const meta = STATE_META[state.current];
  elHeaderBadge.textContent = `State Aktif: ${meta.label}`;
  elHeaderBadge.style.borderColor = meta.stroke;

  ["q0", "q1", "q2", "q3"].forEach((id) => {
    const group = $(`svg-${id}`);
    const ring = group.querySelector(".node-ring");
    const isActive = id === state.current;
    group.classList.toggle("active", isActive);
    group.style.setProperty("--node-glow", meta.glow);
    ring.setAttribute("stroke", isActive ? meta.stroke : "#475569");
    ring.setAttribute("fill", isActive ? meta.fill : "#1e293b");
  });

  const edgeIds = [
    "edge-q0-q1", "edge-q1-q0", "edge-q1-q1", "edge-q1-q2",
    "edge-q2-q1", "edge-q2-q3", "edge-q3-q2", "edge-q3-q1"
  ];
  edgeIds.forEach((edgeId) => {
    const edge = $(edgeId);
    edge.classList.toggle("active-edge", edgeId === state.lastEdge);
  });
}

function setTransition(message) {
  elFormalBox.textContent = message;
  elFormalBox.title = message;
}

function stepPDA(input) {
  const previous = state.current;
  const topBefore = topStack().symbol;

  if (input === "gas_on") {
    if (previous === "q0") {
      state.current = "q1";
      state.lastEdge = "edge-q0-q1";
      setTransition("δ(q₀, gas_on, Z₀) = (q₁, Z₀) — Motor mulai berakselerasi.");
    } else if (previous === "q1") {
      state.lastEdge = "edge-q1-q1";
      setTransition("δ(q₁, gas_on, Z₀) = (q₁, Z₀) — Menambah kecepatan manual.");
    } else if (previous === "q2") {
      state.current = "q3";
      state.lastEdge = "edge-q2-q3";
      state.stack.push({ symbol: "OVR", desc: "Gas Tambahan (Overtake)", type: "overtake", speed: null });
      renderStack("PUSH(OVR)");
      setTransition(`δ(q₂, gas_on, ${topBefore}) = (q₃, OVR·${topBefore}) — PUSH OVR untuk menyalip.`);
    }
  } else if (input === "gas_off") {
    if (previous === "q3") {
      if (topStack().type === "overtake") state.stack.pop();
      state.current = "q2";
      state.lastEdge = "edge-q3-q2";
      const lockedSpeed = getLockedSpeed();
      renderStack("POP(OVR)");
      setTransition(`δ(q₃, gas_off, OVR) = (q₂, ${topStack().symbol}) — POP OVR, kembali ke ${lockedSpeed} km/h.`);
    } else if (previous === "q1") {
      state.lastEdge = "edge-q1-q1";
      setTransition("δ(q₁, gas_off, Z₀) = (q₁, Z₀) — Gas dilepas, kecepatan turun perlahan.");
    }
  } else if (input === "set_cruise") {
    const target = Math.round(state.speed);
    if (target < state.minCruiseSpeed || previous === "q3" || previous === "q0") return;

    state.stack = [{ symbol: "Z₀", desc: "Dasar Stack (Kosong)", type: "base", speed: 0 }];
    const symbol = `V_${target}`;
    state.stack.push({ symbol, desc: `Terkunci ${target} km/h`, type: "cruise", speed: target });
    state.gasHeld = false;
    btnGas.classList.remove("is-held");
    state.current = "q2";
    state.lastEdge = "edge-q1-q2";
    renderStack(`PUSH(${symbol})`);
    setTransition(`δ(${previous}, set_cruise, ${topBefore}) = (q₂, ${symbol}·Z₀) — Kecepatan dikunci di Stack.`);
  } else if (input === "rem") {
    const hadStack = state.stack.length > 1;
    state.stack = [{ symbol: "Z₀", desc: "Dasar Stack (Kosong)", type: "base", speed: 0 }];
    if (hadStack) renderStack("POP ALL → Z₀");

    if (previous === "q3") state.lastEdge = "edge-q3-q1";
    else if (previous === "q2") state.lastEdge = "edge-q2-q1";
    else if (previous === "q1") state.lastEdge = "edge-q1-q1";

    if (state.speed > 0) {
      state.current = "q1";
      setTransition(`δ(${previous}, rem, ${topBefore}) = (q₁, Z₀) — Cruise dibatalkan dan Stack dikosongkan.`);
    } else {
      state.current = "q0";
      setTransition(`δ(${previous}, rem, ${topBefore}) = (q₀, Z₀) — Motor diam dan Stack kosong.`);
    }
  } else if (input === "v_zero") {
    if (previous !== "q0") {
      state.current = "q0";
      state.lastEdge = "edge-q1-q0";
      state.stack = [{ symbol: "Z₀", desc: "Dasar Stack (Kosong)", type: "base", speed: 0 }];
      renderStack("RESET KE Z₀");
      setTransition(`δ(${previous}, stop, Z₀) = (q₀, Z₀) — Motor berhenti sepenuhnya.`);
    }
  }

  renderDiagram();
}

function pressGas(event) {
  if (event) event.preventDefault();
  if (state.brakeHeld || state.gasHeld) return;
  state.gasHeld = true;
  btnGas.classList.add("is-held");
  stepPDA("gas_on");
}

function releaseGas(event) {
  if (event) event.preventDefault();
  if (!state.gasHeld) return;
  state.gasHeld = false;
  btnGas.classList.remove("is-held");
  stepPDA("gas_off");
}

function pressBrake(event) {
  if (event) event.preventDefault();
  if (state.brakeHeld) return;
  state.brakeHeld = true;
  state.gasHeld = false;
  btnGas.classList.remove("is-held");
  btnBrake.classList.add("is-held");
  stepPDA("rem");
}

function releaseBrake(event) {
  if (event) event.preventDefault();
  if (!state.brakeHeld) return;
  state.brakeHeld = false;
  btnBrake.classList.remove("is-held");
}

function bindHoldButton(button, onPress, onRelease) {
  button.addEventListener("pointerdown", (event) => {
    if (event.button !== undefined && event.button !== 0) return;
    onPress(event);
  });
  window.addEventListener("pointerup", onRelease);
  window.addEventListener("pointercancel", onRelease);
  button.addEventListener("lostpointercapture", onRelease);
  button.addEventListener("contextmenu", (event) => event.preventDefault());
}

bindHoldButton(btnGas, pressGas, releaseGas);
bindHoldButton(btnBrake, pressBrake, releaseBrake);
btnCruise.addEventListener("click", () => stepPDA("set_cruise"));

window.addEventListener("keydown", (event) => {
  if (event.repeat) return;
  const target = event.target;
  if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;
  if (event.code === "Space" || event.code === "ArrowUp") pressGas(event);
  if (event.code === "ArrowDown" || event.code === "KeyR") pressBrake(event);
  if (event.code === "KeyC") stepPDA("set_cruise");
});

window.addEventListener("keyup", (event) => {
  if (event.code === "Space" || event.code === "ArrowUp") releaseGas(event);
  if (event.code === "ArrowDown" || event.code === "KeyR") releaseBrake(event);
});

window.addEventListener("blur", () => {
  releaseGas();
  releaseBrake();
});

$("btnReset").addEventListener("click", resetSimulation);

function resetSimulation() {
  state.current = "q0";
  state.lastEdge = null;
  state.stack = [{ symbol: "Z₀", desc: "Dasar Stack (Kosong)", type: "base", speed: 0 }];
  state.speed = 0;
  state.gasHeld = false;
  state.brakeHeld = false;
  btnGas.classList.remove("is-held");
  btnBrake.classList.remove("is-held");
  renderStack("RESET");
  setTransition("δ(q₀, reset, Z₀) = (q₀, Z₀) — Simulasi dikembalikan ke kondisi awal.");
  renderDiagram();
  updateDashboard();
}

function updateDashboard() {
  const displayedSpeed = Math.round(state.speed);
  const lockedSpeed = getLockedSpeed();
  elSpeedText.textContent = displayedSpeed;

  const canCruise = displayedSpeed >= state.minCruiseSpeed && state.current !== "q3";
  btnCruise.disabled = !canCruise;
  btnCruiseSub.textContent = canCruise
    ? `PUSH V_${displayedSpeed} (C)`
    : `Min. ${state.minCruiseSpeed} km/h (C)`;

  if ((state.current === "q2" || state.current === "q3") && lockedSpeed !== null) {
    if (state.current === "q3") {
      elCruiseStatus.textContent = `OVERTAKE (Target: ${lockedSpeed} km/h)`;
      elCruiseStatus.className = "cruise-status overtake";
    } else {
      elCruiseStatus.textContent = `TERKUNCI (${lockedSpeed} km/h)`;
      elCruiseStatus.className = "cruise-status active";
    }
  } else {
    elCruiseStatus.textContent = "NONAKTIF";
    elCruiseStatus.className = "cruise-status";
  }
}

function updatePhysics(deltaTime) {
  const lockedSpeed = getLockedSpeed();

  if (state.brakeHeld) {
    state.speed -= 45 * deltaTime;
  } else if (state.gasHeld) {
    state.speed += 24 * deltaTime;
  } else if (state.current === "q2" && lockedSpeed !== null) {
    const difference = lockedSpeed - state.speed;
    if (Math.abs(difference) < 0.2) {
      state.speed = lockedSpeed;
    } else {
      state.speed += Math.sign(difference) * Math.min(Math.abs(difference) * 3, 22) * deltaTime;
    }
  } else if (state.speed > 0) {
    state.speed -= 10 * deltaTime;
  }

  if (state.speed <= 0.05) {
    state.speed = 0;
    if (state.current !== "q0" && !state.gasHeld) stepPDA("v_zero");
  } else if (state.speed > state.maxSpeed) {
    state.speed = state.maxSpeed;
  }

  state.roadPos = (state.roadPos + state.speed * 5.5 * deltaTime) % 100;
  state.wheelRot = (state.wheelRot + state.speed * 0.16 * deltaTime) % (Math.PI * 2);
  updateDashboard();
}

function resizeCanvas() {
  const rect = canvas.getBoundingClientRect();
  const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.max(1, Math.floor(rect.width * pixelRatio));
  canvas.height = Math.max(1, Math.floor(rect.height * pixelRatio));
  ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
}
window.addEventListener("resize", resizeCanvas);

function drawWheel(x, y, radius, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fillStyle = "#090d16";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#64748b";
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, radius - 6, 0, Math.PI * 2);
  ctx.fillStyle = "#1e293b";
  ctx.fill();
  ctx.strokeStyle = "#94a3b8";
  ctx.lineWidth = 2;
  for (let index = 0; index < 4; index += 1) {
    const angle = (index * Math.PI) / 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * -(radius - 6), Math.sin(angle) * -(radius - 6));
    ctx.lineTo(Math.cos(angle) * (radius - 6), Math.sin(angle) * (radius - 6));
    ctx.stroke();
  }
  ctx.restore();
}

function renderCanvas(timestamp = 0) {
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  if (!width || !height) return;
  ctx.clearRect(0, 0, width, height);
  const roadTop = height - 46;

  ctx.fillStyle = "rgba(248, 250, 252, .35)";
  [[.15, 28], [.32, 48], [.55, 22], [.74, 42], [.88, 26]].forEach(([x, y]) => {
    ctx.beginPath();
    ctx.arc(width * x, y, 1.5, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.fillStyle = "#162033";
  for (let x = -120; x < width + 160; x += 140) {
    const offset = x - ((state.roadPos * .6) % 140);
    ctx.fillRect(offset, roadTop - 38, 65, 38);
    ctx.fillRect(offset + 72, roadTop - 24, 52, 24);
  }

  ctx.fillStyle = "#1e293b";
  ctx.fillRect(0, roadTop, width, 46);
  ctx.fillStyle = "#475569";
  ctx.fillRect(0, roadTop, width, 3);
  ctx.fillStyle = "#94a3b8";
  for (let x = -100; x < width + 100; x += 100) {
    ctx.fillRect(x - state.roadPos, roadTop + 20, 48, 4.5);
  }

  const motorX = Math.min(width * .35, 190);
  const wheelRadius = 20;
  const wheelY = roadTop - wheelRadius + 2;
  const bounce = state.speed > 0 ? Math.sin(timestamp * .04) * 1.2 : 0;
  drawWheel(motorX, wheelY, wheelRadius, state.wheelRot);
  drawWheel(motorX + 100, wheelY, wheelRadius, state.wheelRot);

  ctx.save();
  ctx.translate(motorX, wheelY + bounce);

  const beamGradient = ctx.createLinearGradient(96, -24, 240, -10);
  beamGradient.addColorStop(0, "rgba(253, 224, 71, .35)");
  beamGradient.addColorStop(1, "rgba(253, 224, 71, 0)");
  ctx.fillStyle = beamGradient;
  ctx.beginPath();
  ctx.moveTo(96, -26);
  ctx.lineTo(240, -42);
  ctx.lineTo(240, 14);
  ctx.lineTo(96, -18);
  ctx.closePath();
  ctx.fill();

  let motorColor = "#0284c7";
  if (state.current === "q1") motorColor = "#10b981";
  if (state.current === "q3") motorColor = "#f59e0b";
  if (state.brakeHeld) motorColor = "#f43f5e";
  ctx.fillStyle = motorColor;
  ctx.beginPath();
  ctx.moveTo(10, -22);
  ctx.lineTo(42, -22);
  ctx.lineTo(58, -36);
  ctx.lineTo(88, -34);
  ctx.lineTo(96, -18);
  ctx.lineTo(30, -10);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(100, 0);
  ctx.lineTo(82, -38);
  ctx.stroke();

  if (state.gasHeld) {
    const smokeTime = timestamp * .01;
    for (let index = 0; index < 3; index += 1) {
      const progress = (smokeTime + index * .33) % 1;
      ctx.fillStyle = `rgba(148, 163, 184, ${(1 - progress) * .45})`;
      ctx.beginPath();
      ctx.arc(4 - progress * 34, -14 - progress * 10, 3 + progress * 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.fillStyle = state.brakeHeld ? "#ff1e42" : "#9f1239";
  ctx.beginPath();
  ctx.arc(9, -20, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function animationLoop(timestamp) {
  if (!state.lastTime) state.lastTime = timestamp;
  const deltaTime = Math.min((timestamp - state.lastTime) / 1000, .1);
  state.lastTime = timestamp;
  updatePhysics(deltaTime);
  renderCanvas(timestamp);
  requestAnimationFrame(animationLoop);
}

/* ------------------------- PEMUTAR MUSIK ------------------------- */
const audioPlayer = $("audioPlayer");
const musicFileInput = $("musicFileInput");
const musicPlayButton = $("musicPlayButton");
const musicFileName = $("musicFileName");
const musicStatus = $("musicStatus");
const musicProgress = $("musicProgress");
const musicCurrentTime = $("musicCurrentTime");
const musicDuration = $("musicDuration");
const musicVolume = $("musicVolume");
let selectedObjectUrl = null;

function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return "00:00";
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = Math.floor(seconds % 60);
  return `${String(minutes).padStart(2, "0")}:${String(remainingSeconds).padStart(2, "0")}`;
}

function setMusicReady(name, statusText) {
  musicFileName.textContent = name;
  musicStatus.textContent = statusText;
  musicPlayButton.disabled = false;
  musicProgress.disabled = false;
  musicPlayButton.textContent = "Putar";
}

musicFileInput.addEventListener("change", () => {
  const file = musicFileInput.files && musicFileInput.files[0];
  if (!file) return;
  if (!file.type.startsWith("audio/")) {
    musicStatus.textContent = "File bukan audio yang didukung";
    return;
  }

  if (selectedObjectUrl) URL.revokeObjectURL(selectedObjectUrl);
  selectedObjectUrl = URL.createObjectURL(file);
  audioPlayer.src = selectedObjectUrl;
  audioPlayer.load();
  setMusicReady(file.name, "Lagu siap diputar");
});

musicPlayButton.addEventListener("click", async () => {
  if (!audioPlayer.src) return;
  if (audioPlayer.paused) {
    try {
      await audioPlayer.play();
    } catch (error) {
      musicStatus.textContent = "Browser tidak dapat memutar file ini";
    }
  } else {
    audioPlayer.pause();
  }
});

audioPlayer.addEventListener("play", () => {
  musicPlayButton.textContent = "Jeda";
  musicStatus.textContent = "Sedang diputar";
});
audioPlayer.addEventListener("pause", () => {
  musicPlayButton.textContent = "Putar";
  if (audioPlayer.currentTime > 0 && !audioPlayer.ended) musicStatus.textContent = "Dijeda";
});
audioPlayer.addEventListener("loadedmetadata", () => {
  musicDuration.textContent = formatTime(audioPlayer.duration);
  musicProgress.max = Number.isFinite(audioPlayer.duration) ? audioPlayer.duration : 100;
});
audioPlayer.addEventListener("timeupdate", () => {
  musicCurrentTime.textContent = formatTime(audioPlayer.currentTime);
  musicProgress.value = audioPlayer.currentTime;
});
audioPlayer.addEventListener("ended", () => {
  musicPlayButton.textContent = "Putar";
  musicStatus.textContent = "Lagu selesai";
});
audioPlayer.addEventListener("error", () => {
  musicStatus.textContent = "Audio tidak ditemukan atau format tidak didukung";
});
musicProgress.addEventListener("input", () => {
  if (Number.isFinite(audioPlayer.duration)) audioPlayer.currentTime = Number(musicProgress.value);
});
musicVolume.addEventListener("input", () => {
  audioPlayer.volume = Number(musicVolume.value);
});
audioPlayer.volume = Number(musicVolume.value);

if (DEFAULT_TRACK.trim()) {
  audioPlayer.src = DEFAULT_TRACK;
  audioPlayer.load();
  setMusicReady(DEFAULT_TRACK.split("/").pop(), "Lagu bawaan tersedia");
}

/* --------------------------- INISIALISASI --------------------------- */
function initialize() {
  resizeCanvas();
  renderStack("INIT");
  renderDiagram();
  updateDashboard();
  requestAnimationFrame(animationLoop);
}

initialize();
