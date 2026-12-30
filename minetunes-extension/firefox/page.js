// MineTunes page script (MAIN world, document_start)
// Hooks Media Session API (works on VK, Yandex Music, Spotify Web, YouTube Music)
// and falls back to site-specific DOM selectors.
(() => {
    "use strict";

    if (window.__minetunesPageLoaded) return;
    window.__minetunesPageLoaded = true;

    const MARK = "MineTunes";
    const CMD_MARK = "MineTunesCmd";
    const ms = navigator.mediaSession || null;

    // ---------- source detection ----------
    const host = location.hostname;
    let source = "unknown";
    if (/(^|\.)vk\.(com|ru)$/.test(host)) source = "vk";
    else if (/^music\.yandex\./.test(host)) source = "yandex";
    else if (host === "open.spotify.com") source = "spotify";
    else if (host === "music.youtube.com") source = "ytmusic";
    else if (/(^|\.)soundcloud\.com$/.test(host)) source = "soundcloud";

    // ---------- mediaSession hooks ----------
    const handlers = Object.create(null);
    let posState = null;

    if (ms) {
        try {
            const origSetActionHandler = ms.setActionHandler.bind(ms);
            ms.setActionHandler = function (action, handler) {
                handlers[action] = typeof handler === "function" ? handler : null;
                try {
                    return origSetActionHandler(action, handler);
                } catch (e) {
                    return undefined;
                }
            };
        } catch (e) { /* ignore */ }

        try {
            if (typeof ms.setPositionState === "function") {
                const origSetPositionState = ms.setPositionState.bind(ms);
                ms.setPositionState = function (state) {
                    if (state && typeof state === "object") {
                        posState = {
                            duration: Number(state.duration) || 0,
                            position: Number(state.position) || 0,
                            rate: Number(state.playbackRate) || 1,
                            at: performance.now()
                        };
                    } else {
                        posState = null;
                    }
                    try {
                        return origSetPositionState(state);
                    } catch (e) {
                        return undefined;
                    }
                };
            }
        } catch (e) { /* ignore */ }
    }

    // ---------- DOM helpers ----------
    function isVisible(el) {
        if (!el || !el.getClientRects) return false;
        try {
            return el.getClientRects().length > 0;
        } catch (e) {
            return false;
        }
    }

    function labelOf(el) {
        return String(
            el.getAttribute("aria-label") ||
            el.getAttribute("title") ||
            el.innerText ||
            ""
        ).trim();
    }

    function findButtonBySelectors(selectors) {
        for (const sel of selectors) {
            let list;
            try {
                list = document.querySelectorAll(sel);
            } catch (e) {
                continue;
            }
            for (const el of list) {
                const btn = (el.closest && el.closest("button,[role=button]")) || el;
                if (isVisible(btn) && !btn.disabled) return btn;
            }
        }
        return null;
    }

    function findButtonByLabel(re, excludeRe) {
        const list = document.querySelectorAll("button,[role=button]");
        for (const b of list) {
            if (!isVisible(b) || b.disabled) continue;
            const label = labelOf(b);
            if (!label) continue;
            if (excludeRe && excludeRe.test(label)) continue;
            if (re.test(label)) return b;
        }
        return null;
    }

    const SITE = {
        vk: {
            play: ['button[aria-label="Воспроизвести"]', 'button[aria-label="Пауза"]', 'button[aria-label="Приостановить"]', 'button[aria-label="Play"]', 'button[aria-label="Pause"]'],
            toggle: ['button[aria-label="Воспроизвести"]', 'button[aria-label="Пауза"]', 'button[aria-label="Приостановить"]', 'button[aria-label="Play"]', 'button[aria-label="Pause"]'],
            next: ['button[aria-label="Следующая аудиозапись"]', 'button[aria-label="Next"]'],
            prev: ['button[aria-label="Предыдущая аудиозапись"]', 'button[aria-label="Previous"]'],
            like: ['button[aria-label="Нравится"]', 'button[aria-label="Мне нравится"]', '[data-testid="music_like_button"]', 'button[data-testid*="like" i]', 'button[class*="audio_pl__like"]', 'button[class*="like" i]']
        },
        yandex: {
            play: ['[class*="PlayerControls"] button[aria-label="Воспроизведение"]', '[class*="PlayerControls"] button[aria-label="Воспроизвести"]', '[class*="PlayerControls"] button[aria-label="Пауза"]', '[class*="PlayerControls"] button[aria-label="Play"]', '[class*="PlayerControls"] button[aria-label="Pause"]', '[class*="PlayerBar"] button[aria-label="Воспроизведение"]', '[class*="PlayerBar"] button[aria-label="Пауза"]'],
            toggle: ['[class*="PlayerControls"] button[aria-label="Воспроизведение"]', '[class*="PlayerControls"] button[aria-label="Воспроизвести"]', '[class*="PlayerControls"] button[aria-label="Пауза"]', '[class*="PlayerControls"] button[aria-label="Play"]', '[class*="PlayerControls"] button[aria-label="Pause"]', '[class*="PlayerBar"] button[aria-label="Воспроизведение"]', '[class*="PlayerBar"] button[aria-label="Пауза"]', 'button.player-controls__btn_play'],
            next: ['[class*="PlayerControls"] button[aria-label="Следующая песня"]', '[class*="PlayerControls"] button[aria-label="Следующая"]', '[class*="PlayerControls"] button[aria-label="Следующий трек"]', '[class*="PlayerControls"] button[aria-label="Next"]', 'button[aria-label="Следующая"]', 'button[aria-label="Следующий трек"]', 'button[aria-label="Next"]', 'button[data-test-id="NEXT_TRACK_BUTTON"]', 'button.player-controls__btn_next'],
            prev: ['[class*="PlayerControls"] button[aria-label="Предыдущая песня"]', '[class*="PlayerControls"] button[aria-label="Предыдущая"]', '[class*="PlayerControls"] button[aria-label="Предыдущий трек"]', '[class*="PlayerControls"] button[aria-label="Previous"]', 'button[aria-label="Предыдущая"]', 'button[aria-label="Предыдущий трек"]', 'button[aria-label="Previous"]', 'button[data-test-id="PREV_TRACK_BUTTON"]', 'button.player-controls__btn_prev'],
            like: ['[class*="PlayerBar"] button[aria-label="Нравится"]', '[class*="PlayerBar"] button[aria-label="Like"]', '[class*="PlayerBar"] button[aria-pressed]', '[class*="PlayerControls"] button[aria-label="Нравится"]', 'button[aria-label="Нравится"]', 'button[aria-label*="like" i]', 'button[data-test-id="LIKE_BUTTON"]', 'button[class*="LikeButton" i]', 'button[class*="player-controls__like" i]']
        },
        spotify: {
            play: ['button[data-testid="control-button-playpause"]', 'button[data-testid="control-button-play"]', 'button[data-testid="control-button-pause"]'],
            toggle: ['button[data-testid="control-button-playpause"]'],
            next: ['button[data-testid="control-button-skip-forward"]'],
            prev: ['button[data-testid="control-button-skip-back"]'],
            like: ['button[data-testid="add-button"]', 'button[data-testid="remove-button"]', 'button[aria-label*="Liked Songs" i]', 'button[aria-label*="Save to" i]']
        },
        ytmusic: {
            play: ['#play-pause-button', 'button[aria-label="Play"]', 'button[aria-label="Pause"]', '.play-pause-button'],
            toggle: ['#play-pause-button', 'button[aria-label="Play"]', 'button[aria-label="Pause"]'],
            next: ['.next-button', 'button[aria-label="Next song"]'],
            prev: ['.previous-button', 'button[aria-label="Previous song"]'],
            like: ['ytmusic-like-button-renderer button[aria-label*="like" i]', '#like-button button', '#button-shape-like button', 'button[aria-label*="like" i]']
        },
        soundcloud: {
            play: ['.playControls__play', 'button[title="Play"]', 'button[title="Pause"]', 'button[aria-label="Play"]', 'button[aria-label="Pause"]'],
            toggle: ['.playControls__play', 'button[title="Play"]', 'button[title="Pause"]', 'button[aria-label="Play"]', 'button[aria-label="Pause"]'],
            next: ['.skipControl__next', '.playControls__next', 'button[title="Next"]', 'button[aria-label="Next"]'],
            prev: ['.skipControl__previous', '.playControls__prev', 'button[title="Previous"]', 'button[aria-label="Previous"]'],
            like: ['.playbackSoundBadge__like', 'button[title="Like"]', 'button[title="Unlike"]', 'button[aria-label="Like"]', 'button[aria-label="Unlike"]']
        }
    };

    function siteCfg() {
        return SITE[source] || null;
    }

    function readLiked(btn) {
        if (!btn) return false;
        const ariaPressed = btn.getAttribute("aria-pressed");
        const ariaChecked = btn.getAttribute("aria-checked");
        const ariaLabel = String(btn.getAttribute("aria-label") || btn.getAttribute("title") || "");
        const testId = String(btn.getAttribute("data-testid") || btn.getAttribute("data-test-id") || "");
        const cls = typeof btn.className === "string" ? btn.className : "";
        const innerCls = (btn.querySelector && btn.querySelector("[class]") && btn.querySelector("[class]").getAttribute("class")) || "";
        const allCls = cls + " " + innerCls;
        if (ariaPressed === "true" || ariaChecked === "true") return true;
        if (/remove|unlike|убрать|не нравится/i.test(ariaLabel)) return true;
        if (/remove|-active-|liked/i.test(testId)) return true;
        if (/(^|[\s_-])(active|liked|is-active|is-active-|selected|pressed|like_active|liked_)/i.test(allCls)) return true;
        if (btn.closest && btn.closest('ytmusic-like-button-renderer[like-status="LIKE"]')) return true;
        return false;
    }

    function findLikeButton() {
        const cfg = siteCfg();
        if (!cfg) return null;
        let btn = findButtonBySelectors(cfg.like);
        if (btn) return btn;
        // Generic fallback for Russian/English like labels
        btn = findButtonByLabel(/нравится|like/i, /не нравится|unlike|remove|dislike/i);
        return btn;
    }

    // ---------- media element helpers ----------
    // Track every media element that ever started playing (also detached ones like new Audio())
    const trackedMedia = [];

    function trackMedia(el) {
        if (!el || typeof el !== "object") return;
        if (trackedMedia.indexOf(el) === -1) trackedMedia.push(el);
    }

    let volumeTargetRef = () => volumeTarget;

    try {
        const mediaProto = window.HTMLMediaElement && window.HTMLMediaElement.prototype;
        if (mediaProto && typeof mediaProto.play === "function") {
            const origPlay = mediaProto.play;
            mediaProto.play = function (...args) {
                try {
                    trackMedia(this);
                    const target = volumeTargetRef();
                    if (target !== null) {
                        this.volume = target;
                        if (this.muted && target > 0) this.muted = false;
                    }
                } catch (e) { /* ignore */ }
                return origPlay.apply(this, args);
            };
        }
    } catch (e) { /* ignore */ }

    // Track audio elements as soon as they are created (even before play)
    try {
        const OrigAudio = window.Audio;
        if (typeof OrigAudio === "function") {
            const WrappedAudio = function (...args) {
                const el = new OrigAudio(...args);
                try {
                    trackMedia(el);
                } catch (e) { /* ignore */ }
                return el;
            };
            WrappedAudio.prototype = OrigAudio.prototype;
            window.Audio = WrappedAudio;
        }
    } catch (e) { /* ignore */ }

    try {
        const origCreateElement = Document.prototype.createElement;
        Document.prototype.createElement = function (tag, ...rest) {
            const el = origCreateElement.call(this, tag, ...rest);
            try {
                const name = String(tag).toLowerCase();
                if (name === "audio" || name === "video") trackMedia(el);
            } catch (e) { /* ignore */ }
            return el;
        };
    } catch (e) { /* ignore */ }

    function normalizeUrl(url) {
        if (!url) return "";
        let s = String(url).trim();
        if (s.indexOf("//") === 0) s = "https:" + s;
        return s;
    }

    function mediaElements() {
        const list = [...document.querySelectorAll("audio, video")];
        for (const el of trackedMedia) {
            if (list.indexOf(el) === -1) list.push(el);
        }
        return list;
    }

    function activeMedia() {
        let best = null;
        let bestScore = -1;
        for (const el of mediaElements()) {
            const dur = Number.isFinite(el.duration) ? el.duration : 0;
            let score = 0;
            if (!el.paused && !el.ended) score += 4;
            if (dur > 0) score += 2;
            if (el.currentTime > 0) score += 1;
            if (el.readyState >= 2) score += 1;
            if (score > bestScore) {
                bestScore = score;
                best = el;
            }
        }
        return bestScore > 0 ? best : null;
    }

    let volumeTarget = null;
    volumeTargetRef = () => volumeTarget;

    function applyVolume(v) {
        volumeTarget = Math.max(0, Math.min(1, v));
        for (const el of mediaElements()) {
            try {
                el.volume = volumeTarget;
                if (el.muted && volumeTarget > 0) el.muted = false;
            } catch (e) { /* ignore */ }
        }
    }

    // ---------- track info ----------
    function readCover(metadata) {
        if (!metadata || !metadata.artwork || !metadata.artwork.length) return "";
        const arts = [...metadata.artwork].filter(a => a && a.src);
        if (!arts.length) return "";
        let best = null;
        let bestDiff = Infinity;
        for (const a of arts) {
            const sizes = String(a.sizes || "").split(/\s+/).map(s => parseInt(s, 10)).filter(n => n > 0);
            const size = sizes.length ? Math.max(...sizes) : 0;
            const diff = size ? Math.abs(size - 512) : 600;
            if (diff < bestDiff) {
                bestDiff = diff;
                best = a;
            }
        }
        return best ? normalizeUrl(best.src) : "";
    }

    function coverFromNode(root) {
        if (!root) return "";
        try {
            if (root.tagName === "IMG" && root.src) return normalizeUrl(root.src);
            const img = root.querySelector ? root.querySelector("img") : null;
            if (img && img.src) return normalizeUrl(img.src);
            const nodes = [root];
            if (root.querySelectorAll) {
                for (const el of root.querySelectorAll("[style*='background']")) nodes.push(el);
            }
            for (const el of nodes) {
                const style = (el.getAttribute && el.getAttribute("style")) || "";
                const m = /background(?:-image)?\s*:[^;]*url\(["']?([^"')]+)["']?\)/i.exec(style);
                if (m && m[1]) return normalizeUrl(m[1]);
            }
        } catch (e) { /* ignore */ }
        return "";
    }

    function domTrackFallback() {
        // VK player fallback: track text lives in a li near the play/pause button
        const cfg = siteCfg();
        if (!cfg) return { title: "", artist: "" };
        const btn = findButtonBySelectors(cfg.toggle);
        if (!btn) return { title: "", artist: "" };
        const region = btn.closest("li") || btn.closest('[class*="player"]') || btn.parentElement;
        if (!region) return { title: "", artist: "" };
        const textEl = region.querySelector(".ewZ0L2, [class*='track__title'], [class*='playlist-item__title']");
        let text = textEl ? String(textEl.innerText || "").trim() : "";
        if (!text) return { title: "", artist: "" };
        const sep = text.indexOf(" — ");
        if (sep >= 0) {
            return { artist: text.slice(0, sep).trim(), title: text.slice(sep + 3).trim() };
        }
        return { title: text, artist: "" };
    }

    function soundcloudDom() {
        const result = { title: "", artist: "", cover: "", playing: null };
        try {
            const titleEl = document.querySelector(".playbackSoundBadge__titleLink, .playbackSoundBadge__title a");
            if (titleEl) {
                let rawTitle = String(titleEl.innerText || titleEl.getAttribute("title") || "");
                const lines = rawTitle.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
                if (lines.length > 1) rawTitle = lines[lines.length - 1];
                rawTitle = rawTitle.replace(/^Current track:\s*/i, "").trim();
                if (!rawTitle) rawTitle = String(titleEl.getAttribute("title") || "").trim();
                result.title = rawTitle;
            }
            const artistEl = document.querySelector(".playbackSoundBadge__lightLink, .playbackSoundBadge__titleContextContainer a");
            if (artistEl) {
                result.artist = String(artistEl.innerText || "").trim();
            }
            const avatar = document.querySelector(".playbackSoundBadge__avatar, .playbackSoundBadge__artwork");
            result.cover = coverFromNode(avatar);
            if (!result.cover) {
                const meta = document.querySelector('meta[property="og:image"]');
                if (meta) result.cover = normalizeUrl(meta.getAttribute("content") || "");
            }
            // SoundCloud avatars are small thumbnails by default, ask for the big version
            result.cover = result.cover
                .replace(/-t(50x50|60x60|67x67|120x120|200x200|240x240)\./, "-t500x500.")
                .replace(/-large\./, "-t500x500.");
            const playBtn = document.querySelector(".playControls__play");
            if (playBtn) {
                const cls = typeof playBtn.className === "string" ? playBtn.className : "";
                const label = String(playBtn.getAttribute("aria-label") || playBtn.getAttribute("title") || "");
                result.playing = /(^|\s)playing(\s|$)/.test(cls) || /pause|пауза/i.test(label);
            }
        } catch (e) { /* ignore */ }
        return result;
    }

    function collect() {
        const md = ms && ms.metadata;
        let title = md && md.title ? String(md.title) : "";
        let artist = md && md.artist ? String(md.artist) : "";
        let cover = readCover(md);
        const media = activeMedia();

        const sc = source === "soundcloud" ? soundcloudDom() : null;
        if (sc) {
            if (!title && sc.title) title = sc.title;
            if (!artist && sc.artist) artist = sc.artist;
            if (!cover && sc.cover) cover = sc.cover;
        }

        let playing;
        if (media && Number.isFinite(media.duration) && media.duration > 0) {
            // real media element is the most reliable source (Yandex playbackState can lag)
            playing = !media.paused && !media.ended;
        } else if (ms && (ms.playbackState === "playing" || ms.playbackState === "paused")) {
            playing = ms.playbackState === "playing";
        } else if (sc && sc.playing !== null) {
            playing = sc.playing;
        } else if (media) {
            playing = !media.paused && !media.ended;
        } else {
            playing = false;
        }

        if (!title && !artist) {
            const fb = domTrackFallback();
            if (fb.title || fb.artist) {
                title = fb.title;
                artist = fb.artist;
            }
        }

        let duration = 0;
        let elapsed = 0;
        if (media && Number.isFinite(media.duration) && media.duration > 0) {
            duration = media.duration;
            elapsed = Number(media.currentTime) || 0;
        } else if (posState) {
            duration = posState.duration;
            elapsed = posState.position;
            if (playing) {
                elapsed += ((performance.now() - posState.at) / 1000) * (posState.rate || 1);
            }
        }
        if (media) {
            if (!duration && Number.isFinite(media.duration)) duration = media.duration;
            if (!posState && !duration) elapsed = Number(media.currentTime) || 0;
        }
        if (duration > 0) elapsed = Math.max(0, Math.min(elapsed, duration));
        else elapsed = Math.max(0, elapsed);
        lastDuration = Number.isFinite(duration) ? duration : 0;

        let volume = volumeTarget;
        if (volume === null) {
            volume = media && Number.isFinite(media.volume) ? media.volume : 1;
        }
        volume = Math.max(0, Math.min(1, volume));

        const likeBtn = findLikeButton();
        const liked = readLiked(likeBtn);

        const active = Boolean(title || artist || playing);

        return {
            type: "PLAYER_INFO",
            source: source,
            active: active,
            title: title,
            artist: artist,
            cover: cover,
            duration: Number.isFinite(duration) ? duration : 0,
            elapsed: Number.isFinite(elapsed) ? elapsed : 0,
            playing: Boolean(playing),
            volume: volume,
            liked: liked,
            can_like: Boolean(likeBtn)
        };
    }

    let lastSent = "";
    let lastSentAt = 0;
    let lastDuration = 0;

    function emit(force) {
        let info;
        try {
            info = collect();
        } catch (e) {
            return;
        }
        const serialized = JSON.stringify(info);
        const now = performance.now();
        if (!force) {
            if (serialized === lastSent) return;
            if (now - lastSentAt < 180) return;
        }
        lastSent = serialized;
        lastSentAt = now;
        window.postMessage({ source: MARK, data: info }, "*");
    }

    // ---------- commands ----------
    function callHandler(action, details) {
        const h = handlers[action];
        if (typeof h !== "function") return false;
        try {
            h(details);
            return true;
        } catch (e) {
            return false;
        }
    }

    function togglePlayback() {
        const media = activeMedia();
        let playing;
        if (media && Number.isFinite(media.duration) && media.duration > 0) {
            playing = !media.paused && !media.ended;
        } else if (ms && (ms.playbackState === "playing" || ms.playbackState === "paused")) {
            playing = ms.playbackState === "playing";
        } else if (media) {
            playing = !media.paused && !media.ended;
        } else {
            playing = false;
        }

        // 1) Media Session handlers (Spotify, YouTube Music, VK...)
        if (playing) {
            if (callHandler("pause", { action: "pause" })) return;
        } else {
            if (callHandler("play", { action: "play" })) return;
        }

        // 2) Site's own toggle button (SoundCloud, Yandex Music: no play/pause handlers)
        const cfg = siteCfg();
        const btn = cfg && findButtonBySelectors(cfg.toggle);
        if (btn) {
            try {
                btn.click();
                return;
            } catch (e) { /* fall through */ }
        }

        // 3) Raw media element
        if (playing) {
            if (media) {
                try { media.pause(); return; } catch (e) { /* ignore */ }
            }
        } else if (media) {
            try {
                const p = media.play();
                if (p && p.catch) p.catch(() => {});
            } catch (e) { /* ignore */ }
        }
    }

    function cmdNext() {
        if (callHandler("nexttrack", { action: "nexttrack" })) return;
        const cfg = siteCfg();
        const btn = cfg && findButtonBySelectors(cfg.next);
        if (btn) {
            try { btn.click(); } catch (e) { /* ignore */ }
            return;
        }
        const generic = findButtonByLabel(/следующ|next/i, /предыдущ|previous/i);
        if (generic) {
            try { generic.click(); } catch (e) { /* ignore */ }
        }
    }

    function cmdPrevious() {
        if (callHandler("previoustrack", { action: "previoustrack" })) return;
        const cfg = siteCfg();
        const btn = cfg && findButtonBySelectors(cfg.prev);
        if (btn) {
            try { btn.click(); } catch (e) { /* ignore */ }
            return;
        }
        const generic = findButtonByLabel(/предыдущ|previous/i, /следующ|next/i);
        if (generic) {
            try { generic.click(); } catch (e) { /* ignore */ }
        }
    }

    function cmdLike() {
        const btn = findLikeButton();
        if (!btn) return;
        try {
            btn.click();
        } catch (e) {
            return;
        }
        setTimeout(() => emit(true), 250);
        setTimeout(() => emit(true), 800);
        setTimeout(() => emit(true), 1600);
    }

    function soundcloudSeekDom(t) {
        try {
            if (!(lastDuration > 0)) return;
            const bar = document.querySelector(".playbackTimeline__progressWrapper, .playbackTimeline__progressBackground");
            if (!bar) return;
            const rect = bar.getBoundingClientRect();
            if (!(rect.width > 0)) return;
            const ratio = Math.max(0, Math.min(1, t / lastDuration));
            const clientX = rect.left + rect.width * ratio;
            const clientY = rect.top + rect.height / 2;
            const opts = { bubbles: true, cancelable: true, clientX: clientX, clientY: clientY, button: 0, buttons: 1 };
            bar.dispatchEvent(new MouseEvent("mousedown", opts));
            document.dispatchEvent(new MouseEvent("mousemove", opts));
            document.dispatchEvent(new MouseEvent("mouseup", opts));
        } catch (e) { /* ignore */ }
    }

    function cmdSeek(value) {
        const t = Number(value);
        if (!Number.isFinite(t)) return;
        if (callHandler("seekto", { action: "seekto", seekTime: Math.max(0, t), fastSeek: false })) return;
        const media = activeMedia();
        if (media) {
            try {
                media.currentTime = Math.max(0, t);
                return;
            } catch (e) { /* ignore */ }
        }
        if (source === "soundcloud") soundcloudSeekDom(t);
    }

    function handleCommand(command, value) {
        if (!command) return;
        switch (command) {
            case "play_pause":
                togglePlayback();
                break;
            case "next":
                cmdNext();
                break;
            case "previous":
                cmdPrevious();
                break;
            case "like":
                cmdLike();
                break;
            case "volume":
                applyVolume(Number(value));
                break;
            case "seek":
                cmdSeek(value);
                break;
            case "request_state":
                emit(true);
                return;
            default:
                return;
        }
        setTimeout(() => emit(true), 150);
        setTimeout(() => emit(true), 600);
    }

    window.addEventListener("message", (event) => {
        if (event.source !== window) return;
        const msg = event.data;
        if (!msg || msg.source !== CMD_MARK) return;
        handleCommand(msg.command, msg.value);
    });

    // ---------- polling loop ----------
    setInterval(() => {
        try {
            emit(false);
        } catch (e) { /* ignore */ }
    }, 250);

    // Re-apply volume override if site resets media volume
    setInterval(() => {
        if (volumeTarget === null) return;
        const media = activeMedia();
        if (media && Math.abs(media.volume - volumeTarget) > 0.01) {
            try { media.volume = volumeTarget; } catch (e) { /* ignore */ }
        }
    }, 1500);

    // Debug helper available from the page console
    window.__minetunesDebug = function () {
        return {
            source: source,
            handlers: Object.keys(handlers).filter(function (k) { return typeof handlers[k] === "function"; }),
            playbackState: ms ? ms.playbackState : null,
            media: mediaElements().map(function (el) {
                return {
                    paused: el.paused,
                    t: Math.round((el.currentTime || 0) * 10) / 10,
                    d: Math.round((el.duration || 0) * 10) / 10,
                    v: el.volume
                };
            }),
            volumeTarget: volumeTarget,
            lastDuration: lastDuration
        };
    };

    console.log("MineTunes: page script loaded (" + source + ")");
})();
