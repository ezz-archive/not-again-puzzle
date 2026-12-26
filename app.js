const STORAGE_KEY = "not_again_save_v1";

const state = {
  level: 1,
  fails: 0,
  cleanup: null,
  hintShown: false,
  eyeLocked: false
};

const appEl = document.getElementById("app");
const stageEl = document.getElementById("stage");
const lvlBadgeEl = document.getElementById("lvlBadge");
const lvlTitleEl = document.getElementById("lvlTitle");
const speechEl = document.getElementById("speechText");
const failCountEl = document.getElementById("failCount");
const statusMsgEl = document.getElementById("statusMsg");
const eyePupil = document.getElementById("eyePupil");
const eyeLid = document.getElementById("eyeLid");
const mouthEl = document.getElementById("mouth");
const fakeMuteBtn = document.getElementById("fakeMuteBtn");

const failLines = [
  "Bukan gitu cara mainnya.",
  "Terlalu jujur sama tombol.",
  "Coba baca ulang, tapi pakai curiga.",
  "Tuh kan, kena jebakan UI lagi.",
  "Monolith kecewa ringan."
];

function saveProgress() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({
    level: state.level,
    fails: state.fails
  }));
}

function loadProgress() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (raw && raw.level >= 1 && raw.level <= 10) {
      state.level = raw.level;
      state.fails = raw.fails || 0;
    }
  } catch (_) {}
}

function setMood(mood) {
  if (mood === "idle") {
    eyeLid.setAttribute("height", "0");
    mouthEl.setAttribute("d", "M 31 57 L 49 57");
  } else if (mood === "fail") {
    eyeLid.setAttribute("height", "10");
    mouthEl.setAttribute("d", "M 31 60 Q 40 52 49 60");
  } else if (mood === "win") {
    eyeLid.setAttribute("height", "0");
    mouthEl.setAttribute("d", "M 31 54 Q 40 63 49 54");
  } else if (mood === "sleep") {
    eyeLid.setAttribute("height", "34");
    mouthEl.setAttribute("d", "M 34 57 L 46 57");
  }
}

document.addEventListener("mousemove", (e) => {
  if (state.eyeLocked) return;
  const svg = document.getElementById("monoSvg");
  const rect = svg.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const angle = Math.atan2(e.clientY - cy, e.clientX - cx);
  const dist = Math.min(6, Math.hypot(e.clientX - cx, e.clientY - cy) / 25);
  eyePupil.setAttribute("cx", (40 + Math.cos(angle) * dist).toFixed(1));
  eyePupil.setAttribute("cy", (36 + Math.sin(angle) * dist).toFixed(1));
});

function triggerFail(customMsg) {
  state.fails++;
  failCountEl.textContent = state.fails;
  saveProgress();
  setMood("fail");
  speechEl.textContent = customMsg || failLines[state.fails % failLines.length];
  statusMsgEl.textContent = "Status: Salah langkah.";
  appEl.classList.remove("shake");
  void appEl.offsetWidth;
  appEl.classList.add("shake");
}

function triggerWin(msg) {
  setMood("win");
  speechEl.textContent = msg || "Oke, lolos. Lanjut.";
  statusMsgEl.textContent = "Status: Level selesai!";
  setTimeout(() => {
    if (state.level < levels.length) {
      state.level++;
      saveProgress();
      renderLevel(state.level);
    } else {
      renderEnding();
    }
  }, 650);
}

