# MineTunes Bridge

Расширение браузера для мода Minecraft **MineTunes** (Fabric 26.3).
Передаёт состояние плеера из браузера в игру и принимает команды из игры.

Поддерживаемые сервисы: VK Музыка (vk.ru / vk.com), Яндекс Музыка, Spotify Web, YouTube Music, SoundCloud.

## Скачать

Готовые пакеты (последний релиз):

| Браузер | Файл |
|---|---|
| Opera GX | [minetunes-extension-opera-gx.zip](../../releases/latest/download/minetunes-extension-opera-gx.zip) |
| Google Chrome | [minetunes-extension-chrome.zip](../../releases/latest/download/minetunes-extension-chrome.zip) |
| Microsoft Edge | [minetunes-extension-edge.zip](../../releases/latest/download/minetunes-extension-edge.zip) |
| Яндекс Браузер | [minetunes-extension-yandex.zip](../../releases/latest/download/minetunes-extension-yandex.zip) |
| Mozilla Firefox | [minetunes-extension-firefox.zip](../../releases/latest/download/minetunes-extension-firefox.zip) |

## Установка

### Chromium-браузеры (Opera GX, Chrome, Edge, Яндекс Браузер)

1. Распакуйте архив в отдельную папку (или используйте папку `minetunes-extension` из репозитория).
2. Откройте страницу расширений:
   - Chrome: `chrome://extensions`
   - Edge: `edge://extensions`
   - Opera GX: `opera://extensions`
   - Яндекс Браузер: `browser://tuning` → «Расширения» (или `browser://extensions`)
3. Включите «Режим разработчика».
4. Нажмите «Загрузить распакованное расширение» и выберите папку с `manifest.json`.

### Mozilla Firefox

1. Откройте `about:debugging#/runtime/this-firefox`.
2. Нажмите «Загрузить временное дополнение…».
3. Выберите `manifest.json` из папки `minetunes-extension/firefox` (или из распакованного `minetunes-extension-firefox.zip`).

## Как это работает

Расширение подключается к `ws://127.0.0.1:8765` (локальный WebSocket-сервер поднимает мод).
Состояние трека читается через Media Session API страницы сервиса (с DOM-фолбэком),
команды `play_pause`, `next`, `previous`, `like`, `volume`, `seek` приходят от мода и выполняются на странице.

## Сборка пакетов

```powershell
powershell -ExecutionPolicy Bypass -File minetunes-extension\build.ps1
```

Пакеты появятся в `minetunes-extension\dist\`.
