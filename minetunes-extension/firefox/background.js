console.log("MineTunes Bridge: extension started");

const SERVER_URL = "ws://127.0.0.1:8765";

const SUPPORTED_URLS = [
    "https://vk.com/*",
    "https://*.vk.com/*",
    "https://vk.ru/*",
    "https://*.vk.ru/*",
    "https://music.yandex.ru/*",
    "https://music.yandex.com/*",
    "https://music.yandex.by/*",
    "https://music.yandex.kz/*",
    "https://music.yandex.uz/*",
    "https://open.spotify.com/*",
    "https://music.youtube.com/*",
    "https://soundcloud.com/*"
];

const COMMANDS = ["play_pause", "next", "previous", "like", "volume", "seek", "request_state"];

let socket = null;
let reconnectTimer = null;
let keepAliveTimer = null;
let lastSourceTabId = null;
let pendingMessage = null;

function connect() {
    if (
        socket &&
        (socket.readyState === WebSocket.OPEN ||
            socket.readyState === WebSocket.CONNECTING)
    ) {
        return;
    }

    console.log("MineTunes: connecting to Minecraft...");

    const ws = new WebSocket(SERVER_URL);
    socket = ws;

    ws.onopen = () => {
        console.log("MineTunes: connected to Minecraft!");

        if (reconnectTimer) {
            clearTimeout(reconnectTimer);
            reconnectTimer = null;
        }

        if (keepAliveTimer) {
            clearInterval(keepAliveTimer);
        }

        keepAliveTimer = setInterval(() => {
            if (ws.readyState === WebSocket.OPEN) {
                ws.send("ping");
            }
        }, 15000);

        flushPending();
        syncTabs();
    };

    ws.onmessage = async (event) => {
        const raw = String(event.data);

        if (raw === "pong") return;

        let payload = null;
        try {
            payload = JSON.parse(raw);
        } catch (e) {
            payload = null;
        }

        if (payload && payload.type === "COMMAND" && payload.command) {
            await dispatchCommand(String(payload.command), payload.value);
            return;
        }

        if (COMMANDS.includes(raw)) {
            // legacy plain-text command
            await dispatchCommand(raw, undefined);
            return;
        }

        console.log("MineTunes: unknown message:", raw);
    };

    ws.onclose = () => {
        console.log("MineTunes: disconnected. Reconnecting...");

        if (keepAliveTimer) {
            clearInterval(keepAliveTimer);
            keepAliveTimer = null;
        }

        if (socket === ws) socket = null;

        if (!reconnectTimer) {
            reconnectTimer = setTimeout(() => {
                reconnectTimer = null;
                connect();
            }, 3000);
        }
    };

    ws.onerror = (error) => {
        console.error("MineTunes WebSocket error:", error);
        try {
            ws.close();
        } catch (e) { /* ignore */ }
    };
}

function flushPending() {
    if (pendingMessage === null) return;
    if (!socket || socket.readyState !== WebSocket.OPEN) return;
    try {
        socket.send(pendingMessage);
        pendingMessage = null;
    } catch (e) { /* ignore */ }
}

function sendToServer(json) {
    if (!socket || socket.readyState !== WebSocket.OPEN) {
        pendingMessage = json;
        connect();
        return false;
    }
    try {
        socket.send(json);
        pendingMessage = null;
        return true;
    } catch (e) {
        pendingMessage = json;
        return false;
    }
}

// Messages from content scripts
chrome.runtime.onMessage.addListener((message, sender) => {
    if (!message) return;
    if (message.type === "KEEPALIVE") {
        // content script pings us so the Firefox event page is not suspended
        if (!socket || socket.readyState !== WebSocket.OPEN) {
            connect();
        } else {
            flushPending();
        }
        return;
    }
    if (message.type !== "PLAYER_INFO") return;
    if (sender.tab && sender.tab.id != null && message.active) {
        lastSourceTabId = sender.tab.id;
    }
    sendToServer(JSON.stringify(message));
});

async function targetTabs() {
    if (lastSourceTabId !== null) {
        try {
            const tab = await chrome.tabs.get(lastSourceTabId);
            if (tab && tab.id != null) return [tab];
        } catch (e) {
            lastSourceTabId = null;
        }
    }
    try {
        return await chrome.tabs.query({ url: SUPPORTED_URLS });
    } catch (e) {
        return [];
    }
}

async function dispatchCommand(command, value) {
    if (!COMMANDS.includes(command)) {
        console.warn("MineTunes: unknown command:", command);
        return;
    }
    const tabs = await targetTabs();
    if (!tabs.length) {
        console.log("MineTunes: no music tab found");
        return;
    }
    for (const tab of tabs) {
        if (tab.id == null) continue;
        try {
            await chrome.tabs.sendMessage(tab.id, {
                type: "MUSIC_COMMAND",
                command: command,
                value: value
            });
        } catch (e) {
            // content script not injected in this tab
        }
    }
}

function runScript(tabId, file, world) {
    try {
        const result = chrome.scripting.executeScript({
            target: { tabId: tabId },
            files: [file],
            world: world
        }, () => {
            // reading lastError suppresses "no tab with id" style warnings
            void chrome.runtime.lastError;
        });
        if (result && result.catch) result.catch(() => {});
    } catch (e) { /* ignore */ }
}

// Inject content scripts into tabs that were already open before install/update
async function injectIntoOpenTabs() {
    let tabs = [];
    try {
        tabs = await chrome.tabs.query({ url: SUPPORTED_URLS });
    } catch (e) {
        return;
    }
    for (const tab of tabs) {
        if (tab.id == null) continue;
        runScript(tab.id, "page.js", "MAIN");
        runScript(tab.id, "content.js", "ISOLATED");
    }
    return tabs;
}

// After (re)connecting ask every music tab for its current state
async function syncTabs() {
    let tabs = [];
    try {
        tabs = await injectIntoOpenTabs();
    } catch (e) {
        tabs = [];
    }
    if (!tabs || !tabs.length) return;
    // give freshly injected scripts a moment to start listening
    await new Promise(resolve => setTimeout(resolve, 400));
    for (const tab of tabs) {
        if (tab.id == null) continue;
        try {
            const p = chrome.tabs.sendMessage(tab.id, {
                type: "MUSIC_COMMAND",
                command: "request_state"
            }, () => {
                void chrome.runtime.lastError;
            });
            if (p && p.catch) p.catch(() => {});
        } catch (e) { /* ignore */ }
    }
}

chrome.tabs.onRemoved.addListener((tabId) => {
    if (tabId === lastSourceTabId) lastSourceTabId = null;
});

chrome.alarms.onAlarm.addListener((alarm) => {
    if (alarm && alarm.name === "mt-reconnect") {
        connect();
        flushPending();
    }
});

chrome.runtime.onStartup.addListener(() => {
    connect();
    createAlarm();
    injectIntoOpenTabs();
});

chrome.runtime.onInstalled.addListener(() => {
    connect();
    createAlarm();
    injectIntoOpenTabs();
});

function createAlarm() {
    try {
        chrome.alarms.create("mt-reconnect", { periodInMinutes: 1 });
    } catch (e) { /* ignore */ }
}

createAlarm();
connect();