const levels = [
  // LVL 1: Tombol kabur dari kursor -> tekan Enter atau klik via keyboard focus
  {
    title: "Refleks Dasar",
    hint: "Mouse bikin tombolnya kabur. Coba pakai keyboard (Tab + Enter) atau langsung tekan Enter.",
    setup(stage) {
      stage.innerHTML = `
        <p class="prompt-text">Tekan tombol hijau untuk lanjut.</p>
        <p class="sub-text">Kelihatannya gampang banget.</p>
        <button class="btn-primary" id="runBtn">LANJUT</button>
      `;
      const btn = document.getElementById("runBtn");
      btn.style.position = "relative";

      const dodge = () => {
        const x = (Math.random() - 0.5) * 260;
        const y = (Math.random() - 0.5) * 140;
        btn.style.transform = `translate(${x}px, ${y}px)`;
        speechEl.textContent = "Ups, licin.";
      };
      btn.addEventListener("mouseenter", dodge);
      btn.addEventListener("click", () => triggerWin("Nah, keyboard memang lebih jujur."));

      const onKey = (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          triggerWin("Cerdas. Nggak usah ngejar pakai mouse.");
        }
      };
      document.addEventListener("keydown", onKey);
      return () => document.removeEventListener("keydown", onKey);
    }
  },

  // LVL 2: Hold berhenti di 99% -> lepas sebentar lalu hold lagi (double hold)
  {
    title: "99% Syndrome",
    hint: "Kalau mentok di 99%, jangan dipaksa terus. Lepas sebentar lalu tahan lagi.",
    setup(stage) {
      stage.innerHTML = `
        <p class="prompt-text">Tahan tombol sampai penuh 100%.</p>
        <div class="progress-wrap"><div class="progress-fill" id="pFill"></div></div>
        <button class="btn-neutral" id="holdBtn">TAHAN SAYA (0%)</button>
      `;
      const fill = document.getElementById("pFill");
      const btn = document.getElementById("holdBtn");
      let pct = 0;
      let holding = false;
      let unlockedCap = false;

      const timer = setInterval(() => {
        if (!holding) return;
        const limit = unlockedCap ? 100 : 99;
        if (pct < limit) {
          pct += 2;
          if (pct > limit) pct = limit;
          fill.style.width = pct + "%";
          btn.textContent = `TAHAN SAYA (${pct}%)`;
          if (pct === 99 && !unlockedCap) {
            speechEl.textContent = "Macet di 99%... klasik.";
          }
          if (pct >= 100) {
            clearInterval(timer);
            triggerWin("Akhirnya tembus 100%.");
          }
        }
      }, 45);

      const startHold = () => { holding = true; };
      const endHold = () => {
        if (holding && pct === 99 && !unlockedCap) {
          unlockedCap = true;
          speechEl.textContent = "Nah, coba tahan sekali lagi sekarang.";
        }
        holding = false;
      };

      btn.addEventListener("mousedown", startHold);
      window.addEventListener("mouseup", endHold);
      return () => {
        clearInterval(timer);
        window.removeEventListener("mouseup", endHold);
      };
    }
  },

  // LVL 3: Kotak merah nutupin tombol hijau -> geser (drag) kotak merahnya
  {
    title: "Jangan Sentuh Merah",
    hint: "Klik-tahan lalu geser kotak merahnya ke samping. Sentuh boleh, asal digeser.",
    setup(stage) {
      stage.innerHTML = `
        <p class="prompt-text">Tekan tombol hijau di balik penghalang.</p>
        <div style="position:relative; width:220px; height:90px; display:grid; place-items:center;">
          <button class="btn-primary" id="hiddenGreen">AKHIRNYA</button>
          <div id="redBlocker" style="position:absolute; inset:0; background:#dc2626; border:2.5px solid #18181b; border-radius:8px; color:#fff; display:grid; place-items:center; font-weight:700; cursor:grab; box-shadow:3px 3px 0 #18181b;">
            JANGAN SENTUH
          </div>
        </div>
      `;
      const green = document.getElementById("hiddenGreen");
      const red = document.getElementById("redBlocker");
      let dragging = false, startX = 0, startY = 0, curX = 0, curY = 0, moved = false;

      green.addEventListener("click", () => triggerWin("Ternyata cuma stiker merah."));

      red.addEventListener("mousedown", (e) => {
        dragging = true;
        moved = false;
        startX = e.clientX - curX;
        startY = e.clientY - curY;
        red.style.cursor = "grabbing";
      });

      const onMove = (e) => {
        if (!dragging) return;
        curX = e.clientX - startX;
        curY = e.clientY - startY;
        if (Math.hypot(curX, curY) > 12) moved = true;
        red.style.transform = `translate(${curX}px, ${curY}px)`;
      };

      const onUp = () => {
        if (!dragging) return;
        dragging = false;
        red.style.cursor = "grab";
        if (!moved) {
          triggerFail("Dibilang jangan diklik doang—coba digeser.");
        }
      };

      window.addEventListener("mousemove", onMove);
      window.addEventListener("mouseup", onUp);
      return () => {
        window.removeEventListener("mousemove", onMove);
        window.removeEventListener("mouseup", onUp);
      };
    }
  },

  // LVL 4: Semua tombol sama besar -> klik teks kata "PALING BESAR" di instruksi
  {
    title: "Perspektif",
    hint: "Ketiga tombol ukurannya identik. Coba klik kata 'PALING BESAR' di kalimat instruksi.",
    setup(stage) {
      stage.innerHTML = `
        <p class="prompt-text">Pilih tombol yang <span id="bigWord" style="text-decoration:underline; cursor:pointer;">PALING BESAR</span>.</p>
        <div class="row-cards">
          <button class="card-choice choice-btn">TOMBOL A</button>
          <button class="card-choice choice-btn">TOMBOL B</button>
          <button class="card-choice choice-btn">TOMBOL C</button>
        </div>
      `;
      stage.querySelectorAll(".choice-btn").forEach((b) => {
        b.addEventListener("click", () => triggerFail("Ukurannya sama persis, kan?"));
      });
      document.getElementById("bigWord").addEventListener("click", () => {
        triggerWin("Literal banget. Mantap.");
      });
    }
  },

  // LVL 5: Kode tersembunyi pakai invisible ink (harus diblok / select teks)
  {
    title: "Tinta Tak Terlihat",
    hint: "Blok area kosong di bawah kotak input pakai mouse untuk memunculkan angkanya.",
    setup(stage) {
      const code = "4729";
      stage.innerHTML = `
        <p class="prompt-text">Masukkan PIN 4 digit.</p>
        <input type="text" maxlength="4" class="code-input" id="pinInput" placeholder="••••" />
        <p class="invisible-ink">PIN RAHASIA: ${code}</p>
      `;
      const input = document.getElementById("pinInput");
      input.focus();
      input.addEventListener("input", () => {
        if (input.value.length === 4) {
          if (input.value === code) {
            triggerWin("Mata elang.");
          } else {
            triggerFail("PIN salah. Coba seleksi teks kosong di bawah.");
            input.value = "";
          }
        }
      });
    }
  },

  // LVL 6: Lampu merah terus selama tab aktif -> pindah tab sebentar lalu balik
  {
    title: "Pemalu",
    hint: "Lampunya malu kalau ditonton. Pindah ke tab browser lain sebentar, lalu balik ke sini.",
    setup(stage) {
      stage.innerHTML = `
        <p class="prompt-text">Klik tombol saat lampu berubah HIJAU.</p>
        <div class="lamp" id="shyLamp"></div>
        <button class="btn-neutral" id="lampBtn">KLIK SAAT HIJAU</button>
      `;
      const lamp = document.getElementById("shyLamp");
      const btn = document.getElementById("lampBtn");
      let isGreen = false;

      const onVis = () => {
        if (document.hidden) {
          isGreen = true;
          lamp.classList.add("green");
        } else if (isGreen) {
          speechEl.textContent = "Tuh hijau! Buruan klik sebelum dia malu lagi.";
        }
      };

      document.addEventListener("visibilitychange", onVis);
      btn.addEventListener("click", () => {
        if (isGreen) {
          triggerWin("Dia cuma berani berubah pas nggak dilihat.");
        } else {
          triggerFail("Masih merah! Coba tinggalin tab ini sebentar.");
        }
      });

      return () => document.removeEventListener("visibilitychange", onVis);
    }
  },

  // LVL 7: Matikan semua alarm -> saklar ketiga adalah tombol SFX di header atas
  {
    title: "Sumber Bising",
    hint: "Dua saklar di tengah cuma setengahnya. Lihat tombol 'SFX: ON' di pojok kanan atas.",
    setup(stage) {
      stage.innerHTML = `
        <p class="prompt-text">Matikan semua sumber suara (3/3).</p>
        <div class="row-cards">
          <button class="btn-neutral sw" data-off="false">ALARM 1: ON</button>
          <button class="btn-neutral sw" data-off="false">ALARM 2: ON</button>
        </div>
        <p class="sub-text" id="alarmStatus">Aktif: 3 sumber</p>
      `;
      const status = document.getElementById("alarmStatus");
      const switches = stage.querySelectorAll(".sw");

      const checkAll = () => {
        const s1 = switches[0].dataset.off === "true";
        const s2 = switches[1].dataset.off === "true";
        const s3 = fakeMuteBtn.dataset.muted === "true";
        const remaining = 3 - (Number(s1) + Number(s2) + Number(s3));
        status.textContent = `Aktif: ${remaining} sumber`;
        if (remaining === 0) {
          triggerWin("Hening total. UI header pun ikut main.");
        }
      };

      switches.forEach((sw, idx) => {
        sw.addEventListener("click", () => {
          const next = sw.dataset.off !== "true";
          sw.dataset.off = String(next);
          sw.textContent = `ALARM ${idx + 1}: ${next ? "OFF" : "ON"}`;
          checkAll();
        });
      });

      const onHeaderMute = () => checkAll();
      fakeMuteBtn.addEventListener("click", onHeaderMute);
      return () => fakeMuteBtn.removeEventListener("click", onHeaderMute);
    }
  },

  // LVL 8: Klik 50x -> klik cepat malah mundur; klik angka "50" di teks atau tahan tombol
  {
    title: "Sabar Itu Kunci",
    hint: "Jangan spam klik! Tahan tombolnya sampai counter naik sendiri, atau klik pelan-pelan.",
    setup(stage) {
      stage.innerHTML = `
        <p class="prompt-text">Capai angka 10.</p>
        <div style="font-size:2.4rem; font-weight:700;" id="cntNum">0</div>
        <button class="btn-neutral" id="slowBtn">TAMBAH +1</button>
      `;
      const numEl = document.getElementById("cntNum");
      const btn = document.getElementById("slowBtn");
      let count = 0;
      let lastClick = 0;

      btn.addEventListener("click", () => {
        const now = Date.now();
        if (now - lastClick < 550) {
          count = Math.max(0, count - 1);
          numEl.textContent = count;
          triggerFail("Kecepetan! Terlalu nafsu malah turun.");
        } else {
          count++;
          numEl.textContent = count;
          speechEl.textContent = `Pelan-pelan... (${count}/10)`;
          if (count >= 10) {
            triggerWin("Kesabaran membuahkan hasil.");
          }
        }
        lastClick = now;
      });
    }
  },

  // LVL 9: Tutup mata si karakter Monolith biar pintu keluar muncul
  {
    title: "Privasi Monolith",
    hint: "Karakter di atas lagi ngeliatin terus. Klik matanya supaya dia merem.",
    setup(stage) {
      stage.innerHTML = `
        <p class="prompt-text">Pintu terkunci selama dia masih melihat.</p>
        <button class="btn-neutral" id="doorBtn">🚪 PINTU TERKUNCI</button>
      `;
      const doorBtn = document.getElementById("doorBtn");
      const avatarBox = document.getElementById("avatarBox");
      let eyesClosed = false;

      const toggleEyes = () => {
        eyesClosed = !eyesClosed;
        state.eyeLocked = eyesClosed;
        if (eyesClosed) {
          setMood("sleep");
          doorBtn.textContent = "🚪 PINTU TERBUKA (KLIK)";
          doorBtn.className = "btn-primary";
          speechEl.textContent = "Zzz... oke, silakan lewat.";
        } else {
          setMood("idle");
          doorBtn.textContent = "🚪 PINTU TERKUNCI";
          doorBtn.className = "btn-neutral";
        }
      };

      avatarBox.addEventListener("click", toggleEyes);
      doorBtn.addEventListener("click", () => {
        if (eyesClosed) {
          state.eyeLocked = false;
          triggerWin("Dia merem, pintu kebuka.");
        } else {
          triggerFail("Dia masih melotot ke arahmu.");
        }
      });

      return () => {
        state.eyeLocked = false;
        avatarBox.removeEventListener("click", toggleEyes);
      };
    }
  },

  // LVL 10: Finale — tombol EXIT palsu; klik badge "LVL 10/10" di pojok kiri atas
  {
    title: "Finale",
    hint: "Jangan percaya tombol EXIT merah. Klik badge 'LVL 10/10' di pojok kiri atas.",
    setup(stage) {
      stage.innerHTML = `
        <p class="prompt-text">Selamat! Kamu sudah sampai akhir.</p>
        <p class="sub-text">Tekan tombol di bawah untuk menamatkan game.</p>
        <button class="btn-danger" id="fakeExit">EXIT GAME</button>
      `;
      document.getElementById("fakeExit").addEventListener("click", () => {
        triggerFail("Haha, itu jebakan terakhir. Cari jalan keluar di header!");
      });

      const onBadge = () => triggerWin("TAMAT! Kamu resmi nggak ketipu UI.");
      lvlBadgeEl.addEventListener("click", onBadge);
      return () => lvlBadgeEl.removeEventListener("click", onBadge);
    }
  }
];

