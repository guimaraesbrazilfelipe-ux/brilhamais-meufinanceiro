"use strict";
(function () {
    /* ============================================================
       SEGURANÇA & PIN COM HASH SHA-256 E BLOQUEIO DE TENTATIVAS
       ============================================================ */
    async function hashPinLegacy(pin, salt) {
        const enc = new TextEncoder();
        const data = enc.encode(`${salt}:${pin}`);
        if (window.crypto && window.crypto.subtle) {
            const buf = await window.crypto.subtle.digest("SHA-256", data);
            return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, "0")).join("");
        }
        let h = 2166136261;
        for (let i = 0; i < data.length; i++) {
            h ^= data[i];
            h = Math.imul(h, 16777619);
        }
        return "fnv_" + (h >>> 0).toString(16);
    }

    async function hashPinWithSalt(pin, salt) {
        const enc = new TextEncoder();
        if (window.crypto && window.crypto.subtle && typeof window.crypto.subtle.importKey === "function") {
            const baseKey = await window.crypto.subtle.importKey(
                "raw",
                enc.encode(String(pin)),
                "PBKDF2",
                false,
                ["deriveBits"]
            );
            const bits = await window.crypto.subtle.deriveBits(
                {
                    name: "PBKDF2",
                    salt: enc.encode(String(salt)),
                    iterations: 100000,
                    hash: "SHA-256"
                },
                baseKey,
                256
            );
            const hex = Array.from(new Uint8Array(bits)).map(b => b.toString(16).padStart(2, "0")).join("");
            return "pbkdf2_" + hex;
        }
        return hashPinLegacy(pin, salt);
    }

    function generatePinSalt() {
        if (window.crypto && window.crypto.getRandomValues) {
            const arr = new Uint8Array(16);
            window.crypto.getRandomValues(arr);
            return Array.from(arr).map(b => b.toString(16).padStart(2, "0")).join("");
        }
        return Math.random().toString(36).slice(2) + Date.now().toString(36);
    }

    const MFSecurity = {
        isLockEnabled() {
            return localStorage.getItem("meuFinanceiro_app_lock_enabled") === "true";
        },

        async setLockEnabled(enabled, pin) {
            if (enabled) {
                localStorage.setItem("meuFinanceiro_app_lock_enabled", "true");
                if (pin && String(pin).trim().length >= 4) {
                    const salt = generatePinSalt();
                    const hash = await hashPinWithSalt(String(pin).trim(), salt);
                    localStorage.setItem("meuFinanceiro_app_lock_pin_salt", salt);
                    localStorage.setItem("meuFinanceiro_app_lock_pin_hash", hash);
                    localStorage.removeItem("meuFinanceiro_app_lock_pin");
                }
                if (window.MFAchievements) window.MFAchievements.check();
            } else {
                localStorage.removeItem("meuFinanceiro_app_lock_enabled");
                localStorage.removeItem("meuFinanceiro_app_lock_attempts");
                localStorage.removeItem("meuFinanceiro_app_lock_locked_until");
            }
        },

        async verifyPin(inputPin) {
            const clean = String(inputPin || "").trim();
            if (!clean) return false;
            const savedHash = localStorage.getItem("meuFinanceiro_app_lock_pin_hash");
            const savedSalt = localStorage.getItem("meuFinanceiro_app_lock_pin_salt");
            if (savedHash && savedSalt) {
                if (savedHash.startsWith("pbkdf2_")) {
                    const candidate = await hashPinWithSalt(clean, savedSalt);
                    return candidate === savedHash;
                }
                const legacyCandidate = await hashPinLegacy(clean, savedSalt);
                if (legacyCandidate === savedHash) {
                    await this.setLockEnabled(true, clean);
                    return true;
                }
                return false;
            }
            // Migração única de PIN legado em texto puro, se existir
            const legacyPin = localStorage.getItem("meuFinanceiro_app_lock_pin");
            if (legacyPin && clean === legacyPin) {
                await this.setLockEnabled(true, clean);
                return true;
            }
            return false;
        },

        checkAppLock() {
            if (!this.isLockEnabled()) return;
            if (sessionStorage.getItem("meuFinanceiro_unlocked_this_session") === "true") return;

            let overlay = document.getElementById("appLockOverlay");
            if (!overlay) {
                overlay = document.createElement("div");
                overlay.id = "appLockOverlay";
                overlay.className = "app-lock-overlay";
                overlay.setAttribute("role", "dialog");
                overlay.setAttribute("aria-modal", "true");
                overlay.setAttribute("aria-label", "BrilhaCash Bloqueado");
                overlay.innerHTML = `
                    <div class="app-lock-card">
                        <div class="app-lock-icon" aria-hidden="true">🔐</div>
                        <h2>BrilhaCash Bloqueado</h2>
                        <p>Digite seu PIN de segurança para desbloquear.</p>
                        <input type="password" id="appLockOverlayPinInput" maxlength="8" inputmode="numeric" autocomplete="off" placeholder="Digite seu PIN" class="app-lock-pin-input" autofocus>
                        <button type="button" id="btnUnlockApp" class="button button-primary" style="width: 100%; margin-top: 14px;">Desbloquear</button>
                    </div>
                `;
                document.body.appendChild(overlay);

                const pinInput = overlay.querySelector("#appLockOverlayPinInput");
                const btnUnlock = overlay.querySelector("#btnUnlockApp");

                const attemptUnlock = async () => {
                    const now = Date.now();
                    const lockedUntil = Number(localStorage.getItem("meuFinanceiro_app_lock_locked_until") || "0");
                    if (lockedUntil > now) {
                        const secs = Math.ceil((lockedUntil - now) / 1000);
                        if (typeof showToast === "function") showToast(`Muitas tentativas incorretas. Aguarde ${secs}s.`);
                        return;
                    }

                    const ok = await this.verifyPin(pinInput.value);
                    if (ok) {
                        localStorage.removeItem("meuFinanceiro_app_lock_attempts");
                        localStorage.removeItem("meuFinanceiro_app_lock_locked_until");
                        sessionStorage.setItem("meuFinanceiro_unlocked_this_session", "true");
                        overlay.remove();
                        if (typeof showToast === "function") showToast("App desbloqueado com sucesso!");
                    } else {
                        const attempts = Number(localStorage.getItem("meuFinanceiro_app_lock_attempts") || "0") + 1;
                        localStorage.setItem("meuFinanceiro_app_lock_attempts", String(attempts));
                        pinInput.value = "";
                        pinInput.style.borderColor = "#ef4444";
                        if (attempts >= 5) {
                            localStorage.setItem("meuFinanceiro_app_lock_locked_until", String(Date.now() + 30000));
                            localStorage.setItem("meuFinanceiro_app_lock_attempts", "0");
                            if (typeof showToast === "function") showToast("5 tentativas incorretas. Bloqueado por 30 segundos.");
                        } else {
                            if (typeof showToast === "function") showToast(`PIN incorreto (${attempts}/5).`);
                        }
                    }
                };

                btnUnlock.addEventListener("click", attemptUnlock);
                pinInput.addEventListener("keydown", (e) => {
                    if (e.key === "Enter") attemptUnlock();
                });
            }
        }
    };

    window.MFSecurity = MFSecurity;

    // Bloqueio automático por inatividade (10 minutos) quando o PIN está ativado
    (function setupInactivityAutoLock() {
        let timer = null;
        const TIMEOUT_MS = 10 * 60 * 1000;
        const resetTimer = () => {
            if (!MFSecurity.isLockEnabled()) return;
            clearTimeout(timer);
            timer = setTimeout(() => {
                if (MFSecurity.isLockEnabled() && sessionStorage.getItem("meuFinanceiro_unlocked_this_session") === "true") {
                    sessionStorage.removeItem("meuFinanceiro_unlocked_this_session");
                    MFSecurity.checkAppLock();
                }
            }, TIMEOUT_MS);
        };
        ["mousemove", "keydown", "click", "touchstart"].forEach(ev => {
            document.addEventListener(ev, resetTimer, { passive: true });
        });
        resetTimer();
    })();

    function setupSecurityPanelUI() {
        const toggleSwitch = document.getElementById("toggleAppLockSwitch");
        const statusPill = document.getElementById("securityStatusPill");
        const pinBox = document.getElementById("pinConfigBox");
        const pinInput = document.getElementById("appLockPinInput");
        const btnSavePin = document.getElementById("btnSaveAppLockPin");

        if (!toggleSwitch && !statusPill) return;

        const isEnabled = MFSecurity.isLockEnabled();
        if (toggleSwitch) toggleSwitch.checked = isEnabled;
        if (statusPill) {
            statusPill.textContent = isEnabled ? "Ativado ✓" : "Desativado";
            statusPill.className = isEnabled ? "status-pill status-synced" : "status-pill";
        }
        if (pinBox) {
            pinBox.style.display = isEnabled ? "block" : "none";
        }
        if (pinInput) {
            pinInput.value = "";
            pinInput.placeholder = "Digite novo PIN (mín. 4 dígitos)";
        }

        if (toggleSwitch) {
            toggleSwitch.addEventListener("change", async () => {
                const checked = toggleSwitch.checked;
                if (checked) {
                    const typedPin = pinInput ? pinInput.value.trim() : "";
                    const hasExistingHash = !!localStorage.getItem("meuFinanceiro_app_lock_pin_hash");
                    if (!hasExistingHash && typedPin.length < 4) {
                        toggleSwitch.checked = false;
                        if (pinBox) pinBox.style.display = "block";
                        if (pinInput) pinInput.focus();
                        if (typeof showToast === "function") showToast("Defina um PIN de pelo menos 4 dígitos antes de ativar.");
                        return;
                    }
                    await MFSecurity.setLockEnabled(true, typedPin.length >= 4 ? typedPin : null);
                    if (pinInput) pinInput.value = "";
                    if (statusPill) {
                        statusPill.textContent = "Ativado ✓";
                        statusPill.className = "status-pill status-synced";
                    }
                    if (pinBox) pinBox.style.display = "block";
                    if (typeof showToast === "function") showToast("Bloqueio de tela ativado!");
                } else {
                    await MFSecurity.setLockEnabled(false);
                    if (statusPill) {
                        statusPill.textContent = "Desativado";
                        statusPill.className = "status-pill";
                    }
                    if (pinBox) pinBox.style.display = "none";
                    if (typeof showToast === "function") showToast("Bloqueio de tela desativado.");
                }
            });
        }

        if (btnSavePin && pinInput) {
            btnSavePin.addEventListener("click", async () => {
                const val = pinInput.value.trim();
                if (val.length < 4) {
                    if (typeof showToast === "function") showToast("O PIN deve ter no mínimo 4 dígitos.");
                    return;
                }
                await MFSecurity.setLockEnabled(true, val);
                pinInput.value = "";
                if (typeof showToast === "function") showToast("Novo PIN salvo com hash seguro! 🔒");
            });
        }
    }
    window.MFSecurity = MFSecurity;
    window.setupSecurityPanelUI = setupSecurityPanelUI;
})();
