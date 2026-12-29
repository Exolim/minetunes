// MineTunes content script (ISOLATED world, document_start)
// Bridges window.postMessage (page.js) <-> chrome.runtime <-> background.js
(() => {
    "use strict";

    if (window.__minetunesContentLoaded) return;
    window.__minetunesContentLoaded = true;

    window.addEventListener("message", (event) => {
        if (event.source !== window) return;
        const msg = event.data;
        if (!msg || msg.source !== "MineTunes") return;
        const info = msg.data;
        if (!info || info.type !== "PLAYER_INFO") return;
        try {
            const p = chrome.runtime.sendMessage(info);
            if (p && p.catch) p.catch(() => {});
        } catch (e) { /* extension context invalidated */ }
    });

    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
        if (!message || message.type !== "MUSIC_COMMAND") return;
        window.postMessage({
            source: "MineTunesCmd",
            command: message.command,
            value: message.value
        }, "*");
        sendResponse({ success: true });
    });

    // Ask page.js to send current state immediately
    window.postMessage({ source: "MineTunesCmd", command: "request_state" }, "*");

    // Keep the background event page (and its websocket) alive: Firefox suspends
    // MV3 event pages after ~30s without extension events, websocket traffic is not counted.
    const keepAlive = () => {
        try {
            const p = chrome.runtime.sendMessage({ type: "KEEPALIVE" });
            if (p && p.catch) p.catch(() => {});
        } catch (e) { /* extension context invalidated */ }
    };
    keepAlive();
    setInterval(keepAlive, 10000);
})();
