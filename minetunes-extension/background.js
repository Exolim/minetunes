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

const COMMANDS = ["play_pause", "next", "previous", "like", "volume", "seek"];

let socket = null;
let reconnectTimer = null;
let keepAliveTimer = null;
let lastSourceTabId = null;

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

function sendToServer(json) {
    if (!socket || socket.readyState !== WebSocket.OPEN) return false;
    try {
        socket.send(json);
        return true;
    } catch (e) {
        return false;
    }
}

// Messages from content scripts
chrome.runtime.onMessage.addListener((message, sender) => {
    if (!message || message.type !== "PLAYER_INFO") return;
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

chrome.tabs.onRemoved.addListener((tabId) => {
    if (tabId === lastSourceTabId) lastSourceTabId = null;
});

chrome.runtime.onStartup.addListener(connect);
chrome.runtime.onInstalled.addListener(connect);

connect();
