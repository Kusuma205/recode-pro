// --- ANTI-NaN INITIALIZER ---
if (localStorage.getItem("eatTime") === "NaN:NaN" || !localStorage.getItem("eatTime")) {
    localStorage.clear();
    localStorage.setItem("eatTime", "12:00");
    localStorage.setItem("fastTime", "20:00");
}

const BioSystem = {
    state: {
        level: parseInt(localStorage.getItem("level")) || 1,
        exp: parseInt(localStorage.getItem("exp")) || 0,
        kcal: parseInt(localStorage.getItem("kcal")) || 0,
        streak: parseInt(localStorage.getItem("streak")) || 1,
        eatTime: localStorage.getItem("eatTime") || "12:00",
        fastTime: localStorage.getItem("fastTime") || "20:00",
        env: localStorage.getItem("env") || "auto",
        theme: localStorage.getItem("theme") || "dark",
        workoutLog: JSON.parse(localStorage.getItem("workoutLog") || "[]"),
        completedToday: JSON.parse(localStorage.getItem("completedToday") || "[]")
    },

    restInterval: null,

    init: function () {
        this.applyTheme();
        this.updateUI();
        this.loop();
    },

    // --- SYSTEM CONTROLS ---
    toggleMenu: () => document.getElementById("burgerMenu").classList.toggle("hidden"),
    toggleIFSettings: () => document.getElementById("settingsModal").classList.toggle("hidden"),

    cycleEnv: function () {
        this.state.env = this.state.env === "auto" ? "manual" : "auto";
        this.saveData();
        this.updateUI();
        this.applyTheme(); // Tambahan wajib
    },

    toggleTheme: function () {
        this.state.theme = this.state.theme === "dark" ? "light" : "dark";
        this.saveData(); this.applyTheme();
    },

    applyTheme: function () {
        document.body.setAttribute("data-theme", this.state.theme);
        document.body.setAttribute("data-env", this.state.env);
        const label = document.getElementById("themeBtnLabel");
        if (label) label.innerText = this.state.theme.toUpperCase();
    },

    // --- CORE LOGIC ---
    submitManualLap: function (e) {
        const val = parseInt(document.getElementById("manualLapInput").value);
        if (val > 0) {
            const gain = val * 15;
            this.state.exp += gain;
            this.state.kcal += (val * 12);
            this.logActivity(`Lapangan (${val} Lap)`, gain);
            this.spawnFloatingText(e, `+${gain} XP`, "#10b981");
            document.getElementById("manualLapInput").value = "";
            this.saveData(); this.updateUI(); this.startRest(30);
        }
    },

    startRest: function (seconds) {
        const overlay = document.getElementById("restOverlay");
        const display = document.getElementById("restTimerDisplay");
        let timeLeft = seconds;
        overlay.classList.remove("hidden"); overlay.classList.add("flex");
        display.innerText = timeLeft;
        clearInterval(this.restInterval);
        this.restInterval = setInterval(() => {
            timeLeft--; display.innerText = timeLeft;
            if (timeLeft <= 0) this.skipRest();
        }, 1000);
    },

    skipRest: function () {
        clearInterval(this.restInterval);
        document.getElementById("restOverlay").classList.add("hidden");
        document.getElementById("restOverlay").classList.remove("flex");
    },

    updateUI: function () {
        const maxExp = this.state.level * 100;
        while (this.state.exp >= maxExp) { this.state.exp -= maxExp; this.state.level++; }

        document.getElementById("levelText").innerText = `LV ${this.state.level}`;
        document.getElementById("expValueDisplay").innerText = `${this.state.exp} / ${maxExp} XP`;
        const percent = (this.state.exp / maxExp) * 100;
        document.getElementById("expPercentDisplay").innerText = `${Math.floor(percent)}%`;
        document.getElementById("expBar").style.width = `${percent}%`;
        document.getElementById("kcalText").innerText = Math.floor(this.state.kcal);
        document.getElementById("streakCount").innerText = this.state.streak;
        document.getElementById("envDisplay").innerText = this.state.env.toUpperCase();
        document.getElementById("envBtnLabel").innerText = this.state.env.toUpperCase();

        // One-Time Trigger / Pengunci Tombol
        this.state.completedToday.forEach(id => {
            const btn = document.getElementById(id);
            if (btn) btn.classList.add("workout-done");
        });
    },

    // --- DATA & EXPORT ---
    logActivity: function (name, xp) {
        this.state.workoutLog.push({
            date: new Date().toLocaleDateString(),
            time: new Date().toLocaleTimeString(),
            activity: name,
            xp: xp
        });
        if (this.state.workoutLog.length > 100) this.state.workoutLog.shift();
        this.saveData();
    },

    exportToExcel: function () {
        let csv = "Tanggal,Jam,Aktivitas,XP\n";
        this.state.workoutLog.forEach(l => { csv += `${l.date},${l.time},${l.activity},${l.xp}\n`; });
        const blob = new Blob([csv], { type: "text/csv" });
        const a = document.createElement("a");
        a.href = window.URL.createObjectURL(blob);
        a.download = `BioOS_Report_${new Date().toLocaleDateString()}.csv`;
        a.click();
    },

    saveAutoSettings: function () {
        const val = document.getElementById("inputEatTime").value;
        if (val) {
            this.state.eatTime = val;
            const [h, m] = val.split(":").map(Number);
            this.state.fastTime = `${String((h + 8) % 24).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
            this.saveData(); location.reload();
        }
    },

    previewAutoFast: function () {
        const val = document.getElementById("inputEatTime").value;
        if (!val) return;
        const [h, m] = val.split(":").map(Number);
        document.getElementById("previewFastTime").innerText = `${String((h + 8) % 24).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    },

    saveData: function () {
        Object.keys(this.state).forEach(k => {
            localStorage.setItem(k, typeof this.state[k] === "object" ? JSON.stringify(this.state[k]) : this.state[k]);
        });
    },

    resetData: () => { if (confirm("Hard Reset Data? Semua memori akan dihapus.")) { localStorage.clear(); location.reload(); } },

    spawnFloatingText: function (e, text, color) {
        const el = document.createElement("div");
        el.innerText = text; el.className = "xp-float";
        el.style.left = `${e.clientX}px`; el.style.top = `${e.clientY}px`; el.style.color = color;
        document.body.appendChild(el);
        setTimeout(() => el.remove(), 800);
    },

    loop: function () {
        setInterval(() => {
            const now = new Date();
            document.getElementById("digitalClock").innerText = now.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });

            // Fasting Engine
            const [eH, eM] = this.state.eatTime.split(":").map(Number);
            const [fH, fM] = this.state.fastTime.split(":").map(Number);
            let eatS = new Date(now).setHours(eH, eM, 0, 0);
            let fastS = new Date(now).setHours(fH, fM, 0, 0);
            let target = (now >= eatS && now < fastS) ? fastS : (now >= fastS ? eatS + 86400000 : eatS);

            const diff = target - now;

            // ANTI NaN Logic
            if (isNaN(diff)) {
                document.getElementById("windowTimer").innerText = "SET TIME";
                return;
            }

            const h = Math.floor(diff / 3600000); const m = Math.floor((diff % 3600000) / 60000); const s = Math.floor((diff % 60000) / 1000);
            document.getElementById("windowTimer").innerText = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
            document.getElementById("fastingStatus").innerText = (now >= eatS && now < fastS) ? "PHASE: EATING" : "PHASE: FASTING";

            // Auto Phase Detective
            if (this.state.env === "auto") {
                const hr = now.getHours();
                const phase = (hr >= 5 && hr < 11) ? "morning" : (hr >= 11 && hr < 15) ? "afternoon" : (hr >= 15 && hr < 19) ? "golden" : "night";
                document.body.setAttribute("data-phase", phase);
                document.getElementById("phaseIcon").innerText = (phase === "night") ? "🌙" : (phase === "morning") ? "🌅" : "☀️";
            }
        }, 1000);
    }
};