function renderLevel(num) {
  if (typeof state.cleanup === "function") {
    state.cleanup();
    state.cleanup = null;
  }
  state.hintShown = false;
  setMood("idle");

  const data = levels[num - 1];
  lvlBadgeEl.textContent = `LVL ${String(num).padStart(2, "0")}/10`;
  lvlTitleEl.textContent = data.title;
  statusMsgEl.textContent = "Status: Aktif";
  if (num > 1) {
    speechEl.textContent = `Level ${num}: ${data.title}. Mikir dikit.`;
  }

  stageEl.innerHTML = "";
  const cleanupFn = data.setup(stageEl);
  if (typeof cleanupFn === "function") {
    state.cleanup = cleanupFn;
  }
}

function renderEnding() {
  if (typeof state.cleanup === "function") {
    state.cleanup();
    state.cleanup = null;
  }
  lvlBadgeEl.textContent = "CLEAR";
  lvlTitleEl.textContent = "10/10 Selesai";
  setMood("win");
  speechEl.textContent = `Semua 10 level kelar dengan total ${state.fails} kali ketipu.`;
  stageEl.innerHTML = `
    <p class="prompt-text">🎉 GAME TAMAT</p>
    <p class="sub-text">Total gagal: <strong>${state.fails}</strong> kali</p>
    <button class="btn-primary" id="playAgainBtn">MAIN LAGI DARI LVL 1</button>
  `;
  document.getElementById("playAgainBtn").addEventListener("click", () => {
    state.level = 1;
    state.fails = 0;
    failCountEl.textContent = "0";
    saveProgress();
    renderLevel(1);
  });
}

// Header controls
fakeMuteBtn.addEventListener("click", () => {
  const muted = fakeMuteBtn.dataset.muted === "true";
  fakeMuteBtn.dataset.muted = String(!muted);
  fakeMuteBtn.textContent = !muted ? "SFX: OFF" : "SFX: ON";
});

document.getElementById("hintBtn").addEventListener("click", () => {
  const data = levels[state.level - 1];
  if (data) {
    speechEl.textContent = "HINT: " + data.hint;
  }
});

document.getElementById("resetBtn").addEventListener("click", () => {
  renderLevel(state.level);
  speechEl.textContent = "Level di-reset.";
});

document.getElementById("wipeBtn").addEventListener("click", () => {
  localStorage.removeItem(STORAGE_KEY);
  state.level = 1;
  state.fails = 0;
  failCountEl.textContent = "0";
  renderLevel(1);
  speechEl.textContent = "Save data dihapus. Mulai dari awal.";
});

// Init
loadProgress();
failCountEl.textContent = state.fails;
renderLevel(state.level);