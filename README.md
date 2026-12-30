# MineTunes Bridge

Расширение для браузера, которое связывает музыку из браузера с модом MineTunes для Minecraft.
Игра показывает текущий трек, а из игры можно ставить паузу, переключать треки, менять громкость и ставить лайки.

Работает с VK Музыкой, Яндекс Музыкой, Spotify, YouTube Music и SoundCloud.

## Скачать

Файлы лежат в [релизах](../../releases/latest):

| Браузер | Файл |
|---|---|
| Opera GX | [minetunes-extension-opera-gx.zip](../../releases/latest/download/minetunes-extension-opera-gx.zip) |
| Google Chrome | [minetunes-extension-chrome.zip](../../releases/latest/download/minetunes-extension-chrome.zip) |
| Microsoft Edge | [minetunes-extension-edge.zip](../../releases/latest/download/minetunes-extension-edge.zip) |
| Яндекс Браузер | [minetunes-extension-yandex.zip](../../releases/latest/download/minetunes-extension-yandex.zip) |
| Mozilla Firefox | [minetunes-extension-firefox.zip](../../releases/latest/download/minetunes-extension-firefox.zip) |

## Установка

### Opera GX, Chrome, Edge, Яндекс Браузер

1. Распакуй архив в любую папку.
2. Открой страницу расширений:
   - Chrome: `chrome://extensions`
   - Edge: `edge://extensions`
   - Opera GX: `opera://extensions`
   - Яндекс Браузер: `browser://extensions`
3. Включи режим разработчика.
4. Нажми «Загрузить распакованное расширение» и выбери папку с `manifest.json`.

Установка сохраняется после перезапуска браузера (это не временное дополнение).
Папку из шага 1 не удаляй и не перемещай — браузер читает расширение из неё.

### Firefox

В сборке также есть готовый пакет `minetunes-bridge.xpi` (в архиве релиза и в `minetunes-extension/dist/`).

- **Обычный Firefox (Release)** требует подписи Mozilla для постоянной установки. Неподписанный `.xpi` он блокирует с ошибкой `ERROR_SIGNEDSTATE_REQUIRED`. Варианты:
  1. Подписать сборку на [addons.mozilla.org](https://addons.mozilla.org/developers/) (нужен аккаунт AMO) и установить подписанный `.xpi` навсегда.
  2. Использовать **Firefox Developer Edition / ESR / Nightly**: в `about:config` включить `xpinstall.signatures.required = false`, затем открыть `minetunes-bridge.xpi` (или перетащить его в окно браузера) — дополнение установится постоянно.
- **Быстрый временный запуск в любом Firefox** (слетает после перезапуска браузера):
  1. Открой `about:debugging#/runtime/this-firefox`.
  2. Нажми «Загрузить временное дополнение».
  3. Выбери `manifest.json` из папки `firefox` (или из распакованного `minetunes-extension-firefox.zip`).

## Как работает

Расширение подключается к `ws://127.0.0.1:8765`, этот порт слушает мод.
Трек берётся из Media Session страницы, команды из игры отправляются обратно на вкладку с музыкой.

## Сборка

```powershell
powershell -ExecutionPolicy Bypass -File minetunes-extension\build.ps1
```

Готовые архивы появятся в `minetunes-extension\dist\`.

## Авторы

<a href="https://github.com/Exolim"><img src="https://github.com/Exolim.png" width="64" alt="Exolim"></a>
<a href="https://github.com/askoniks"><img src="https://github.com/askoniks.png" width="64" alt="Tynnawi"></a>

- Exolim ([github.com/Exolim](https://github.com/Exolim))
- Tynnawi ([github.com/askoniks](https://github.com/askoniks))