const BioForge = {
    trigger: function (e, id, name, xp, kcal, rest, color) {
        if (BioSystem.state.completedToday.includes(id)) return;

        BioSystem.state.completedToday.push(id);
        BioSystem.state.exp += xp;
        BioSystem.state.kcal += kcal;
        BioSystem.logActivity(name, xp);
        BioSystem.spawnFloatingText(e, `+${xp} XP`, color);
        BioSystem.saveData();
        BioSystem.updateUI();
        BioSystem.startRest(rest);
    }
};

// --- GPS TRACKER ENGINE ---
const BioTracker = {
    watchId: null,
    startTime: null,
    distance: 0,
    lastPos: null,
    timerInterval: null,
    isTracking: false,

    start: function () {
        if (!navigator.geolocation) {
            alert("Sistem operasi/browser tidak mendukung akses GPS.");
            return;
        }

        this.isTracking = true;
        this.distance = 0;
        this.startTime = Date.now();
        this.lastPos = null;

        document.getElementById("btnStartTrack").classList.add("hidden");
        document.getElementById("btnStopTrack").classList.remove("hidden");
        document.getElementById("gpsIndicator").classList.replace("bg-slate-500", "bg-blue-500");
        document.getElementById("gpsIndicator").classList.add("animate-ping");

        this.watchId = navigator.geolocation.watchPosition(
            (pos) => this.updatePosition(pos),
            (err) => {
                alert("GPS Error: " + err.message + ". Pastikan Izin Lokasi aktif.");
                this.stop(false);
            },
            { enableHighAccuracy: true, maximumAge: 0, timeout: 5000 }
        );

        this.timerInterval = setInterval(() => this.updateDisplay(), 1000);
    },

    updatePosition: function (pos) {
        if (!this.lastPos) {
            this.lastPos = pos.coords;
            return;
        }
        const d = this.haversine(this.lastPos.latitude, this.lastPos.longitude, pos.coords.latitude, pos.coords.longitude);
        if (d > 0.005) {
            this.distance += d;
            this.lastPos = pos.coords;
        }
    },

    haversine: function (lat1, lon1, lat2, lon2) {
        const R = 6371;
        const dLat = (lat2 - lat1) * Math.PI / 180;
        const dLon = (lon2 - lon1) * Math.PI / 180;
        const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLon / 2) * Math.sin(dLon / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return R * c;
    },

    updateDisplay: function () {
        const elapsed = Math.floor((Date.now() - this.startTime) / 1000);
        const m = Math.floor(elapsed / 60);
        const s = elapsed % 60;

        document.getElementById("trackTime").innerText = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
        document.getElementById("trackDist").innerText = this.distance.toFixed(2);

        if (this.distance > 0) {
            const paceMins = (elapsed / 60) / this.distance;
            const pM = Math.floor(paceMins);
            const pS = Math.floor((paceMins - pM) * 60);
            document.getElementById("trackPace").innerText = `${pM}'${String(pS).padStart(2, '0')}"`;
        }
    },

    stop: function (saveData = true) {
        if (!this.isTracking) return;
        this.isTracking = false;

        navigator.geolocation.clearWatch(this.watchId);
        clearInterval(this.timerInterval);

        document.getElementById("btnStartTrack").classList.remove("hidden");
        document.getElementById("btnStopTrack").classList.add("hidden");
        document.getElementById("gpsIndicator").classList.replace("bg-blue-500", "bg-slate-500");
        document.getElementById("gpsIndicator").classList.remove("animate-ping");

        if (saveData) {
            if (this.distance >= 0.1) {
                const xpGain = Math.floor(this.distance * 100);
                const kcalGain = Math.floor(this.distance * 65);
                BioSystem.state.exp += xpGain;
                BioSystem.state.kcal += kcalGain;
                BioSystem.logActivity(`Lari/Jalan (${this.distance.toFixed(2)} KM)`, xpGain);
                BioSystem.saveData();
                BioSystem.updateUI();
                alert(`Protokol Selesai! Jarak: ${this.distance.toFixed(2)} KM. Mendapatkan +${xpGain} XP`);
            } else {
                alert("Jarak terlalu pendek (< 100 meter). Sesi dibatalkan dan tidak dicatat.");
            }
        }

        document.getElementById("trackTime").innerText = "00:00";
        document.getElementById("trackDist").innerText = "0.00";
        document.getElementById("trackPace").innerText = "0'00\"";
    }
};

BioSystem.init();