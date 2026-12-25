// ============================================================================
// SIDE ECHO — основной игровой сценарий
// Правила кошки и диалогов; формат сохранений совместим с предыдущей версией.
// ============================================================================

import { noop, randomInt, rnd, setVisible } from "./utils.js";
import { END_TEXT, END_FIELD_DEFS, HINT_MEMO_TEXT } from "./content.js";
import { generateShiftPersons, loadGeneratorData } from "./generator.js";
import { createAudioManager } from "./audio.js";

runOnStartup((runtime) => {
  // --------------------------------------------------------------------------
  // Константы проекта и общее состояние
  // --------------------------------------------------------------------------
  const LEGACY_SAVE_KEY = "side-echo-checkpoint-v1";
  const SAVE_KEY = "side-echo-checkpoint-json-v2";
  const SAVE_FILENAME = "savegame.json";

  const DOCUMENTS_TAG = "<documents>";
  const PREVIEW_PICKER_TAG = "side-echo-documents";
  const HANDLE_DB = "side-echo-documents-permission-v2";
  const HANDLE_STORE = "directories";
  const HANDLE_ID = "documents-root";

  const GAME_LAYOUT = "Layout 1";
  const MENU_LAYOUT = "StartMenu";
  const SETTINGS_LAYOUT = "SettingsMenu";
  const END_LAYOUT = "EndScreen";
  const LORE_LAYOUT = "LoreAuthors";

  const LORE_AUTHORS_TEXT = `ЛОР И АВТОРЫ

«Если ты слышишь этот сигнал — значит, связь ещё не потеряна».

О МИРЕ

Мир за пределами привычной жизни больше не существует в прежнем виде. Старые дороги опустели, города замолчали, а привычные ориентиры превратились в руины. Между редкими безопасными зонами тянутся опасные маршруты, по которым всё ещё движутся курьеры. Они доставляют припасы, передают сообщения и поддерживают хрупкую связь между теми, кто сумел выжить.
В этом мире радио — не просто способ общения. Это единственная нить, связывающая разрозненные поселения. Иногда один правильный сигнал может спасти жизнь. А одна ошибка — оборвать её навсегда.
Но не каждый голос в эфире принадлежит тому, за кого себя выдаёт.

ЭХО

О нём почти ничего не известно.
Оно появляется среди обычных передач, повторяет знакомые голоса, задаёт вопросы и пытается завязать разговор. Иногда его слова звучат убедительно. Иногда в них проскальзывает что-то неправильное — едва заметная деталь, странная интонация или противоречие, которое легко пропустить.
Нельзя знать наверняка, откуда оно приходит и чего хочет. Можно лишь слушать, сопоставлять факты и решать, кому доверять.
В эфире слишком много шума. И далеко не весь этот шум — помехи.

О ПРОЕКТЕ

RAULE ECHO — атмосферная игра о внимательности, доверии и цене решений.
Игрок становится оператором радиосвязи по имени Рауль. Его задача — принимать сигналы курьеров, проверять поступающую информацию, следить за состоянием оборудования и решать, кому можно доверить координаты.
Здесь не нужно побеждать врагов в открытом бою. Главная опасность скрывается в словах, паузах, звуках и деталях, которые на первый взгляд кажутся незначительными.
Каждый вызов — это маленькое расследование. Каждый ответ — ответственность. А каждый сигнал может оказаться последним.
Слушай внимательно. Проверяй факты. Не доверяй тишине.

АВТОРЫ

RAULE ECHO — студенческий игровой проект, созданный командой разработчиков.

Команда проекта:
Слугин Владислав — руководитель команды.
Шатрова Арина — ведущий геймдизайнер.
Лутфуллаев Тимур — программист, разработчик звукового сопровождения.
Константин Кожнев — ведущий программист.
Токмагашева Елизавета — разработчик, аналитик.
Николин Михаил — геймдизайнер, художник.

Мы создаём RAULE ECHO как историю, в которой важны не только события, но и то, как игрок воспринимает информацию. Нам хотелось исследовать атмосферу радиосвязи, неопределённости и постоянного выбора между доверием и осторожностью.

Спасибо, что стали частью этой истории.

Связь окончена. До следующего сигнала.`;

  const SETTINGS_TYPES = [
    "settingsTitleText",
    "settingsInfoText",
    "settingsBackButton",
    "settingsPickSaveFolderButton",
  ];
  const VAR_NAMES = [
    "Energy",
    "roomSelect",
    "Credits",
    "CatFood",
    "CouriersArrived",
    "CouriersLost",
    "ZonesLost",
    "EchoTalks",
    "EnergySpent",
  ];
  const INITIAL_VARIABLES = Object.freeze({
    Energy: 25,
    Credits: 15,
    CatFood: 0,
    CouriersArrived: 0,
    CouriersLost: 0,
    ZonesLost: 0,
    EchoTalks: 0,
    EnergySpent: 0,
  });
  const QUESTION_CATEGORIES = Object.freeze([
    "cargo",
    "weather",
    "route",
    "sound",
  ]);
  const SAVE_REASONS = new Set([
    "purchase",
    "new-call",
    "settings",
    "shop-closed",
    "action",
  ]);


  // --------------------------------------------------------------------------
  // Единый визуальный пресет стандартных HTML Button.
  // Меняет только оформление: размеры, доступность и обработчики не затрагиваются.
  // --------------------------------------------------------------------------
  const HTML_BUTTON_NAMES = Object.freeze([
    "menuNewGameButton", "menuContinueButton", "menuSettingsButton",
    "menuLoreButton", "menuExitButton", "loreBackButton",
    "settingsBackButton", "settingsPickSaveFolderButton", "settingsButton",
    "hintButton", "hintCloseButton", "endTempButton", "endMenuButton",
    "askButton", "transferButton", "declineButton",
    "energyButton", "energyButton2", "energyButton3",
    "coffeeButton", "useCanButton", "useCandleButton", "useCatFoodButton",
    "shopButton", "shopCloseButton", "shopCoffeeBuyButton",
    "shopCatFoodBuyButton", "shopCanBuyButton", "shopCandleBuyButton",
    "changeFrameButton", "listButton", "listCloseButton",
  ]);
  const styledHtmlButtons = new WeakSet();

  function applyHtmlButtonPreset(button) {
    if (!button || typeof button.setCssStyle !== "function" || styledHtmlButtons.has(button)) return;
    styledHtmlButtons.add(button);

    const styles = {
      background: "#101719",
      color: "#d7e8dc",
      border: "2px solid #82988a",
      "border-radius": "3px",
      "box-shadow": "inset 0 0 16px rgba(20, 60, 40, .75), 0 0 6px rgba(132, 230, 166, .18)",
      "font-family": "monospace",
      "font-weight": "600",
      "letter-spacing": "1px",
      "text-transform": "uppercase",
      "text-shadow": "0 0 5px rgba(132, 230, 166, .35)",
      cursor: "pointer",
    };

    for (const [property, value] of Object.entries(styles)) {
      button.setCssStyle(property, value);
    }
  }

  function applyHtmlButtonPresets() {
    for (const name of HTML_BUTTON_NAMES) {
      for (const button of runtime.objects[name]?.getAllInstances() ?? []) {
        applyHtmlButtonPreset(button);
      }
    }
  }


  // --------------------------------------------------------------------------
  // Аудиосистема: кэширование, одноразовые звуки и фоновое сопровождение
  // --------------------------------------------------------------------------
  const {
    playSound,
    playClick,
    playWriteList,
    playFax,
    preloadSounds,
    startAmbient,
    stopAmbient,
    setMusicVolume,
    setEffectsVolume,
    getMusicVolume,
    getEffectsVolume,
  } = createAudioManager(runtime);

  const MUSIC_VOLUME_KEY = "side-echo-music-volume";
  const EFFECTS_VOLUME_KEY = "side-echo-effects-volume";

  // Восстанавливаем громкость из прошлого запуска.
  void Promise.all([
    runtime.storage.getItem(MUSIC_VOLUME_KEY),
    runtime.storage.getItem(EFFECTS_VOLUME_KEY),
  ])
    .then(([music, effects]) => {
      if (music !== null) setMusicVolume(Number(music));
      if (effects !== null) setEffectsVolume(Number(effects));
    })
    .catch((error) => {
      console.warn("SIDE ECHO: не удалось загрузить громкость", error);
    });

  // Slider Bar опрашивается каждый кадр: событие "change" у HTML-элемента
  // срабатывает не во всех режимах Construct 3.
  let lastMusicSliderValue = null;
  let lastEffectsSliderValue = null;

  function pollVolumeSlider(sliderName, lastValue, applyVolume, storageKey) {
    const slider = runtime.objects[sliderName]?.getFirstInstance();
    if (!slider) return null;

    const rawValue = Number(slider.value);
    if (!Number.isFinite(rawValue)) return lastValue;

    const sliderValue = Math.max(0, Math.min(100, rawValue));
    if (lastValue !== null && sliderValue === lastValue) return lastValue;

    const volume = sliderValue / 100;
    applyVolume(volume);
    void runtime.storage.setItem(storageKey, String(volume));
    return sliderValue;
  }

  runtime.addEventListener("tick", () => {
    lastMusicSliderValue = pollVolumeSlider(
      "MasterVolumeSlider",
      lastMusicSliderValue,
      setMusicVolume,
      MUSIC_VOLUME_KEY,
    );
    lastEffectsSliderValue = pollVolumeSlider(
      "AmbientSlider",
      lastEffectsSliderValue,
      setEffectsVolume,
      EFFECTS_VOLUME_KEY,
    );
  });

  let queuedStorage = Promise.resolve();
  let loadForNextGame = null;
  let cleanup = noop;
  let configPromise = null;
  let projectRootHandle = null;
  let saveFolderProblem = "";
  let newGameSaveWarning = "";
  // Фон StartMenu: 0 — обычный старт игры, 1 — вход в меню из игры.
  let menuBackgroundMode = 0;
  // Статистика, которую игра передаёт на отдельный layout конца смены.
  let endScreenStats = null;

  // --------------------------------------------------------------------------
  // Общие элементы настроек и загрузка конфигурации
  // --------------------------------------------------------------------------
  function createSettingsController({
    beforeOpen = () => true,
    afterClose = noop,
  } = {}) {
    const layer = runtime.layout.getLayer("Options");
    const parts = SETTINGS_TYPES.flatMap((name) =>
      (runtime.objects[name]?.getAllInstances() ?? []).filter(
        (object) => object.layer === layer,
      ),
    );
    const back = runtime.objects.settingsBackButton?.getFirstInstance();
    let opened = false;

    setVisible(parts, false);

    function open() {
      if (opened || beforeOpen() === false) return;
      opened = true;
      setVisible(parts, true);
    }

    function close() {
      if (!opened) return;
      opened = false;
      setVisible(parts, false);
      afterClose();
    }

    back?.addEventListener("click", () => { playClick(); close(); });
    return { open, close };
  }

  // Promise кэшируется, поэтому tik.json запрашивается только один раз за запуск.
  function loadGameConfig() {
    if (!configPromise) {
      configPromise = runtime.assets
        .getProjectFileUrl("tik.json")
        .then((url) => fetch(url))
        .then((response) => response.json())
        .catch(() => ({ settings: {} }));
    }
    return configPromise;
  }

  // --------------------------------------------------------------------------
  // Файловое хранилище: очередь операций и выбор доступного backend'а
  // --------------------------------------------------------------------------
  // Операции выполняются последовательно, чтобы чтение, запись и удаление не пересекались.
  function storageOperation(action) {
    queuedStorage = queuedStorage.catch(() => {}).then(action);
    return queuedStorage;
  }

  const fsPlugin = runtime.objects.FileSystem;
  function hasDesktopDocuments() {
    return (
      !!fsPlugin?.desktopFeaturesSupported &&
      typeof fsPlugin.hasPickerTag === "function" &&
      fsPlugin.hasPickerTag(DOCUMENTS_TAG)
    );
  }
  function hasPluginPreviewDocuments() {
    return (
      !!fsPlugin?.isSupported &&
      typeof fsPlugin.showFolderPicker === "function" &&
      typeof fsPlugin.hasPickerTag === "function"
    );
  }
  function getNativeSaveTag() {
    if (hasDesktopDocuments()) return DOCUMENTS_TAG;
    if (fsPlugin?.hasPickerTag?.(PREVIEW_PICKER_TAG)) return PREVIEW_PICKER_TAG;
    return null;
  }
  function supportsPreviewDocuments() {
    return (
      hasPluginPreviewDocuments() ||
      (!runtime.isInWorker &&
        typeof window !== "undefined" &&
        typeof window.showDirectoryPicker === "function" &&
        typeof indexedDB !== "undefined")
    );
  }

  // IndexedDB хранит только handle выбранной папки между запусками Preview.
  function openHandleDatabase() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(HANDLE_DB, 1);
      request.onupgradeneeded = () =>
        request.result.createObjectStore(HANDLE_STORE);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }
  async function getRememberedDocuments() {
    if (!supportsPreviewDocuments()) return null;
    const db = await openHandleDatabase();
    try {
      return await new Promise((resolve, reject) => {
        const request = db
          .transaction(HANDLE_STORE, "readonly")
          .objectStore(HANDLE_STORE)
          .get(HANDLE_ID);
        request.onsuccess = () => resolve(request.result ?? null);
        request.onerror = () => reject(request.error);
      });
    } finally {
      db.close();
    }
  }
  async function rememberDocuments(handle) {
    const db = await openHandleDatabase();
    try {
      await new Promise((resolve, reject) => {
        const tx = db.transaction(HANDLE_STORE, "readwrite");
        tx.objectStore(HANDLE_STORE).put(handle, HANDLE_ID);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      });
    } finally {
      db.close();
    }
  }
  async function hasDocumentsPermission(mode = "read") {
    if (hasDesktopDocuments()) return true;
    if (!projectRootHandle) return false;
    try {
      if (typeof projectRootHandle.queryPermission !== "function") return true;
      return (await projectRootHandle.queryPermission({ mode })) === "granted";
    } catch (e) {
      return false;
    }
  }

  // Вызывается из обработчика клика: выбор папки требует пользовательского действия.
  function requestDocumentsFromClick({ forcePicker = false } = {}) {
    if (hasDesktopDocuments()) return Promise.resolve(true);
    if (hasPluginPreviewDocuments()) {
      if (!forcePicker && fsPlugin.hasPickerTag(PREVIEW_PICKER_TAG))
        return Promise.resolve(true);
      try {
        return fsPlugin
          .showFolderPicker({
            pickerTag: PREVIEW_PICKER_TAG,
            mode: "readwrite",
            id: "side-echo-documents",
            startIn: "documents",
          })
          .then(() => {
            saveFolderProblem = "";
            return true;
          });
      } catch (e) {
        return Promise.reject(e);
      }
    }
    if (!supportsPreviewDocuments())
      return Promise.reject(new Error("Нет доступа к папке"));
    let requested;
    try {
      if (
        !forcePicker &&
        projectRootHandle &&
        typeof projectRootHandle.requestPermission === "function"
      ) {
        requested = projectRootHandle
          .requestPermission({ mode: "readwrite" })
          .then((state) => {
            if (state !== "granted") throw new Error("Доступ не разрешён");
            return projectRootHandle;
          });
      } else if (!forcePicker && projectRootHandle) {
        requested = Promise.resolve(projectRootHandle);
      } else {
        requested = window.showDirectoryPicker({
          id: "side-echo-documents",
          startIn: "documents",
          mode: "readwrite",
        });
      }
    } catch (e) {
      return Promise.reject(e);
    }
    return requested.then(async (handle) => {
      projectRootHandle = handle;
      try {
        await rememberDocuments(handle);
      } catch (e) {}
      saveFolderProblem = "";
      return handle;
    });
  }

  async function getPreviewSaveHandle(create = false) {
    if (!projectRootHandle) return null;
    if (!(await hasDocumentsPermission(create ? "readwrite" : "read")))
      throw new Error("Разреши доступ к папке");
    try {
      return await projectRootHandle.getFileHandle(SAVE_FILENAME, { create });
    } catch (e) {
      if (!create && e?.name === "NotFoundError") return null;
      throw e;
    }
  }

  // --------------------------------------------------------------------------
  // Чтение, проверка, запись и удаление checkpoint'а
  // --------------------------------------------------------------------------
  function parseSave(raw) {
    if (!raw) return null;
    try {
      const data = typeof raw === "string" ? JSON.parse(raw) : raw;
      return (data?.version === 1 || data?.version === 2) &&
        data?.variables &&
        typeof data.variables.Energy === "number"
        ? data
        : null;
    } catch (e) {
      return null;
    }
  }
  function isMissingFileError(e) {
    return (
      e?.name === "NotFoundError" ||
      e?.code === "ENOENT" ||
      /not found|no such file|не найден|cannot find the (?:path|file)/i.test(
        e?.message || "",
      )
    );
  }

  async function getNativeSaveFolderState(pickerTag) {
    const root = await fsPlugin.listContent(pickerTag, "", false);
    return {
      folderExists: true,
      fileExists: root.files.includes(SAVE_FILENAME),
    };
  }

  async function readCheckpoint() {
    try {
      let content;
      const nativeTag = getNativeSaveTag();
      if (nativeTag) {
        const state = await getNativeSaveFolderState(nativeTag);
        if (!state.fileExists) return null;
        content = await fsPlugin.readFile({
          pickerTag: nativeTag,
          folderPath: SAVE_FILENAME,
          mode: "text",
        });
      } else {
        const handle = await getPreviewSaveHandle(false);
        if (!handle) return null;
        content = await (await handle.getFile()).text();
      }
      const parsed = parseSave(content);
      if (!parsed) throw new Error("Файл повреждён");
      saveFolderProblem = "";
      return parsed;
    } catch (e) {
      if (!isMissingFileError(e)) saveFolderProblem = e.message || String(e);
      return null;
    }
  }

  // После записи файл перечитывается: это подтверждает доступность сохранения.
  async function writeCheckpoint(data) {
    const contents = JSON.stringify(data, null, 2) + "\n";
    const nativeTag = getNativeSaveTag();
    if (nativeTag) {
      await fsPlugin.writeFile({
        pickerTag: nativeTag,
        folderPath: SAVE_FILENAME,
        mode: "overwrite",
        data: contents,
      });
    } else {
      const handle = await getPreviewSaveHandle(true);
      if (!handle) throw new Error("Разреши доступ к папке");
      const writer = await handle.createWritable({ keepExistingData: false });
      try {
        await writer.write(contents);
        await writer.close();
      } catch (e) {
        try {
          await writer.abort();
        } catch (_) {}
        throw e;
      }
    }
    const savedOnDisk = await readCheckpoint();
    if (!savedOnDisk) throw new Error("Файл не сохранился");
    try {
      await runtime.storage.setItem(SAVE_KEY, contents);
    } catch (e) {}
  }

  async function deleteCheckpoint() {
    const nativeTag = getNativeSaveTag();
    if (nativeTag) {
      const state = await getNativeSaveFolderState(nativeTag);
      if (state.fileExists)
        await fsPlugin.delete(nativeTag, SAVE_FILENAME, false);
    } else {
      const handle = await getPreviewSaveHandle(false);
      if (handle) {
        if (!(await hasDocumentsPermission("readwrite")))
          throw new Error("Нет прав");
        try {
          await projectRootHandle.removeEntry(SAVE_FILENAME);
        } catch (e) {
          if (!isMissingFileError(e)) throw e;
        }
      }
    }
    await runtime.storage.removeItem(SAVE_KEY);
    await runtime.storage.removeItem(LEGACY_SAVE_KEY);
  }

  // --------------------------------------------------------------------------
  // Общие элементы настроек
  // --------------------------------------------------------------------------
  function wireSaveFolderControls({ folderButton, infoText }) {
    async function updateFolderInfo() {
      if (!infoText) return;
      if (hasDesktopDocuments()) {
        infoText.text = `СОХРАНЕНИЯ:\n${SAVE_FILENAME}`;
        if (folderButton) {
          folderButton.isEnabled = false;
          folderButton.isVisible = false;
        }
      } else if (!supportsPreviewDocuments()) {
        infoText.text = "Запись в папку недоступна в этом режиме.";
        if (folderButton) folderButton.isEnabled = false;
      } else if (
        getNativeSaveTag() === PREVIEW_PICKER_TAG ||
        (await hasDocumentsPermission())
      ) {
        infoText.text = `ПАПКА ПОДКЛЮЧЕНА\n${SAVE_FILENAME}`;
        if (folderButton) folderButton.isEnabled = true;
      } else {
        infoText.text = "В Preview один раз выбери папку для сохранений.";
        if (folderButton) folderButton.isEnabled = true;
      }
      if (saveFolderProblem) infoText.text += `\n${saveFolderProblem}`;
    }

    folderButton?.addEventListener("click", () => {
        playClick();
      if (hasDesktopDocuments()) return;
      void requestDocumentsFromClick({ forcePicker: !projectRootHandle })
        .then(async () => {
          saveFolderProblem = "";
          await updateFolderInfo();
        })
        .catch(async (e) => {
          saveFolderProblem = e?.message || String(e);
          await updateFolderInfo();
        });
    });

    return { updateFolderInfo };
  }

  async function initSettingsMenu() {
    const get = (name) => runtime.objects[name]?.getFirstInstance() ?? null;
    const folderButton = get("settingsPickSaveFolderButton");
    const infoText = get("settingsInfoText");
    const saveFolder = wireSaveFolderControls({ folderButton, infoText });

    const musicSlider = get("MasterVolumeSlider");
    const effectsSlider = get("AmbientSlider");

    function configureVolumeSlider(slider, initialVolume) {
      if (!slider) return;
      slider.min = 0;
      slider.max = 100;
      slider.step = 1;
      slider.value = Math.round(initialVolume * 100);
    }

    configureVolumeSlider(musicSlider, getMusicVolume());
    configureVolumeSlider(effectsSlider, getEffectsVolume());

    let settingsUI;
    try {
      settingsUI = createSettingsController({
        beforeOpen: () => true,
        afterClose: () => runtime.goToLayout(MENU_LAYOUT),
      });
      settingsUI.open();
    } catch (e) {
      console.error("SIDE ECHO: не удалось создать экран настроек", e);
      runtime.goToLayout(MENU_LAYOUT);
      return;
    }

    const settingsEscape = (e) => {
      if (e.key === "Escape") settingsUI.close();
    };
    runtime.addEventListener("keydown", settingsEscape);
    cleanup = () => runtime.removeEventListener("keydown", settingsEscape);

    await saveFolder.updateFolderInfo();
  }

  // --------------------------------------------------------------------------
  // Главное меню
  // --------------------------------------------------------------------------
  async function initStartMenu() {
    const get = (name) => runtime.objects[name]?.getFirstInstance() ?? null;
    const newButton = get("menuNewGameButton");
    const continueButton = get("menuContinueButton");
    const settingsButton = get("menuSettingsButton");
    const loreButton = get("menuLoreButton");
    const exitButton = get("menuExitButton");
    const folderButton = get("settingsPickSaveFolderButton");
    const infoText = get("settingsInfoText");
    const titleText = get("menuTitleText");
    const menuBackground = get("menuBackground");

    // Кадры menuBackground: 0 — старт игры, 1 — возврат/вход из игры.
    if (menuBackground && "animationFrame" in menuBackground) {
      menuBackground.animationSpeed = 0;
      menuBackground.animationFrame = menuBackgroundMode;
    }

    let checkpoint = null;
    let opening = false;

    if (continueButton) continueButton.isEnabled = false;
    if (settingsButton) settingsButton.isEnabled = true;
    if (newButton) newButton.isEnabled = true;
    if (loreButton) loreButton.isEnabled = true;
    if (exitButton) exitButton.isEnabled = true;

    const menuButtons = [
      newButton,
      continueButton,
      settingsButton,
      loreButton,
      exitButton,
      titleText,
    ].filter(Boolean);

    async function refreshCheckpoint() {
      try {
        checkpoint = await readCheckpoint();
      } catch (e) {
        checkpoint = null;
        console.warn("SIDE ECHO: не удалось прочитать сохранение", e);
      }
      if (continueButton) continueButton.isEnabled = !!checkpoint;
    }

    settingsButton?.addEventListener("click", () => {
        playClick();
      if (opening) return;
      runtime.goToLayout(SETTINGS_LAYOUT);
    });

    newButton?.addEventListener("click", () => {
        playClick();
      if (opening) return;
      opening = true;
      if (newButton) newButton.isEnabled = false;
      if (continueButton) continueButton.isEnabled = false;
      newGameSaveWarning = "";

      void (async () => {
        try {
          await requestDocumentsFromClick();
        } catch (e) {
          saveFolderProblem = e?.message || String(e);
        }
        try {
          await storageOperation(deleteCheckpoint);
        } catch (e) {
          newGameSaveWarning = "НЕ УДАЛОСЬ ОЧИСТИТЬ СОХРАНЕНИЕ";
        }
        loadForNextGame = null;
        menuBackgroundMode = 0;
        endScreenStats = null;
        runtime.goToLayout(GAME_LAYOUT);
      })().catch((e) => {
        console.error("SIDE ECHO: ошибка запуска новой игры", e);
        opening = false;
        if (newButton) newButton.isEnabled = true;
        if (titleText) titleText.text = "НЕ УДАЛОСЬ ЗАПУСТИТЬ ИГРУ";
      });
    });

    continueButton?.addEventListener("click", () => {
        playClick();
      if (opening || !continueButton.isEnabled) return;
      opening = true;
      if (newButton) newButton.isEnabled = false;
      continueButton.isEnabled = false;
      void storageOperation(readCheckpoint)
        .then((saved) => {
          if (!saved) throw new Error("Файл сохранения не найден");
          loadForNextGame = saved;
          menuBackgroundMode = 0;
          endScreenStats = null;
          runtime.goToLayout(GAME_LAYOUT);
        })
        .catch(async (e) => {
          saveFolderProblem = e?.message || String(e);
          opening = false;
          if (newButton) newButton.isEnabled = true;
          await refreshCheckpoint();
        });
    });

    loreButton?.addEventListener("click", () => {
      playClick();
      if (opening) return;
      runtime.goToLayout(LORE_LAYOUT);
    });

    exitButton?.addEventListener("click", () => {
        playClick();
      if (titleText) titleText.text = "ЧТОБЫ ВЫЙТИ, ЗАКРОЙТЕ ВКЛАДКУ ИГРЫ";
    });

    void (async () => {
      await queuedStorage.catch(() => {});
      if (
        !hasDesktopDocuments() &&
        !hasPluginPreviewDocuments() &&
        typeof indexedDB !== "undefined"
      ) {
        try {
          projectRootHandle = await getRememberedDocuments();
        } catch (e) {
          console.warn(
            "SIDE ECHO: не удалось восстановить папку сохранений",
            e,
          );
        }
      }
      await refreshCheckpoint();
    })().catch((e) => {
      console.error("SIDE ECHO: фоновая инициализация меню", e);
      if (continueButton) continueButton.isEnabled = false;
      if (infoText)
        infoText.text = "Не удалось проверить сохранение. Новая игра доступна.";
    });
  }

  // --------------------------------------------------------------------------
  // Лор и авторы: отдельная прокручиваемая область поверх LoreAuthors.
  // --------------------------------------------------------------------------
  async function initLoreScreen() {
    const get = (name) => runtime.objects[name]?.getFirstInstance() ?? null;
    const backButton = get("loreBackButton");
    const fallbackText = get("loreText");
    if (fallbackText) fallbackText.isVisible = false;

    let scroller = null;
    let canvas = null;
    let leaving = false;

    function returnToMenu() {
      if (leaving) return;
      leaving = true;
      playClick();
      runtime.goToLayout(MENU_LAYOUT);
    }

    function positionScroller() {
      if (!scroller || !canvas) return;
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      Object.assign(scroller.style, {
        left: `${rect.left + rect.width * 0.1}px`,
        top: `${rect.top + rect.height * 0.24}px`,
        width: `${rect.width * 0.8}px`,
        height: `${rect.height * 0.58}px`,
        fontSize: `${Math.max(14, rect.width * 0.018)}px`,
      });
    }

    backButton?.addEventListener("click", returnToMenu);
    const onEscape = (event) => {
      if (event.key === "Escape") returnToMenu();
    };
    const onBackPointerDown = (event) => {
      if (!backButton || backButton.isVisible === false || backButton.isEnabled === false) return;
      if (event.pointerType === "mouse" && event.button !== 0) return;
      const [x, y] = backButton.layer.cssPxToLayer(event.clientX, event.clientY);
      const left = backButton.x - backButton.width * backButton.originX;
      const right = backButton.x + backButton.width * (1 - backButton.originX);
      const top = backButton.y - backButton.height * backButton.originY;
      const bottom = backButton.y + backButton.height * (1 - backButton.originY);
      if (x >= left && x <= right && y >= top && y <= bottom) returnToMenu();
    };
    runtime.addEventListener("keydown", onEscape);
    runtime.addEventListener("pointerdown", onBackPointerDown);

    if (typeof document !== "undefined" && typeof window !== "undefined" && !runtime.isInWorker) {
      canvas = document.querySelector("canvas");
      if (canvas) {
        scroller = document.createElement("div");
        scroller.setAttribute("role", "region");
        scroller.setAttribute("aria-label", "Лор и авторы");
        scroller.tabIndex = 0;
        Object.assign(scroller.style, {
          position: "fixed",
          zIndex: "999998",
          overflowY: "auto",
          overflowX: "hidden",
          boxSizing: "border-box",
          padding: "0 24px 28px 0",
          margin: "0",
          color: "#d7e8dc",
          background: "transparent",
          fontFamily: "Arial, sans-serif",
          lineHeight: "1.35",
          whiteSpace: "pre-wrap",
          overflowWrap: "break-word",
          overscrollBehavior: "contain",
          touchAction: "pan-y",
          scrollbarWidth: "thin",
          scrollbarColor: "rgba(132, 230, 166, .8) transparent",
          WebkitOverflowScrolling: "touch",
          outline: "none",
        });
        scroller.textContent = LORE_AUTHORS_TEXT;
        document.body.appendChild(scroller);
        positionScroller();
        window.addEventListener("resize", positionScroller);
        window.addEventListener("scroll", positionScroller, true);
        scroller.focus({ preventScroll: true });
      }
    } else if (fallbackText) {
      // Резерв для сред без DOM; в обычном Preview используется прокрутка выше.
      fallbackText.text = LORE_AUTHORS_TEXT;
      fallbackText.isVisible = true;
    }

    cleanup = () => {
      runtime.removeEventListener("keydown", onEscape);
      runtime.removeEventListener("pointerdown", onBackPointerDown);
      backButton?.removeEventListener?.("click", returnToMenu);
      if (typeof window !== "undefined") {
        window.removeEventListener("resize", positionScroller);
        window.removeEventListener("scroll", positionScroller, true);
      }
      scroller?.remove();
      scroller = null;
      canvas = null;
    };
  }

  // --------------------------------------------------------------------------
  // Отдельный layout результатов: обычные итоги, смерть и секретная концовка
  // --------------------------------------------------------------------------
  async function initEndScreen() {
    const get = (name) => runtime.objects[name]?.getFirstInstance() ?? null;
    const titleText = get("endTitleText");
    const stats = endScreenStats || INITIAL_VARIABLES;

    if (titleText) { titleText.isVisible = true; titleText.text = END_TEXT.title + "\n" + (stats.Status || "Провал"); }
    const panel = get("endPanel"); if (panel) panel.isVisible = true;
    for (const [objectName, label, varName] of END_FIELD_DEFS) {
      const obj = get(objectName);
      if (obj) { obj.isVisible = true; obj.text = `${label}: ${stats[varName] ?? 0}`; }
      if (obj && stats.Status === "Смерть") obj.isVisible = false;
    }

    if (stats.Status === "Смерть") { const msg = get("endEnergyText"); if (msg) { msg.isVisible = true; msg.x = 200; msg.y = 350; msg.width = 1200; msg.height = 420; msg.text = "Вы переутомились и заснули прямо на рабочем месте. Пока вы спали ваше сознание было беззащитно и Эхо поработило ваш разум через наушники, теперь вы его часть..."; } }
    if (stats.CoinSecret) {
      for (const [name] of END_FIELD_DEFS) { const obj = get(name); if (obj) obj.isVisible = false; }
      const msg = get("endEnergyText"); if (msg) { msg.isVisible = true; msg.x = 200; msg.y = 350; msg.width = 1200; msg.height = 420; msg.text = "Монета смерти: открыта секретная концовка."; }
    }
    const endMenuButton = get("endMenuButton"); if (endMenuButton) endMenuButton.isVisible = true;
    endMenuButton?.addEventListener("click", async () => {
        playClick();
      await storageOperation(deleteCheckpoint);
      endScreenStats = null;
      runtime.goToLayout(MENU_LAYOUT);
    });
  }

  // --------------------------------------------------------------------------
  // Жизненный цикл layout'ов и инициализация игровой сцены
  // --------------------------------------------------------------------------
  runtime.addEventListener("beforeanylayoutend", () => {
    stopAmbient();
    cleanup();
    cleanup = noop;
  });

  runtime.addEventListener("beforeanylayoutstart", async ({ layout }) => {
    if (
      layout.name !== MENU_LAYOUT &&
      layout.name !== SETTINGS_LAYOUT &&
      layout.name !== LORE_LAYOUT &&
      layout.name !== END_LAYOUT &&
      layout.name !== GAME_LAYOUT
    ) {
      return;
    }
    applyHtmlButtonPresets();
    preloadSounds();
    if (layout.name === GAME_LAYOUT) startAmbient();
    if (layout.name === MENU_LAYOUT) {
      startAmbient("menu_theme");
      await initStartMenu();
      return;
    }
    if (layout.name === LORE_LAYOUT) {
      startAmbient("menu_theme");
      await initLoreScreen();
      return;
    }
    if (layout.name === SETTINGS_LAYOUT) {
      await initSettingsMenu();
      return;
    }
    if (layout.name === END_LAYOUT) {
      await initEndScreen();
      return;
    }
    const restoredSave = loadForNextGame;
    loadForNextGame = null;
    const runtimeListeners = [];
    const onRuntime = (name, cb) => {
      runtime.addEventListener(name, cb);
      runtimeListeners.push([name, cb]);
    };

    const getOne = (name) => runtime.objects[name]?.getFirstInstance() ?? null;
    const getAll = (name) => runtime.objects[name]?.getAllInstances() ?? [];

    const [config, generatorData] = await Promise.all([
      loadGameConfig(),
      loadGeneratorData(runtime),
    ]);
    const varManager = runtime.objects.varManager.getFirstInstance();

    // Новая игра получает стартовые значения; продолжение восстанавливает только
    // поля из белого списка, чтобы посторонние данные файла не попали в runtime.
    if (!restoredSave) {
      Object.assign(varManager.instVars, INITIAL_VARIABLES);
    } else {
      for (const name of VAR_NAMES) {
        if (Object.hasOwn(restoredSave.variables, name)) {
          varManager.instVars[name] = restoredSave.variables[name];
        }
      }
    }

    runtime.globalVars.isTransitioning = 0;
    runtime.globalVars.shopOpen = 0;
    runtime.globalVars.roomSelect = restoredSave?.roomSelect === 1 ? 1 : 0;

    // ------------------------------------------------------------------------
    // Ссылки на объекты HUD, диалогов и устройств
    // ------------------------------------------------------------------------
    const energyText = getOne("energyText");
    const candleIndicator = energyText ? runtime.objects.energyText.createInstance(energyText.layer.name, 500, 35) : null;
    if (candleIndicator) {
      candleIndicator.width = 460; candleIndicator.height = 85;
      // Text BBCode overrides the inherited energy counter font and colour.
      candleIndicator.text = ""; candleIndicator.isVisible = false;
    }
    const energyBar = getOne("energyBar");
    const energyBarBG = getOne("energyBarBg");
    const energyButtons = [
      getOne("energyButton"),
      getOne("energyButton2"),
      getOne("energyButton3"),
    ].filter(Boolean);
    const coffeeButton = getOne("coffeeButton");

    // Кнопки использования расходников на HUD (создай в Construct 3)
    function inventoryButton(name, y, text) {
      const existing = getOne(name);
      if (existing || !coffeeButton) return existing;
      const b = runtime.objects.coffeeButton.createInstance(coffeeButton.layer.name, coffeeButton.x, y);
      b.width = coffeeButton.width; b.height = coffeeButton.height;
      b.text = text; b.isVisible = false;
      return b;
    }
    const useCanButton = inventoryButton("useCanButton", 827, "Консервы");
    const useCandleButton = inventoryButton("useCandleButton", 722, "Свеча");
    const useCatFoodButton = inventoryButton("useCatFoodButton", 617, "Кошачий корм");
    applyHtmlButtonPresets();

    const dialogText = getOne("dialogText");
    const dialogTabRadio = getOne("dialogTabRadio");
    const dialogTabDevices = getOne("dialogTabDevices");
    const dialogTabListOfExOnes = getOne("dialogTabListOfExOnes");
    const askButton = getOne("askButton");
    const transferButton = getOne("transferButton");
    const declineButton = getOne("declineButton");
    const radioButtons = [askButton, transferButton, declineButton].filter(
      Boolean,
    );
    const questionItems = getAll("questionItemText").sort((a, b) => a.y - b.y);
    const cameraObj = getOne("cameraObj");
    if (cameraObj)
      cameraObj.x = runtime.globalVars.roomSelect === 1 ? 2905 : 935;

    const hintButton = getOne("hintButton");
    const settingsButton = getOne("settingsButton");
    const saveNoticeText = getOne("saveNoticeText");
    if (saveNoticeText) saveNoticeText.isVisible = false;
    let saveNoticeExpires = 0;
    const hintCloseButton = getOne("hintCloseButton");
    const endMenuButton = getOne("endMenuButton");
    const endTempButton = getOne("endTempButton");
    const energySegments = getAll("energySegment").sort((a, b) => a.x - b.x);
    const changeFrameButton = getOne("changeFrameButton");
    
    const shopButton = getOne("shopButton");
    const catFace = getOne("catFace");

    // Радиоприёмник: жёлтый экран, частота, standby-надпись, декоративная ручка
    const radioFreqText = getAll("radioFreqText").sort((a,b)=>a.x-b.x)[0];
    const radioStandbyText = getOne("radioStandbyText");
    const radioTuneKnob = getOne("radioTuneKnob");
    const radioControls = getAll("radioFreqText").sort((a,b)=>a.x-b.x);
    const radioMinus = radioControls[1], radioPlus = radioControls[2];
    if (radioMinus) radioMinus.text = "-"; if (radioPlus) radioPlus.text = "+";

    let overlay = null;

    // ------------------------------------------------------------------------
    // Баланс и состояние текущей смены
    // ------------------------------------------------------------------------
    const MAX_ENERGY = 25;
    const CURRENCY_LABEL = "ТАЛОНЫ";

    const COFFEE_PRICE = 7;
    const COFFEE_RESTORE = 15;
    const COFFEE_MAX = 1;
    const CAN_PRICE = 4;
    const CAN_MAX = 2;
    const CATFOOD_PRICE = 3;
    const CATFOOD_MAX = 3;
    const CANDLE_PRICE = 2;
    const CANDLE_MAX = 2;
    const MODULE_PRICE = 2, MODULE_MAX = 2;
    let modulesBought = Math.max(0, Math.min(2, restoredSave?.inventory?.modulesBought ?? 0));
    let noiseRemaining = Math.max(0, Math.min(7, restoredSave?.inventory?.noiseRemaining ?? 3));
    varManager.instVars.Energy = Math.max(0, Math.min(MAX_ENERGY, varManager.instVars.Energy));
    const energyCosts = [1, 1, 1];

    let isGameOver = false;
    let decisionPending = false;
    let nextCallTimer = null;
    let isShopDisabled = restoredSave?.isShopDisabled === true;
    let isTutorialPhase = !restoredSave && !isShopDisabled;
    let firstCallSoundPending = !restoredSave || restoredSave?.firstCallPending === true;

    // Кадры: 0 — пунктир (нет кошки), 1 — спокойная, 2 — шипящая.
    // После кормления кошка появляется сразу и остаётся до первого шипения.
    const savedCat = restoredSave?.cat;
    let catTargetCall = savedCat?.targetCall ?? 0;
    let catCooldownThrough = savedCat?.cooldownThrough ?? 0;
    let catState = savedCat?.state === 2 || (savedCat?.state === 1 && savedCat?.hissed)
      ? 2 : savedCat?.state === 1 ? 1 : 0;
    if (catState === 0 && catTargetCall > catCooldownThrough && catTargetCall > 0) catState = 1;
    if (catState > 0) catTargetCall = 0; // корм уже был использован
    const catExposed = new Set(savedCat?.version === 2 || savedCat?.version === 3 ? savedCat.exposed ?? [] : []);
    decisionPending = restoredSave?.betweenCalls === true;

    const devicesUsed = restoredSave?.devicesUsed || [false, false, false];
    const chatHistory = restoredSave?.chatHistory || [];
    // В старом сохранении убираем только пару «вопрос о кодовой фразе / ответ»,
    // сохраняя остальные реплики и потраченную энергию.
    if (restoredSave && restoredSave.questionVersion !== 2) {
      for (let i = chatHistory.length - 1; i >= 0; i--) {
        if (/^\[color=#aaaaaa\]>.*(?:кодовую фразу|кодовая фраза)/i.test(chatHistory[i])) {
          chatHistory.splice(i, 2);
        }
      }
    }
    const deviceChatHistory = restoredSave?.deviceChatHistory || [];
    let callNumber =
      Number.isInteger(restoredSave?.callNumber) && restoredSave.callNumber >= 1
        ? restoredSave.callNumber
        : 1;

    let shiftPersons = restoredSave?.shiftPersons;
    if (!shiftPersons) {
      shiftPersons = generateShiftPersons(generatorData);
    }

    // Загружаем инвентарь и активные эффекты
    let coffeeInStock = restoredSave?.inventory?.coffeeInStock ?? false;
    let coinOwned = restoredSave?.inventory?.coinOwned === true;
    let coinPurchased = coinOwned || restoredSave?.inventory?.coinPurchased === true;
    let coinBusy = false;
    let cansInStock = restoredSave?.inventory?.cansInStock ?? restoredSave?.inventory?.cannedStock ?? 0;
    let candlesInStock = restoredSave?.inventory?.candlesInStock ?? restoredSave?.inventory?.candleStock ?? 0;

    let cannedActive = restoredSave?.consumables?.cannedActive?.filter(n => Number.isInteger(n) && n > 0) ?? (restoredSave?.activeEffects?.canTicks > 0 ? [restoredSave.activeEffects.canTicks] : []);
    let candleProtected = restoredSave?.consumables?.candleProtected === true;
    let candleTicks = Math.min(2, restoredSave?.consumables?.candleLeft ?? restoredSave?.activeEffects?.candleTicks ?? 0);
    const usedThisCall = { canned: !!restoredSave?.consumables?.usedThisCall?.canned, candle: !!restoredSave?.consumables?.usedThisCall?.candle };


    // ------------------------------------------------------------------------
    // Список ожидания и текущий абонент
    // ------------------------------------------------------------------------
    function shuffledIndices(n) {
      const a = Array.from({ length: n }, (_, i) => i);
      for (let i = a.length - 1; i > 0; i--) {
        const j = randomInt(i + 1);
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    }
    // Проверяем, что сохранённый порядок — полноценная перестановка индексов смены.
    const isPermutation = (a, n) =>
      Array.isArray(a) &&
      a.length === n &&
      new Set(a).size === n &&
      a.every((v) => Number.isInteger(v) && v >= 0 && v < n);
    const waitOrder = isPermutation(
      restoredSave?.waitOrder,
      shiftPersons.length,
    )
      ? restoredSave.waitOrder.slice()
      : shuffledIndices(shiftPersons.length);
    const crossedCouriers = shiftPersons.map(
      (_, i) => restoredSave?.crossedCouriers?.[i] === true,
    );

    function getSpeaker(person) {
      return person?.isEcho && person.echo_value ? person.echo_value : person;
    }

    // Служебные реплики и вопросы всегда серые и начинаются со стрелки.
    function formatRadioNotice(text) {
      return `[color=#aaaaaa]> ${text}[/color]`;
    }

    // Имя абонента выделено жирным, а его ответ всегда начинается с новой строки.
    function formatCallerReply(text) {
      return `[color=#84e6a6][b]${currentSpeaker.name}:[/b][/color]\n${text}`;
    }

    let currentPerson = restoredSave?.currentPerson || shiftPersons[0] || null;
    // Кодовая фраза больше не является уликой, включая продолжение старой смены.
    // Остальные данные и ошибки уже сгенерированных курьеров не меняем.
    for (const person of [...shiftPersons, currentPerson]) {
      if (!person) continue;
      delete person.code_phrase;
      if (person.echo_value) delete person.echo_value.code_phrase;
      if (Array.isArray(person.mistakes))
        person.mistakes = person.mistakes.filter(field => field !== "code_phrase");
    }
    let currentSpeaker = getSpeaker(currentPerson);

    // ------------------------------------------------------------------------
    // Радиоприёмник: поиск частоты, handshake и установленное соединение
    // ------------------------------------------------------------------------
    let tuned = restoredSave?.radio?.tuned ?? 1000;
    let radioPhase = restoredSave?.radio?.phase === "connected" || (restoredSave && !restoredSave.radio && !firstCallSoundPending && !decisionPending) ? "connected" : "search";
    let handshakeTimer = null;
    // Между звонками сохраняем частоту и переписку. История очистится только
    // при точной настройке на новый сигнал в tuneRadio().
    function prepareRadio(resetFrequency = true, clearHistory = true) {
      radioPhase = "search"; catExposed.clear(); updateCatUI();
      if (resetFrequency) {
        tuned = Math.max(1, Math.min(2000, Math.round(currentSpeaker.frequency * 10) - 5));
      }
      if (clearHistory) chatHistory.length = 0;

      setRadioFrequency(); renderDialog();
    }
    // Частота хранится в десятых долях МГц; диапазон 0.1–200.0 не зацикливается.
    function tuneRadio(delta, checkpoint = true) {
      if (isGameOver || firstCallSoundPending || decisionPending || radioPhase !== "search") return;
      const nextTuned = Math.max(1, Math.min(2000, tuned + delta));
      if (nextTuned === tuned) return;
      tuned = nextTuned;
      setRadioFrequency();
      if (tuned === Math.round(currentSpeaker.frequency * 10)) {
        radioPhase = "handshake";
        if (!applySignalEnergy()) return;
        dialogTab = "radio";
        chatHistory.length = 0;
        chatHistory.push(formatCallerReply("Приём. Курьер вызывает Маяк-11. Маяк, ответьте..."));
        playSound("newCall"); beginCatCall(); updateInventoryUI(); renderDialog();
        handshakeTimer = setTimeout(() => {
          chatHistory.push(formatRadioNotice("Приём. Говорит Маяк-11. Как слышно?")); renderDialog();
          handshakeTimer = setTimeout(() => {
            chatHistory.push(formatCallerReply(generatePhrase("greetings")));
            radioPhase = "connected"; renderDialog(); void saveCheckpoint("action");
          }, 1200);
        }, 1200);
      }
      if (checkpoint || radioPhase !== "search") void saveCheckpoint("action");
    }
    function setRadioFrequency() {
      const frequency = tuned / 10;
      const hasSignal = Number.isFinite(frequency);

      if (radioStandbyText) {
        radioStandbyText.isVisible = false;
      }

      if (radioFreqText) {
        radioFreqText.isVisible = true;
        if (radioMinus) radioMinus.isVisible = true; if (radioPlus) radioPlus.isVisible = true;
        radioFreqText.text = hasSignal
          ? `${frequency.toFixed(1)} MHZ`
          : "--- MHZ";
      }

      // radioTuneKnob намеренно не трогаем: ручка статичная декоративная заглушка.
    }

    function setRadioEmpty() {
      if (radioFreqText) {
        radioFreqText.isVisible = false;
        if (radioMinus) radioMinus.isVisible = false; if (radioPlus) radioPlus.isVisible = false;
      }

      if (radioStandbyText) {
        radioStandbyText.text = "";
        radioStandbyText.opacity = 1;
        radioStandbyText.isVisible = false;
        if (typeof radioStandbyText.moveToTop === "function") {
          radioStandbyText.moveToTop();
        }
      }
    }

    const DEVICE_NAMES = [
      "Анализатор шума",
      "Анализатор голоса",
      "Радар погоды",
    ];
    const callText = () =>
      currentSpeaker && currentSpeaker.frequency
        ? `Частота: ${currentSpeaker.frequency} МГц`
        : `Звонок Nº ${callNumber}`;

    if (isShopDisabled && shopButton) shopButton.isVisible = false;

    // ------------------------------------------------------------------------
    // Отрисовка HUD: энергия, валюта, инвентарь и кошка
    // ------------------------------------------------------------------------
    let lastDisplayedEnergy = NaN;
    let lastDisplayedCredits = NaN;
    let creditsFlashTimer = null;
    const creditsTexts = getAll("creditsText").concat(
      getAll("shopCreditsText"),
    );
    const creditsBaseColor = new Map();
    creditsTexts.forEach((t) => creditsBaseColor.set(t, [...t.colorRgb]));

    function updateEnergyUI() {
      const energy = varManager.instVars.Energy = Math.max(0, Math.min(MAX_ENERGY, varManager.instVars.Energy));
      if (energyText) energyText.isVisible = false;
      if (energy === lastDisplayedEnergy) return;
      if (Number.isFinite(lastDisplayedEnergy) && energy > lastDisplayedEnergy) playSound("energyReFill");
      lastDisplayedEnergy = energy;
      if (energyText) { energyText.text = ""; energyText.isVisible = false; }
      const ratio = Math.max(0, Math.min(1, energy / MAX_ENERGY));
      if (energySegments.length > 0) {
        const litCount = Math.ceil(ratio * energySegments.length);
        energySegments.forEach((seg, i) => {
          seg.isVisible = i < litCount;
        });
        if (energyBar) energyBar.isVisible = false;
        if (energyBarBG) energyBarBG.isVisible = true;
      } else if (energyBar) {
        energyBar.isVisible = ratio > 0;
      }
      const isOutOfEnergy = energy <= 0;
      energyButtons.forEach((btn, idx) => {
        btn.opacity = isOutOfEnergy || devicesUsed[idx] ? 0.2 : 1.0;
      });
    }

    function updateCreditsUI() {
      const credits = varManager.instVars.Credits;
      if (credits === lastDisplayedCredits) return;
      const previous = lastDisplayedCredits;
      lastDisplayedCredits = credits;
      const label = `${CURRENCY_LABEL}: ${credits}`;
      creditsTexts.forEach((t) => {
        if (t.text !== label) t.text = label;
      });
      if (!Number.isNaN(previous)) {
        const flash = credits > previous ? [0.4, 1, 0.5] : [1, 0.4, 0.4];
        creditsTexts.forEach((t) => {
          t.colorRgb = flash;
        });
        clearTimeout(creditsFlashTimer);
        creditsFlashTimer = setTimeout(() => {
          creditsTexts.forEach((t) => {
            t.colorRgb = creditsBaseColor.get(t);
          });
        }, 400);
      }
    }

    function updateInventoryUI() {
      if (coffeeButton) coffeeButton.isVisible = coffeeInStock;
      if (useCanButton) { useCanButton.text = `Съесть консервы (${cansInStock})`; useCanButton.isVisible = cansInStock > 0; }
      if (useCandleButton) { useCandleButton.text = candleTicks > 0 ? `Свеча горит: ${candleTicks}` : `Зажечь свечу (${candlesInStock})`; useCandleButton.isVisible = candlesInStock > 0 || candleTicks > 0; }
      if (useCatFoodButton) {
        const target = decisionPending ? callNumber + 1 : callNumber;
        useCatFoodButton.text = catState === 2 ? "Кошка шипит"
          : catState === 1 || catTargetCall === target ? "Кошка накормлена"
          : target <= catCooldownThrough ? "Кошка отдыхает" : `Покормить кошку (${varManager.instVars.CatFood})`;
        useCatFoodButton.isEnabled = canFeedCat();
        useCatFoodButton.isVisible = varManager.instVars.CatFood > 0 && runtime.globalVars.roomSelect === 1 && !overlay && runtime.globalVars.shopOpen !== 1;
      }
    }

    function updateCatUI() {
      if (!catFace) return;

      if (catFace.animationSpeed !== 0) {
        catFace.stopAnimation();
        catFace.animationSpeed = 0;
      }
      if (catFace.animationFrame !== catState) catFace.animationFrame = catState;
      // Кошка закреплена в первой комнате, не следует за камерой.
      catFace.x = 1647.5;
      catFace.y = 730.5;
      const visible = runtime.globalVars.roomSelect !== 1 && !isGameOver;
      if (catFace.isVisible !== visible) catFace.isVisible = visible;
    }

    // ------------------------------------------------------------------------
    // Диалоги и подстановка данных абонента в реплики
    // ------------------------------------------------------------------------
    let dialogTab = restoredSave?.dialog?.tab || "radio";
    let currentDevice = Number.isInteger(restoredSave?.dialog?.device)
      ? restoredSave.dialog.device
      : null;

    function generatePhrase(categoryKey) {
      // Новый генератор заранее закрепляет реплики за записью смены.
      const prepared = currentPerson?.dialogue?.[categoryKey];
      if (typeof prepared === "string" && prepared) return prepared;
      if (categoryKey === "route") {
        return `Следую из ${currentSpeaker.route?.start || "неизвестной точки"} в ${currentSpeaker.route?.end || "неизвестную точку"}.`;
      }
      if (categoryKey === "sound") return "Посторонних звуков не различаю.";
      if (!config.answers || !config.answers[categoryKey]) return "...";
      let pool = config.answers[categoryKey];
      if (!Array.isArray(pool) || pool.length === 0) return "...";
      const template = pool[randomInt(pool.length)];
      if (!currentSpeaker) return template;
      return template
        .replace(/{name}/g, currentSpeaker.name || "")
        .replace(/{cargo}/g, currentSpeaker.cargo || "")
        .replace(/{weather}/g, currentSpeaker.weather || "")
        .replace(/{biome}/g, currentSpeaker.biome || "")
        .replace(/{route_start}/g, currentSpeaker.route?.start || "")
        .replace(/{route_end}/g, currentSpeaker.route?.end || "");
    }

    // Прокручиваемый DOM-список поверх dialogText. В worker-режиме он отключён.
    let mailScroller = null;
    let mailScrollerLayout = "";
    const mailRows = [];

    function applyMailRowState(row, personIdx) {
      const crossed = crossedCouriers[personIdx];
      row.info.style.textDecoration = crossed ? "line-through" : "none";
      row.info.style.opacity = crossed ? "0.45" : "1";
      row.button.textContent = crossed ? "Вернуть" : "Зачеркнуть";
    }

    function mountMailScroller() {
      if (mailScroller || typeof document === "undefined" || runtime.isInWorker)
        return;
      const box = document.createElement("div");
      box.setAttribute("aria-label", "Список ожидаемых курьеров");
      box.setAttribute("role", "region");
      Object.assign(box.style, {
        position: "fixed",
        zIndex: "999990",
        display: "none",
        overflowY: "auto",
        overflowX: "hidden",
        boxSizing: "border-box",
        padding: "0 8px 12px 0",
        margin: "0",
        background: "transparent",
        color: "rgb(191, 255, 204)",
        fontFamily: "Arial, sans-serif",
        lineHeight: "1.25",
        overscrollBehavior: "contain",
        touchAction: "pan-y",
        scrollbarWidth: "thin",
        scrollbarColor: "rgba(190, 210, 190, .8) transparent",
      });
      const title = document.createElement("div");
      title.textContent = "СПИСОК ОЖИДАЕМЫХ КУРЬЕРОВ:";
      Object.assign(title.style, {
        color: "#84e6a6",
        fontWeight: "bold",
        marginBottom: "0.8em",
      });
      box.appendChild(title);

      waitOrder.forEach((personIdx, pos) => {
        const p = shiftPersons[personIdx];
        const wrap = document.createElement("div");
        Object.assign(wrap.style, {
          display: "flex",
          alignItems: "flex-start",
          gap: "0.6em",
          marginBottom: "0.9em",
        });

        const info = document.createElement("div");
        info.style.flex = "1"; info.style.minWidth = "0"; info.style.overflowWrap = "anywhere";
        const l1 = document.createElement("div");
        l1.textContent = `${pos + 1}. ${p.name} (${p.frequency || "??"} МГц) - ${p.cargo}`;
        l1.style.color = "#84e6a6";
        const l3 = document.createElement("div");
        l3.textContent = `Маршрут: ${p.route?.start || "??"} → ${p.route?.end || "??"}`;
        l3.style.color = "#aaaaaa";
        const l4 = document.createElement("div");
        l4.textContent = `Погода в пункте прибытия: ${p.fax?.arrivalWeather || p.weather || "??"}`;
        l4.style.color = "#aaaaaa";
        const l5 = document.createElement("div");
        l5.textContent = `Ожидаемые звуки: ${p.fax?.expectedSounds?.join(", ") || "Не указаны"}`;
        l5.style.color = "#aaaaaa";
        info.append(l1, l3, l4, l5);

        const button = document.createElement("button");
        button.type = "button";
        Object.assign(button.style, {
          flex: "none",
          cursor: "pointer",
          font: "inherit",
          fontSize: "0.8em",
          padding: "0.25em 0.6em",
          color: "#e6f2e6",
          background: "rgba(40, 70, 50, .9)",
          border: "1px solid #84e6a6",
          borderRadius: "4px",
        });
        button.addEventListener("click", () => {
          playFax();
          crossedCouriers[personIdx] = !crossedCouriers[personIdx];
          applyMailRowState(row, personIdx);
          void saveCheckpoint("action");
        });

        wrap.append(info, button);
        box.appendChild(wrap);
        const row = { info, button };
        mailRows.push(row);
        applyMailRowState(row, personIdx);
      });

      document.body.appendChild(box);
      mailScroller = box;
      window.addEventListener("resize", syncMailScroller);
    }

    function unmountMailScroller() {
      if (typeof window !== "undefined")
        window.removeEventListener("resize", syncMailScroller);
      mailScroller?.remove();
      mailScroller = null;
      mailScrollerLayout = "";
      mailRows.length = 0;
    }

    function syncMailScroller() {
      const wanted =
        dialogTab === "mail" &&
        !!dialogText &&
        !overlay &&
        !isGameOver &&
        runtime.globalVars.shopOpen !== 1 &&
        runtime.globalVars.isTransitioning !== 1 &&
        runtime.globalVars.roomSelect !== 1;

      if (!wanted) {
        if (mailScroller && mailScroller.style.display !== "none") {
          mailScroller.style.display = "none";
        }
        mailScrollerLayout = "";
        return;
      }

      if (!mailScroller) mountMailScroller();
      if (!mailScroller) return;

      const layer = dialogText.layer;
      const [x1, y1] = layer.layerToCssPx(dialogText.x, dialogText.y);
      const [x2, y2] = layer.layerToCssPx(
        dialogText.x + dialogText.width,
        dialogText.y + dialogText.height,
      );
      const width = x2 - x1;
      const height = y2 - y1;

      if (!(width > 0 && height > 0)) {
        if (mailScroller.style.display !== "none")
          mailScroller.style.display = "none";
        mailScrollerLayout = "";
        return;
      }

      const fontSize = Math.max(12, (width / dialogText.width) * 18);
      const layoutKey = `${x1}:${y1}:${width}:${height}:${fontSize}`;
      if (mailScroller.style.display !== "block")
        mailScroller.style.display = "block";

      // tick вызывается каждый кадр; не перезаписываем CSS, если геометрия не изменилась.
      if (layoutKey === mailScrollerLayout) return;
      mailScrollerLayout = layoutKey;
      Object.assign(mailScroller.style, {
        left: `${x1}px`,
        top: `${y1}px`,
        width: `${width}px`,
        height: `${height}px`,
        fontSize: `${fontSize}px`,
      });
    }

    function renderDialog() {
      const radioMode = dialogTab === "radio";
      const questionsMode = dialogTab === "questions";
      const deviceMode = dialogTab === "devices";
      const mailMode = dialogTab === "mail";

      syncMailScroller();
      if (dialogTabRadio)
        dialogTabRadio.animationFrame = radioMode || questionsMode ? 1 : 0;
      if (dialogTabDevices)
        dialogTabDevices.animationFrame = deviceMode ? 1 : 0;
      if (dialogTabListOfExOnes)
        dialogTabListOfExOnes.animationFrame = mailMode ? 1 : 0;

      radioButtons.forEach((b) => {
        b.isVisible = radioMode || questionsMode;
      });
      renderQuestions();

      if (!dialogText) return;
      if (questionsMode || mailMode) {
        dialogText.isVisible = false;
        return;
      } else {
        dialogText.isVisible = true;
      }

      if (radioMode) {
        const visibleHistory = chatHistory.slice(-6);
        dialogText.text =
          visibleHistory.length > 0 ? visibleHistory.join("\n\n") : "";
      } else {
        const visibleDeviceHistory = deviceChatHistory.slice(-4);
        dialogText.text =
          visibleDeviceHistory.length > 0
            ? visibleDeviceHistory.join("\n\n")
            : "Выберите прибор для анализа.";
      }
    }

    // ------------------------------------------------------------------------
    // Вопросы абоненту и переход между вызовами
    // ------------------------------------------------------------------------
    const questions = [
      "Какой груз вы доставляете?",
      "Какая погода в пункте прибытия?",
      "Какой у вас маршрут?",
      "Какие звуки вы слышите?",
    ].slice(0, questionItems.length);
    const questionsAsked = questions.map((_, i) => {
      if (!restoredSave) return false;
      if (restoredSave.questionVersion === 3) return restoredSave.questionsAsked?.[i] === true;
      // Груз и погода сохраняются; старый вопрос о местности не становится маршрутом.
      if (i > 1) return false;
      const oldIndex = restoredSave.questionVersion === 2 ? i : i + 1;
      return restoredSave.questionsAsked?.[oldIndex] === true;
    });

    // Старые сохранения хранили номера строк чек-листа, в том числе кодовую фразу.
    // Восстанавливаем лишь ошибки реально прозвучавших, оставшихся в игре реплик.
    if (![2, 3].includes(savedCat?.version) && catState === 1 && radioPhase === "connected" && !decisionPending) {
      exposeCatMistakes(["name", "frequency", "route"]);
      exposeCatMistakes(QUESTION_CATEGORIES.filter((_, i) => questionsAsked[i]));
    }
    let hoveredQuestion = -1;

    questionItems.forEach((item) => {
      if ("isBbcodeEnabled" in item) item.isBbcodeEnabled = true;
    });

    function renderQuestions() {
      const open = dialogTab === "questions";
      questionItems.forEach((item, i) => {
        const exists = i < questions.length;
        item.isVisible = open && exists;
        if (!exists) return;
        if (questionsAsked[i]) {
          item.colorRgb = [0.5, 0.5, 0.5];
          item.text = `[s]${questions[i]}[/s]`;
        } else {
          item.colorRgb = [1, 1, 1];
          item.text =
            hoveredQuestion === i ? `[u]${questions[i]}[/u]` : questions[i];
        }
      });
    }

    function questionAt(clientX, clientY) {
      if (dialogTab !== "questions") return -1;
      return questionItems.findIndex(
        (item, i) =>
          i < questions.length && isPointerOver(item, clientX, clientY),
      );
    }

    function handleEnergyDepleted() {
      if (isGameOver) return;
      isGameOver = true;
      clearTimeout(handshakeTimer); clearTimeout(nextCallTimer);
      openEndScreen();
    }

    function askQuestion(i) {
      if (i < 0 || i >= questions.length || questionsAsked[i] || varManager.instVars.Energy <= 0) return;

      if (!radioClickAllowed()) return;
      if (catState === 1 && catExposed.size > 0) {
        catState = 2;
        updateCatUI();
        // Звук воспроизводится один раз; кадр шипения остаётся до конца диалога.
        playSound(rnd(["catAngry1", "catAngry2"]), 0.8);
        showSaveNotice("Кошка зашипела!", true);
      }
      varManager.instVars.Energy -= 1;
      varManager.instVars.EnergySpent += 1;
      updateEnergyUI();

      questionsAsked[i] = true;

      const category = QUESTION_CATEGORIES[i];
      const answer = generatePhrase(category);
      exposeCatMistakes([category]);

      chatHistory.push(formatRadioNotice(questions[i]));
      chatHistory.push(formatCallerReply(answer));

      dialogTab = "radio";
      renderQuestions();
      renderDialog();

      if (varManager.instVars.Energy <= 0) {
        handleEnergyDepleted();
      }
      void saveCheckpoint("action");
    }

    function resetQuestions() {
      questionsAsked.fill(false);
      hoveredQuestion = -1;
      renderQuestions();
    }

    // Энергия применяется при подключении: консервы дают +1 за активный заряд,
    // свеча даёт +2 и защищает от штрафа темноты; без неё снимается 1 энергия.
    function applySignalEnergy() {
      let delta = cannedActive.length;
      cannedActive = cannedActive.map(n => n - 1).filter(n => n > 0);
      candleProtected = candleTicks > 0;
      if (candleProtected) { candleTicks--; delta += 2; }
      else { delta--; varManager.instVars.EnergySpent += 1; }
      varManager.instVars.Energy = Math.max(0, Math.min(MAX_ENERGY, varManager.instVars.Energy + delta));
      updateInventoryUI();
      updateEnergyUI();

      if (varManager.instVars.Energy <= 0) {
        handleEnergyDepleted();
        return false;
      }

      return true;
    }

    function startNextCall() {
      if (!decisionPending || isGameOver) return;
      if (callNumber >= 10) {
        isGameOver = true;
        openEndScreen();
        return;
      }

      checklistHistory[String(callNumber)] = listMarks.slice();
      callNumber += 1;
      resetQuestions();

      candleProtected = false;
      usedThisCall.canned = false; usedThisCall.candle = false;

      listMarks.fill(0);
      devicesUsed.fill(false);
      deviceChatHistory.length = 0;

      renderListChecks();
      currentDevice = null;
      dialogTab = "radio";
      hoveredQuestion = -1;

      if (shiftPersons.length > 0) {
        const personIndex = (callNumber - 1) % shiftPersons.length;
        currentPerson = shiftPersons[personIndex];
        currentSpeaker = getSpeaker(currentPerson);

        // Частота не меняется: следующий сигнал игрок ищет с текущего значения.
        if (currentPerson.isEcho) varManager.instVars.EchoTalks += 1;
      }

      decisionPending = false;
      // Не подстраиваем следующий звонок автоматически: игрок продолжает с той же частоты.
      prepareRadio(false, false);
      updateInventoryUI();

      void saveCheckpoint("new-call");
    }

    function showDevice(index) {
      currentDevice = index;
      dialogTab = "devices";
      let deviceText = "";
      const realPerson = currentPerson;
      const analyzer = realPerson.analyzer || {};

      if (index === 0) {
        if (realPerson.analyzerResult) {
          const groups = [
            ["Осадки", "precipitation"],
            ["Ветер", "wind"],
            ["Двигатель", "engine"],
            ["Фон", "background"],
          ];
          deviceText = groups.map(([label, key]) => {
            const sounds = realPerson.analyzerResult[key] || [];
            return `${label}: ${sounds.join(", ") || "Не обнаружено"}`;
          }).join("\n");
        } else {
          // Совместимость с уже сохранёнными записями прежнего генератора.
          const sounds = [];
          if (analyzer.precipitation) sounds.push(`Осадки: ${analyzer.precipitation}`);
          if (analyzer.wind) sounds.push(`Ветер: ${analyzer.wind}`);
          if (analyzer.engine) sounds.push(`Двигатель: ${analyzer.engine}`);
          if (analyzer.other_sounds) sounds.push(`Фон: ${analyzer.other_sounds}`);
          deviceText = sounds.length > 0 ? sounds.join(".\n") : "Фоновый шум не распознан.";
        }
      } else if (index === 1) {
        deviceText = realPerson.voiceAnalysis || "Речь содержит отдельные изменения темпа и громкости.";
      } else if (index === 2) {
        const realWeather = (realPerson.fax?.arrivalWeather || realPerson.weather || "").toLowerCase();
        deviceText = `Радар показывает: ${realWeather} в районе конечного пункта.`;
      }

      deviceChatHistory.push(
        `[color=#84e6a6][b]${DEVICE_NAMES[index]}:[/b][/color]\n${deviceText}`,
      );
      renderDialog();
      void saveCheckpoint("action");
    }

    // ------------------------------------------------------------------------
    // Магазин: объекты, подписи и покупки
    // ------------------------------------------------------------------------
    const shopPanel = getOne("shopPanel");
    const shopCloseButton = getOne("shopCloseButton");
    const shopCoffeeBuyButton = getOne("shopCoffeeBuyButton");
    const shopCatFoodBuyButton = getOne("shopCatFoodBuyButton");

    // Кнопки покупки в магазине (создай в Construct 3)
    const shopCanBuyButton = getOne("shopCanBuyButton");
    const shopCandleBuyButton = getOne("shopCandleBuyButton");

    const shopCoffeeText = getOne("shopCoffeeText");
    const shopCatFoodText = getOne("shopCatFoodText");
    const shopCanText = getOne("shopCanText");
    const shopCandleText = getOne("shopCandleText");
    const shopMessageText = getOne("shopMessageText");

    const SHOP_PART_NAMES = ["shopPanel", "shopTitleText", "shopCreditsText", "shopCloseButton"];
    const shopParts = SHOP_PART_NAMES.flatMap(getAll);

    // DOM-каталог товаров создаётся только в браузере и размещается поверх панели.
    let shopList = null;
    function shopItems() {
      return [
        { title: `Кофе (цена: ${COFFEE_PRICE})`, desc: "Восстанавливает энергию.",
          label: coffeeInStock ? "Куплено" : "Купить", buy: buyCoffee },
        { title: `Кошачий корм (цена: ${CATFOOD_PRICE})`, desc: "Помогает обнаруживать ошибки Эха.",
          label: `Купить (${CATFOOD_MAX - varManager.instVars.CatFood} шт.)`, buy: buyCatFood },
        { title: `Консервы (цена: ${CAN_PRICE})`, desc: "Постепенно восстанавливают энергию.",
          label: `Купить (${CAN_MAX - cansInStock} шт.)`, buy: buyCanned },
        { title: `Свеча (цена: ${CANDLE_PRICE})`, desc: "Восстанавливает энергию и защищает от темноты.",
          label: `Купить (${CANDLE_MAX - candlesInStock} шт.)`, buy: buyCandle },
        { title: "Монета смерти (цена: 8)", desc: "Случайный предмет с непредсказуемым исходом.", label: coinPurchased ? "Куплено" : "Купить", buy: buyCoin },
        { title: `Дополнительный модуль анализатора шума (цена: ${MODULE_PRICE})`, desc: "Увеличивает количество использований анализатора.", label: `Купить (${MODULE_MAX - modulesBought} шт.)`, buy: buyModule },
      ];
    }
    function refreshShopList() {
      if (!shopList) return;
      shopItems().forEach((it, i) => {
        const r = shopList.rows[i];
        if (!r) return;
        r.title.textContent = it.title; r.desc.textContent = it.desc; r.button.textContent = it.label;
      });
    }
    function mountShopList() {
      if (shopList || typeof document === "undefined" || runtime.isInWorker) return;
      const box = document.createElement("div");
      box.setAttribute("aria-label", "Товары магазина");
      Object.assign(box.style, {
        position: "fixed", zIndex: "999991", display: "none", flexDirection: "column", boxSizing: "border-box",
        margin: "0", background: "#101719", color: "rgb(230, 242, 230)", fontFamily: "Arial, sans-serif", lineHeight: "1.2",
      });
      const scroll = document.createElement("div");
      Object.assign(scroll.style, {
        flex: "1", minHeight: "0", overflowY: "auto", overflowX: "hidden", padding: "0 0.4em 0 0",
        overscrollBehavior: "contain", touchAction: "pan-y",
        scrollbarWidth: "thin", scrollbarColor: "rgba(190, 210, 190, .8) transparent",
      });
      const msg = document.createElement("div");
      Object.assign(msg.style, { flex: "none", minHeight: "1.4em", paddingTop: "0.3em", color: "#ffe9a8" });
      const rows = shopItems().map((it) => {
        const wrap = document.createElement("div");
        Object.assign(wrap.style, {
          display: "flex", alignItems: "center", gap: "0.8em", boxSizing: "border-box",
          marginBottom: "0.6em", padding: "0.55em 0.8em",
          background: "#181f24", border: "2px solid #3c4e46", borderRadius: "4px",
        });
        const info = document.createElement("div");
        info.style.flex = "1"; info.style.minWidth = "0"; info.style.overflowWrap = "anywhere";
        const title = document.createElement("div");
        Object.assign(title.style, { fontWeight: "bold", color: "#e6f2e6" });
        const desc = document.createElement("div");
        Object.assign(desc.style, { fontSize: "0.8em", color: "#b9c9bb" });
        info.append(title, desc);
        const button = document.createElement("button");
        button.type = "button";
        Object.assign(button.style, {
          flex: "none", cursor: "pointer", font: "inherit", padding: "0.3em 0.9em",
          color: "#e6f2e6", background: "rgba(40, 70, 50, .9)", border: "1px solid #84e6a6", borderRadius: "6px",
        });
        button.addEventListener("click", () => {
        playClick();
          if (runtime.globalVars.shopOpen !== 1) return;
          shopItems()[rows.indexOf(row)]?.buy();
        });
        wrap.append(info, button);
        scroll.appendChild(wrap);
        const row = { title, desc, button };
        return row;
      });
      box.append(scroll, msg);
      document.body.appendChild(box);
      shopList = { box, scroll, msg, rows };
      refreshShopList();
      window.addEventListener("resize", syncShopList);
    }
    function unmountShopList() {
      if (typeof window !== "undefined") window.removeEventListener("resize", syncShopList);
      shopList?.box.remove();
      shopList = null;
    }
    // ставит список на область панели магазина (панель растягивается на весь экран)
    function syncShopList() {
      const panel = getOne("shopPanel");
      if (runtime.globalVars.shopOpen !== 1 || !panel) { if (shopList) shopList.box.style.display = "none"; return; }
      if (!shopList) mountShopList();
      if (!shopList) return;
      const L = 0.059, R = 0.941, T = 0.271, B = 0.93;
      const left = panel.x - panel.width / 2, top = panel.y - panel.height / 2;
      const [x1, y1] = panel.layer.layerToCssPx(left + L * panel.width, top + T * panel.height);
      const [x2, y2] = panel.layer.layerToCssPx(left + R * panel.width, top + B * panel.height);
      const w = x2 - x1, h = y2 - y1;
      if (!(w > 0 && h > 0)) { shopList.box.style.display = "none"; return; }
      const pxPerUnit = w / ((R - L) * panel.width);
      const designScale = Math.min(panel.width / 1080, panel.height / 621);
      Object.assign(shopList.box.style, {
        display: "flex", left: `${x1}px`, top: `${y1}px`, width: `${w}px`, height: `${h}px`,
        fontSize: `${Math.max(12, 30 * designScale * pxPerUnit)}px`,
      });
    }
    let messageTimer = null;

    function showShopMessage(text, success = false) {
      playSound(success ? "itemBuy" : "cantBuy");
      if (shopList) shopList.msg.textContent = text;
      if (!shopMessageText) return;
      shopMessageText.text = text;
      clearTimeout(messageTimer);
      messageTimer = setTimeout(() => {
        shopMessageText.text = "";
        if (shopList) shopList.msg.textContent = "";
      }, 1800);
    }

    function refreshShopTexts() {
      refreshShopList();
      if (shopCoffeeText)
        shopCoffeeText.text = `Кофе (цена: ${COFFEE_PRICE}) ${coffeeInStock ? "— куплен" : ""}\n+${COFFEE_RESTORE} энергии`;
      if (shopCatFoodText)
        shopCatFoodText.text = `Корм (цена: ${CATFOOD_PRICE})\nПредупреждает об ошибках Эха. Запас: ${varManager.instVars.CatFood}/${CATFOOD_MAX}`;
      if (shopCanText)
        shopCanText.text = `Консервы (цена: ${CAN_PRICE})\nЗапас: ${cansInStock}/${CAN_MAX}`;
      if (shopCandleText)
        shopCandleText.text = `Свечи (цена: ${CANDLE_PRICE})\nЗапас: ${candlesInStock}/${CANDLE_MAX}`;
    }

    // ------------------------------------------------------------------------
    // Экран итогов и памятка оператора
    // ------------------------------------------------------------------------
    const endText = END_TEXT;

    const endFields = END_FIELD_DEFS.map(([name, label, varName]) => ({
      obj: getOne(name),
      label,
      varName,
    }));
    const endTitleText = getOne("endTitleText");

    const hintParts = ["hintPanel", "hintText", "hintCloseButton"].flatMap(
      getAll,
    );
    const hintTextObject = getOne("hintText");


    if (hintTextObject) hintTextObject.text = HINT_MEMO_TEXT;

    let hintScrollerElement = null;
    let hintScrollerCanvas = null;
    let hintScrollerPositionHandler = null;

    function positionHintScroller() {
      if (!hintScrollerElement || !hintScrollerCanvas) return;
      const rect = hintScrollerCanvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      Object.assign(hintScrollerElement.style, {
        left: `${rect.left + rect.width * (96 / 1920)}px`,
        top: `${rect.top + rect.height * (139 / 1080)}px`,
        width: `${rect.width * (1680 / 1920)}px`,
        height: `${rect.height * (800 / 1080)}px`,
        fontSize: `${Math.max(12, rect.width * (34 / 1920))}px`,
      });
    }
    function mountHintScroller() {
      if (
        typeof document === "undefined" ||
        typeof window === "undefined" ||
        runtime.isInWorker
      )
        return;
      if (hintScrollerElement) return;
      const canvas = document.querySelector("canvas");
      if (!canvas) return;
      const scroller = document.createElement("div");
      scroller.setAttribute("aria-label", "Памятка оператора Маяка");
      scroller.setAttribute("role", "region");
      scroller.tabIndex = 0;
      Object.assign(scroller.style, {
        position: "fixed",
        zIndex: "999999",
        overflowY: "auto",
        overflowX: "hidden",
        boxSizing: "border-box",
        padding: "0 18px 24px 0",
        margin: "0",
        color: "rgba(230, 242, 230, 1)",
        background: "transparent",
        fontFamily: "Arial, sans-serif",
        fontWeight: "400",
        lineHeight: "1.28",
        whiteSpace: "pre-wrap",
        overflowWrap: "break-word",
        overscrollBehavior: "contain",
        touchAction: "pan-y",
        scrollbarWidth: "thin",
        scrollbarColor: "rgba(190, 210, 190, .8) transparent",
        WebkitOverflowScrolling: "touch",
      });
      scroller.textContent = HINT_MEMO_TEXT;
      document.body.appendChild(scroller);
      hintScrollerElement = scroller;
      hintScrollerCanvas = canvas;
      hintScrollerPositionHandler = positionHintScroller;
      window.addEventListener("resize", hintScrollerPositionHandler);
      window.addEventListener("scroll", hintScrollerPositionHandler, true);
      positionHintScroller();
      if (hintTextObject) hintTextObject.isVisible = false;
    }
    function unmountHintScroller() {
      if (hintScrollerPositionHandler && typeof window !== "undefined") {
        window.removeEventListener("resize", hintScrollerPositionHandler);
        window.removeEventListener("scroll", hintScrollerPositionHandler, true);
      }
      hintScrollerElement?.remove();
      hintScrollerElement = null;
      hintScrollerCanvas = null;
      hintScrollerPositionHandler = null;
    }

    const endParts = [
      "endPanel",
      "endTitleText",
      "endArrivedText",
      "endLostText",
      "endZonesText",
      "endEchoText",
      "endEnergyText",
      "endMenuButton",
    ].flatMap(getAll);

    // ------------------------------------------------------------------------
    // Адаптивное позиционирование элементов относительно viewport'а
    // ------------------------------------------------------------------------
    const DESIGN_CX = 935;
    const DESIGN_CY = 540;
    const DESIGN_W = 1920;
    const DESIGN_H = 1080;

    const hudButtons = [hintButton, settingsButton, saveNoticeText].filter(
      Boolean,
    );
    const followParts = [
      ...hudButtons,
      ...hintParts,
      ...endParts,
      ...shopParts,
    ];
    const followOffsets = new Map(
      followParts.map((o) => [o, { dx: o.x - DESIGN_CX, dy: o.y - DESIGN_CY }]),
    );
    const fullscreenPanels = new Set([
      ...getAll("hintPanel"),
      ...getAll("endPanel"),
    ]);

    const baseSizes = new Map();
    shopParts.forEach((p) => {
      baseSizes.set(p, {
        x: p.x,
        y: p.y,
        w: p.width,
        h: p.height,
        fontSize: typeof p.fontSize === "number" ? p.fontSize : null,
      });
    });

    function viewRect(layer) {
      try {
        const vp = layer.getViewport();
        return {
          cx: vp.left + vp.width / 2,
          cy: vp.top + vp.height / 2,
          w: vp.width,
          h: vp.height,
        };
      } catch (e) {
        const hw = 960,
          hh = 540;
        const cx = cameraObj ? cameraObj.x : DESIGN_CX;
        const cy = cameraObj ? cameraObj.y : DESIGN_CY;
        return {
          cx: Math.min(Math.max(cx, hw), runtime.layout.width - hw),
          cy: Math.min(Math.max(cy, hh), runtime.layout.height - hh),
          w: 1920,
          h: 1080,
        };
      }
    }

    function centerPartsOnScreen(parts) {
      const cachedViews = new Map();
      const isShopOpen = runtime.globalVars.shopOpen === 1;

      let shopScaleX = 1,
        shopScaleY = 1;
      let basePanelX = 0,
        basePanelY = 0;

      if (isShopOpen && shopPanel && baseSizes.has(shopPanel)) {
        const view = viewRect(shopPanel.layer);
        const basePanel = baseSizes.get(shopPanel);
        shopScaleX = view.w / basePanel.w;
        shopScaleY = view.h / basePanel.h;
        basePanelX = basePanel.x;
        basePanelY = basePanel.y;
      }

      parts.forEach((p) => {
        let view = cachedViews.get(p.layer);
        if (!view) {
          view = viewRect(p.layer);
          cachedViews.set(p.layer, view);
        }
        const off = followOffsets.get(p);

        if (fullscreenPanels.has(p)) {
          p.x = view.cx;
          p.y = view.cy;
          p.width = view.w + 4;
          p.height = view.h + 4;
        } else if (isShopOpen && baseSizes.has(p)) {
          const base = baseSizes.get(p);
          if (p === shopPanel) {
            p.x = view.cx;
            p.y = view.cy;
            p.width = view.w;
            p.height = view.h;
          } else {
            const relX = base.x - basePanelX;
            const relY = base.y - basePanelY;
            p.x = view.cx + relX * shopScaleX;
            p.y = view.cy + relY * shopScaleY;
            p.width = base.w * shopScaleX;
            p.height = base.h * shopScaleY;
            if (base.fontSize)
              p.fontSize = Math.max(
                1,
                base.fontSize * Math.min(shopScaleX, shopScaleY),
              );
          }
        } else if (off) {
          p.x = view.cx + off.dx;
          p.y = view.cy + off.dy;
        }
      });
    }

    const listButtonEarly = getOne("listButton");
    const listPanelEarly = getOne("listPanel");
    const listCloseButtonEarly = getOne("listCloseButton");
    const listRowTextsEarly = getAll("listRowText");
    const listCheckCellsEarly = getAll("listCheckCell");
    const listCrossCellsEarly = getAll("listCrossCell");

    const uiToHideInShop = [
      ...energyButtons,
      candleIndicator,
      radioStandbyText, radioFreqText, radioMinus, radioPlus, radioTuneKnob, getOne("radioPanel"), getOne("dialogPanel"),
      changeFrameButton,
      coffeeButton,
      useCanButton,
      useCandleButton,
      useCatFoodButton,
      shopButton,
      hintButton,
      settingsButton,
      endTempButton,
      dialogTabRadio,
      dialogTabDevices,
      dialogTabListOfExOnes,
      ...radioButtons,
      dialogText,
      energyText,
      energyBar,
      energyBarBG,
      ...energySegments,
      ...creditsTexts,
      ...questionItems,
      listButtonEarly,
      listPanelEarly,
      listCloseButtonEarly,
      ...listRowTextsEarly,
      ...listCheckCellsEarly,
      ...listCrossCellsEarly,
    ].filter(Boolean);

    const savedDomVisibility = new Map();

    // ------------------------------------------------------------------------
    // Открытие и закрытие магазина, подсказки и экрана итогов
    // Видимость скрытых элементов сохраняется, чтобы восстановить её без потерь.
    // ------------------------------------------------------------------------
    function openShop() {
      if (runtime.globalVars.shopOpen === 1 || isShopDisabled) return;
      runtime.globalVars.shopOpen = 1;
      uiToHideInShop.forEach((b) => {
        savedDomVisibility.set(b, b.isVisible);
        b.isVisible = false;
      });
      updateCatUI();
      centerPartsOnScreen(shopParts);
      shopParts.forEach((p) => {
        p.isVisible = true;
        if (typeof p.moveToTop === "function") p.moveToTop();
      });
      if (typeof shopMessageText?.moveToTop === "function")
        shopMessageText.moveToTop();
      if (shopMessageText) shopMessageText.text = "";
      refreshShopTexts();
      syncShopList();
    }

    function closeShop() {
      if (runtime.globalVars.shopOpen === 0) return;
      runtime.globalVars.shopOpen = 0;
      setVisible(shopParts, false);
      syncShopList();
      uiToHideInShop.forEach((b) => {
        b.isVisible = savedDomVisibility.has(b)
          ? savedDomVisibility.get(b)
          : true;
      });
      updateInventoryUI();

      updateCatUI();

      if (firstCallSoundPending && !isTutorialPhase && !overlay) {
        setRadioEmpty();
        updateInventoryUI();
        firstCallSoundPending = false;
        prepareRadio();
        updateInventoryUI();
        void saveCheckpoint("action");
      }

      if (!isShopDisabled) {
        isShopDisabled = true;
        if (shopButton) shopButton.isVisible = false;
        void saveCheckpoint("shop-closed");
      }
    }

    const gameDomButtons = [
      ...energyButtons,
      changeFrameButton,
      coffeeButton,
      useCanButton,
      useCandleButton,
      useCatFoodButton,
      shopButton,
      shopCloseButton,
      shopCoffeeBuyButton,
      shopCatFoodBuyButton,
      shopCanBuyButton,
      shopCandleBuyButton,
      hintButton,
      settingsButton,
      endTempButton,
      dialogTabRadio,
      dialogTabDevices,
      dialogTabListOfExOnes,
      ...radioButtons,
    ].filter(Boolean);

    function openOverlay(kind, parts) {
      if (overlay || runtime.globalVars.isTransitioning === 1) return false;
      overlay = kind;
      gameDomButtons.forEach((b) => {
        savedDomVisibility.set(b, b.isVisible);
        b.isVisible = false;
      });
      updateCatUI();
      centerPartsOnScreen(parts);
      parts.forEach((p) => {
        p.isVisible = true;
        if (typeof p.moveToTop === "function") p.moveToTop();
      });
      return true;
    }

    function closeOverlay(kind, parts) {
      if (overlay !== kind) return;
      setVisible(parts, false);
      gameDomButtons.forEach((b) => {
        b.isVisible = savedDomVisibility.has(b)
          ? savedDomVisibility.get(b)
          : true;
      });
      overlay = null;

      updateCatUI();
    }

    function goToStartMenu() {
      runtime.goToLayout(MENU_LAYOUT);
    }

    const openHint = () => {
      const opened = openOverlay("hint", hintParts);
      if (opened) mountHintScroller();
      return opened;
    };
    const closeHint = () => {
      unmountHintScroller();
      closeOverlay("hint", hintParts);
      if (isTutorialPhase && !isShopDisabled) {
        isTutorialPhase = false;
        openShop();
      }
    };

    // Собираем статистику заранее: отдельный END_LAYOUT получит её через endScreenStats.
    function openEndScreen() {
      if (runtime.layout.name !== GAME_LAYOUT) return;
      endScreenStats = {
        Status: varManager.instVars.Energy <= 0 ? "Смерть" : (callNumber >= 10 && decisionPending && varManager.instVars.CouriersLost === 0 && varManager.instVars.ZonesLost === 0 && varManager.instVars.CouriersArrived === shiftPersons.filter(p => !p.isEcho).length ? "Победа" : "Провал"),
        CouriersArrived: varManager.instVars.CouriersArrived,
        CouriersLost: varManager.instVars.CouriersLost,
        ZonesLost: varManager.instVars.ZonesLost,
        EchoTalks: varManager.instVars.EchoTalks,
        EnergySpent: varManager.instVars.EnergySpent,
      };
      runtime.goToLayout(END_LAYOUT);
    }
    const closeEndScreen = noop;

    // ------------------------------------------------------------------------
    // Карта местности, монета смерти и кнопки поверх игрового canvas
    // ------------------------------------------------------------------------
    // Карта и монета: отдельные DOM-кнопки, не меняющие геометрию радио.
    let mapModal = null, mapButton = null, coinButton = null;
    function makeWallButton(label) {
      const b = document.createElement("button"); b.type = "button"; b.textContent = label;
      Object.assign(b.style, {position:"fixed", zIndex:"999980", background:"#273a32", color:"#e5e9d8", border:"2px solid #82988a", borderRadius:"3px", fontFamily:"Arial,sans-serif", cursor:"pointer", padding:"0", display:"none"});
      document.body.appendChild(b); return b;
    }
    function closeMap() {
      if (overlay !== "map") return;
      mapModal?.remove(); mapModal = null; overlay = null; updateCatUI(); renderDialog();
    }
    function openMap() {
      if (overlay || isGameOver || coinBusy || runtime.globalVars.shopOpen === 1 || runtime.globalVars.isTransitioning === 1) return;
      playClick(); overlay = "map";
      const modal = document.createElement("div"); mapModal = modal;
      Object.assign(modal.style,{position:"fixed",inset:"0",zIndex:"1000000",background:"rgba(0,0,0,.94)",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:"8px",padding:"12px",boxSizing:"border-box"});
      modal.setAttribute("role","dialog"); modal.setAttribute("aria-modal","true"); modal.setAttribute("aria-label","Карта местности");
      const close = document.createElement("button"); close.textContent = "Закрыть карту ×";
      Object.assign(close.style,{background:"#273a32",color:"white",border:"1px solid #82988a",padding:"8px 20px",cursor:"pointer",font:"16px Arial"});
      close.onclick = () => { playClick(); closeMap(); };
      const img = document.createElement("img"); img.alt = "Карта местности Р-42-7";
      Object.assign(img.style,{maxWidth:"100%",maxHeight:"calc(100% - 48px)",minHeight:"0",objectFit:"contain"});
      modal.append(close,img); document.body.appendChild(modal); close.focus();
      Promise.resolve(runtime.assets.getProjectFileUrl("terrain-map.jpg")).then(url=>{if(mapModal===modal) img.src=url;}).catch(()=>{img.alt="Не удалось загрузить карту";});
    }
    function mapEscape(e) { if(e.key === "Escape" && overlay === "map") { e.preventDefault(); closeMap(); } }
    // Итог броска: 60% — неудача, 10% — секретная концовка, 30% — полная энергия.
    async function useCoin() {
      if (!coinOwned || coinBusy || isGameOver || overlay || runtime.globalVars.shopOpen === 1 || runtime.globalVars.isTransitioning === 1) return;
      coinBusy = true; coinOwned = false; playClick();
      const roll = Math.random();
      if (roll >= .7) {
        varManager.instVars.Energy = MAX_ENERGY; updateEnergyUI();
        showSaveNotice("Монета: энергия полностью восстановлена");
        await saveCheckpoint("action"); coinBusy = false; return;
      }
      isGameOver = true; clearTimeout(handshakeTimer); clearTimeout(nextCallTimer);
      try { await storageOperation(deleteCheckpoint); }
      catch(e) { console.error(e); showSaveNotice("Не удалось удалить сохранение",true); }
      loadForNextGame = null;
      if (roll >= .6) {
        endScreenStats = { Status: "Секретная концовка", CoinSecret: true };
        runtime.goToLayout(END_LAYOUT);
      } else {
        endScreenStats = null; runtime.goToLayout(MENU_LAYOUT);
        // В браузере закрытие вкладки может быть запрещено.
        try { window.close(); } catch(e) {}
      }
    }
    if (typeof document !== "undefined" && !runtime.isInWorker) {
      mapButton = makeWallButton("Карта местности"); mapButton.onclick = openMap;
      coinButton = makeWallButton("Монета смерти"); coinButton.onclick = useCoin;
      document.addEventListener("keydown",mapEscape);
    }
    // Координаты и размеры кнопок пересчитываются от фактических границ canvas.
    function syncWallButtons() {
      if (!mapButton || !coinButton) return;
      const canvas = document.querySelector("canvas"); if (!canvas) return;
      const r = canvas.getBoundingClientRect();
      const ready = !overlay && !isGameOver && !coinBusy && runtime.globalVars.shopOpen !== 1 && runtime.globalVars.isTransitioning !== 1;
      for (const [b,visible,x,y] of [[mapButton,ready && runtime.globalVars.roomSelect !== 1,.54,.15],[coinButton,ready && coinOwned,.54,.22]]) {
        Object.assign(b.style,{display:visible?"block":"none",left:`${r.left+r.width*x}px`,top:`${r.top+r.height*y}px`,width:`${r.width*.15}px`,height:`${r.height*.052}px`,fontSize:`${Math.max(12,r.width*.013)}px`});
      }
    }


    setVisible(hintParts, false);
    setVisible(endParts, false);
    setVisible(shopParts, false);
    updateCatUI();

    if (hintButton)
      hintButton.addEventListener("click", () => {
        playClick();
        if (overlay || runtime.globalVars.isTransitioning === 1) return;

        openHint();
      });
    if (hintCloseButton)
      hintCloseButton.addEventListener("click", () => {
        playClick();

        closeHint();
      });

    // ------------------------------------------------------------------------
    // Радиодействия и решения по абоненту
    // ------------------------------------------------------------------------
    const radioClickAllowed = () =>
      !isGameOver &&
      !decisionPending &&
      !firstCallSoundPending && radioPhase === "connected" &&
      runtime.globalVars.isTransitioning !== 1 &&
      runtime.globalVars.shopOpen !== 1 &&
      !overlay;

    if (askButton)
      askButton.addEventListener("click", () => {
        playClick();
        if (!radioClickAllowed()) return;

        dialogTab = dialogTab === "questions" ? "radio" : "questions";
        hoveredQuestion = -1;
        renderDialog();
      });

    // После решения сначала показываем заранее выбранную реакцию абонента.
    function handleDecision(decision) {
      if (decisionPending) return;
      decisionPending = true;
      finishCatCall();
      updateCatUI();
      updateInventoryUI();
      setRadioEmpty();

      try {
        runtime.callFunction("PlayStaticNoise");
      } catch (e) {}

      const reaction = currentPerson?.reactions?.[decision] || "";
      // Финальная реплика добавляется к разговору и остаётся между звонками.
      if (reaction) chatHistory.push(formatCallerReply(reaction));
      deviceChatHistory.length = 0;
      dialogTab = "radio";
      renderDialog();
      void saveCheckpoint("action");
      if (varManager.instVars.Energy <= 0) { handleEnergyDepleted(); return; }

      if (reaction) {
        clearTimeout(nextCallTimer);
        nextCallTimer = setTimeout(() => {
          nextCallTimer = null;
          startNextCall();
        }, 2200);
      } else {
        startNextCall();
      }
    }

    // Оба ошибочных решения применяют один и тот же штраф энергии.
    function applyDecisionPenalty() {
      const askedCount = questionsAsked.filter(Boolean).length;
      const penalty = 1 + Math.floor(askedCount / 2);
      varManager.instVars.Energy = Math.max(
        0,
        varManager.instVars.Energy - penalty,
      );
      varManager.instVars.EnergySpent += penalty;
      updateEnergyUI();
    }

    // ПРИМЕНЕНИЕ ШТРАФА ЭХО ПРИ ПРИНЯТИИ РЕШЕНИЯ
    if (transferButton)
      transferButton.addEventListener("click", () => {
        playClick();
        if (!radioClickAllowed()) return;
        playSound("cordsSent");

        if (currentPerson.isEcho) {
          varManager.instVars.ZonesLost += 1;
          applyDecisionPenalty();
        } else {
          varManager.instVars.CouriersArrived += 1;
        }
        try {
          globalThis.sideEcho?.onDecision?.("transfer", callNumber);
        } catch (e) {}
        handleDecision("transfer");
      });

    if (declineButton)
      declineButton.addEventListener("click", () => {
        playClick();
        if (!radioClickAllowed()) return;
        playSound("cordsNotSent");

        if (!currentPerson.isEcho) {
          varManager.instVars.CouriersLost += 1;
        } else {
          applyDecisionPenalty();
        }
        try {
          globalThis.sideEcho?.onDecision?.("decline", callNumber);
        } catch (e) {}
        handleDecision("decline");
      });

    let leavingToMenu = false;
    if (settingsButton)
      settingsButton.addEventListener("click", async () => {
        playClick();
        if (
          leavingToMenu ||
          overlay ||
          runtime.globalVars.isTransitioning === 1
        )
          return;
        leavingToMenu = true;
        settingsButton.isEnabled = false;

        let saved = await saveCheckpoint("settings");
        if (!saved) {
          try {
            await requestDocumentsFromClick({ forcePicker: true });
            saved = await saveCheckpoint("settings");
          } catch (e) {}
        }
        if (saved) {
          menuBackgroundMode = 1;
          goToStartMenu();
        } else {
          leavingToMenu = false;
          settingsButton.isEnabled = true;
        }
      });

    if (endTempButton)
      endTempButton.addEventListener("click", () => {
        playClick();
        if (overlay || runtime.globalVars.isTransitioning === 1) return;

        openEndScreen();
      });

    if (endMenuButton)
      endMenuButton.addEventListener("click", async () => {
        playClick();

        await storageOperation(deleteCheckpoint);
        goToStartMenu();
      });

    let lastHudX = NaN;
    let lastHudY = NaN;
    const SHOW_HINT_ON_NEW_GAME = true;
    const SHOW_HINT_ON_CONTINUE = false;
    let startHintTicks = (
      restoredSave ? SHOW_HINT_ON_CONTINUE : SHOW_HINT_ON_NEW_GAME
    )
      ? 2
      : 0;

    // ------------------------------------------------------------------------
    // Кадровые обновления: позиционирование, таймеры и контроль энергии
    // ------------------------------------------------------------------------
    // При начале поворота запоминаем целевую комнату. После FadeOut она
    // устанавливается принудительно, поэтому повторный переключатель roomSelect
    // или другое действие не может вернуть камеру в исходную комнату.
    let wasTurning = false;
    let turnTargetRoom = null;
    let turnStartedAt = 0;
    onRuntime("tick2", () => {
      const turning = runtime.globalVars.isTransitioning === 1;
      if (turning && !wasTurning) {
        turnTargetRoom = runtime.globalVars.roomSelect === 1 ? 0 : 1;
        turnStartedAt = performance.now();
        playSound("turn");
      }

      if (turnTargetRoom !== null) {
        const turnFinished = !turning && wasTurning;
        const fadeOutFinished = turning && performance.now() - turnStartedAt >= 350;
        if (fadeOutFinished || turnFinished) {
          runtime.globalVars.roomSelect = turnTargetRoom;
          if (cameraObj) cameraObj.x = turnTargetRoom === 1 ? 2905 : 935;
        }
        if (turnFinished) turnTargetRoom = null;
      }
      wasTurning = turning;

      syncWallButtons();
      const devicesReady = radioClickAllowed();
      energyButtons.forEach((button, i) => { if (!button) return; button.isEnabled = devicesReady && !devicesUsed[i] && (i !== 0 || noiseRemaining > 0); if (i === 0) button.text = `Анализатор шума (${noiseRemaining})`; });
      if (candleIndicator) {
        const candleLabel = `[size=22][color=#ffc752]Свеча горит: ${Math.max(candleTicks, candleProtected ? 1 : 0)} / 2[/color][/size]`;
        if (candleIndicator.text !== candleLabel) candleIndicator.text = candleLabel;
        candleIndicator.x = energyText.x + 490;
        candleIndicator.y = energyText.y + 22;
        candleIndicator.isVisible = (candleTicks > 0 || candleProtected) && runtime.globalVars.roomSelect !== 1 && !turning && !overlay && !isGameOver && runtime.globalVars.shopOpen !== 1;
      }
      if (runtime.globalVars.shopOpen === 1) centerPartsOnScreen(shopParts);

      if (startHintTicks > 0 && --startHintTicks === 0) {
        if (
          !overlay &&
          (runtime.globalVars.isTransitioning === 1 || !openHint())
        )
          startHintTicks = 1;
      }

      if (saveNoticeText?.isVisible) {
        const remaining = saveNoticeExpires - Date.now();
        if (remaining <= 0) saveNoticeText.isVisible = false;
        else saveNoticeText.opacity = Math.min(1, remaining / 550);
      }

      if (hudButtons.length) {
        const view = viewRect(hudButtons[0].layer);
        if (view.cx !== lastHudX || view.cy !== lastHudY) {
          lastHudX = view.cx;
          lastHudY = view.cy;
          for (const button of hudButtons) {
            const offset = followOffsets.get(button);
            button.x = view.cx + offset.dx;
            button.y = view.cy + offset.dy;
          }
        }
      }

      if (changeFrameButton) {
        const view = viewRect(changeFrameButton.layer);
        const offsetX = runtime.globalVars.roomSelect === 1 ? 865 : -950;
        const targetX = view.cx + offsetX;
        const targetY = view.cy - 200;
        if (changeFrameButton.x !== targetX) changeFrameButton.x = targetX;
        if (changeFrameButton.y !== targetY) changeFrameButton.y = targetY;
      }

      if (useCatFoodButton && coffeeButton) {
        useCatFoodButton.x = coffeeButton.x;
        useCatFoodButton.y = coffeeButton.y - 315;
        useCatFoodButton.width = coffeeButton.width;
        useCatFoodButton.height = coffeeButton.height;
        useCatFoodButton.isVisible = varManager.instVars.CatFood > 0 && runtime.globalVars.roomSelect === 1 && !turning && !overlay && !isGameOver && runtime.globalVars.shopOpen !== 1;
        useCatFoodButton.isEnabled = canFeedCat();
      }
      if (catFace) updateCatUI();
      if (listPanel?.isVisible) renderListChecks();
      if (energyText) energyText.isVisible = false;
      if (varManager.instVars.Energy !== lastDisplayedEnergy) updateEnergyUI();
      if (varManager.instVars.Credits !== lastDisplayedCredits)
        updateCreditsUI();

      if (varManager.instVars.Energy <= 0 && !isGameOver) handleEnergyDepleted();
    });

    if (shopButton)
      shopButton.addEventListener("click", () => {
        playClick();
        if (runtime.globalVars.isTransitioning === 1) return;
        openShop();
      });

    let shopExitConfirmed = false;
    function requestCloseShop() {
      if (runtime.globalVars.shopOpen === 0) return;
      if (runtime.globalVars.isTransitioning === 1) return;
      if (varManager.instVars.Credits > 0 && !shopExitConfirmed) { shopExitConfirmed = true; showShopMessage("Остались талоны! Вернуться в магазин нельзя. Нажмите закрыть ещё раз для выхода."); return; }
      closeShop();
    }

    if (shopCloseButton) {
      shopCloseButton.addEventListener("click", () => { playClick(); requestCloseShop(); });
    }

    // ------------------------------------------------------------------------
    // Покупки: проверка магазина, остатка товара и баланса перед списанием
    // ------------------------------------------------------------------------
    function buyModule() {
      shopExitConfirmed = false;
      if (runtime.globalVars.shopOpen !== 1) return;
      if (modulesBought >= MODULE_MAX) { showShopMessage("Модулей больше нет в наличии"); return; }
      if (varManager.instVars.Credits < MODULE_PRICE) { showShopMessage("Не хватает талонов"); return; }
      varManager.instVars.Credits -= MODULE_PRICE; modulesBought++; noiseRemaining += 2;
      updateCreditsUI(); showShopMessage("Модуль куплен", true); refreshShopTexts();
      void saveCheckpoint("purchase");
    }

    function buyCoin() {
      shopExitConfirmed = false;
      if (runtime.globalVars.shopOpen !== 1 || coinBusy) return;
      if (coinPurchased) { showShopMessage("Монета уже приобретена"); return; }
      if (varManager.instVars.Credits < 8) { showShopMessage("Не хватает талонов"); return; }
      varManager.instVars.Credits -= 8; coinPurchased = true; coinOwned = true;
      updateCreditsUI(); showShopMessage("Монета смерти куплена", true); refreshShopTexts();
      void saveCheckpoint("purchase");
    }

    function buyCoffee() {
      shopExitConfirmed = false;
      if (runtime.globalVars.shopOpen === 0) return;
      if (coffeeInStock) { showShopMessage("Кофе уже куплен"); return; }
      if (varManager.instVars.Credits < COFFEE_PRICE) { showShopMessage("Не хватает талонов"); return; }
      varManager.instVars.Credits -= COFFEE_PRICE; coffeeInStock = true;
      updateCreditsUI(); showShopMessage("Кофе куплен", true); refreshShopTexts();
      void saveCheckpoint("purchase");
    }

    function buyCatFood() {
      shopExitConfirmed = false;
      if (runtime.globalVars.shopOpen === 0) return;
      if (varManager.instVars.CatFood >= CATFOOD_MAX) { showShopMessage("Корма больше нет в наличии"); return; }
      if (varManager.instVars.Credits < CATFOOD_PRICE) { showShopMessage("Не хватает талонов"); return; }
      varManager.instVars.Credits -= CATFOOD_PRICE;
      varManager.instVars.CatFood += 1;

      showShopMessage("Корм куплен", true);
      void saveCheckpoint("action");
      updateCreditsUI(); refreshShopTexts();
    }

    function buyCanned() {
      if (runtime.globalVars.shopOpen === 0) return;
      if (cansInStock >= CAN_MAX) { showShopMessage("Консервов больше нет в наличии"); return; }
      if (varManager.instVars.Credits < CAN_PRICE) { showShopMessage("Не хватает талонов"); return; }
      varManager.instVars.Credits -= CAN_PRICE; cansInStock += 1;
      updateCreditsUI(); showShopMessage("Консервы куплены", true); refreshShopTexts();
      void saveCheckpoint("purchase");
    }

    function buyCandle() {
      shopExitConfirmed = false;
      if (runtime.globalVars.shopOpen === 0) return;
      if (candlesInStock >= CANDLE_MAX) { showShopMessage("Свечей больше нет в наличии"); return; }
      if (varManager.instVars.Credits < CANDLE_PRICE) { showShopMessage("Не хватает талонов"); return; }
      varManager.instVars.Credits -= CANDLE_PRICE; candlesInStock += 1;
      updateCreditsUI(); showShopMessage("Свеча куплена", true); refreshShopTexts();
      void saveCheckpoint("purchase");
    }

    onRuntime("keydown", (e) => {
      if (e.key !== "Escape") return;
      if (overlay === "hint") {
        closeHint();
        return;
      }
      if (overlay) return;
      requestCloseShop();
    });

    // ------------------------------------------------------------------------
    // Использование расходников на HUD и работа анализаторов
    // ------------------------------------------------------------------------
    if (coffeeButton) {
      coffeeButton.addEventListener("click", () => {
        playClick();
        if (
          runtime.globalVars.isTransitioning === 1 ||
          runtime.globalVars.shopOpen === 1 ||
          !coffeeInStock || isGameOver || overlay
        )
          return;
        if (varManager.instVars.Energy >= MAX_ENERGY) {
          showSaveNotice("Энергия уже на максимуме", true);
          return;
        }
        coffeeInStock = false;
        varManager.instVars.Energy = Math.min(
          MAX_ENERGY,
          varManager.instVars.Energy + COFFEE_RESTORE,
        );
        updateEnergyUI();
        coffeeButton.isVisible = false;
        void saveCheckpoint("action");
      });
    }

    // «между сигналами»: до первого вопроса и прибора в текущем сигнале
    function canUseBetweenSignals() {
      if (isGameOver || overlay || runtime.globalVars.isTransitioning === 1 || runtime.globalVars.shopOpen === 1) return false;
      if (radioPhase !== "search" && !decisionPending) {
        showSaveNotice("Это можно использовать только между сигналами", true);
        return false;
      }
      return true;
    }

    if (useCanButton)
      useCanButton.addEventListener("click", () => {
        playClick();
        if (cansInStock <= 0 || !canUseBetweenSignals()) return;
        if (usedThisCall.canned) { showSaveNotice("Консервы: не больше 1 раза за сигнал", true); return; }
        cansInStock -= 1; usedThisCall.canned = true;
        cannedActive.push(2);
        varManager.instVars.Energy = Math.min(MAX_ENERGY, varManager.instVars.Energy + 6);
        updateEnergyUI(); updateInventoryUI();
        void saveCheckpoint("action");
      });

    if (useCandleButton)
      useCandleButton.addEventListener("click", () => {
        playClick();
        if (candlesInStock <= 0 || !canUseBetweenSignals()) return;
        if (candleTicks > 0) { showSaveNotice("Свеча уже горит", true); return; }
        if (usedThisCall.candle) { showSaveNotice("Свеча: не больше 1 раза за сигнал", true); return; }
        candlesInStock -= 1; usedThisCall.candle = true;
        candleTicks = 2;   // действует со следующего сигнала
        updateInventoryUI();
        void saveCheckpoint("action");
      });

    if (useCatFoodButton) {
      useCatFoodButton.addEventListener("click", () => {
        if (runtime.globalVars.roomSelect !== 1 || runtime.globalVars.isTransitioning === 1) return;
        if (!canFeedCat()) return;
        varManager.instVars.CatFood -= 1;
        catState = 1;
        catTargetCall = 0;
        catExposed.clear();
        updateCatUI();
        playSound("catHappy");
        updateInventoryUI();
        showSaveNotice("Кошка накормлена.");
        void saveCheckpoint("action");
      });
    }

    energyButtons.forEach((button, index) => {
      button.isEnabled = radioClickAllowed();
      button.addEventListener("click", () => {
        if (!radioClickAllowed()) return;
        playClick();
        if (
          isGameOver ||
          runtime.globalVars.isTransitioning === 1 ||
          runtime.globalVars.shopOpen === 1
        )
          return;
        if (devicesUsed[index]) {
          dialogTab = "devices";
          renderDialog();
          return;
        }

        const cost = energyCosts[index] || 1;
        if (varManager.instVars.Energy < cost) {
          if (dialogText) {
            dialogTab = "devices";
            renderDialog();
            deviceChatHistory.push(
              `[color=#ff6666]Недостаточно энергии.[/color]`,
            );
          }
          return;
        }

        if (index === 0 && noiseRemaining <= 0) return;
        if (index === 0) noiseRemaining--;
        playSound("device");
        devicesUsed[index] = true;
        showDevice(index);
        varManager.instVars.Energy -= cost;
        varManager.instVars.EnergySpent += cost;
        updateEnergyUI();
        void saveCheckpoint("action");

        if (varManager.instVars.Energy <= 0) {
          varManager.instVars.Energy = 0;
          updateEnergyUI();
          handleEnergyDepleted();
        }
      });
    });

    // ------------------------------------------------------------------------
    // Чек-лист вызова: отображение, история и отметки игрока
    // ------------------------------------------------------------------------
    const listButton = listButtonEarly;
    const listPanel = listPanelEarly;
    const listCloseButton = listCloseButtonEarly;
    const listRowTexts = listRowTextsEarly.sort((a, b) => a.y - b.y);
    const listCheckCells = listCheckCellsEarly.sort((a, b) => a.y - b.y);
    const listCrossCells = listCrossCellsEarly.sort((a, b) => a.y - b.y);
    const listParts = [...listRowTexts, ...listCheckCells, ...listCrossCells];
    const setListParts = (visible) => { setVisible(listParts, visible); if (listButton) listButton.isVisible = !visible; };

    const checklistTexts =
      Array.isArray(config.checklist) && config.checklist.length
        ? config.checklist
        : [
            "Есть в списке?",
            "Совпадают данные?",
            "Совпадает погода?",
            "Совпадают заявленные звуки?",
            "Однотипен голос?",
          ];
    listRowTexts.forEach((t, i) => {
      t.text = [checklistTexts[0], "Маршрут совпадает", "Груз совпадает", ...checklistTexts.slice(2)][i] ?? "";
    });

    if (listPanel) listPanel.isVisible = false;
    if (listCloseButton) listCloseButton.isVisible = false;
    // checklistVersion 2 добавляет строки маршрута и груза; старые saves сдвигаются.
    const checklistHistory = Object.create(null);
    const savedHistory = restoredSave?.checklistHistory;

    if (
      savedHistory &&
      typeof savedHistory === "object" &&
      !Array.isArray(savedHistory)
    ) {
      for (const [key, marks] of Object.entries(savedHistory)) {
        if (!/^[1-9]\d*$/.test(key) || !Array.isArray(marks)) continue;
        checklistHistory[key] = listRowTexts.map((_, i) =>
          (restoredSave?.checklistVersion === 2 ? marks[i] : (i === 1 || i === 2 ? 0 : marks[i > 2 ? i - 1 : i])) || 0,
        );
      }
    }

    const restoredMarks = Array.isArray(restoredSave?.listMarks)
      ? restoredSave.listMarks
      : (checklistHistory[String(callNumber)] ?? []);
    const listMarks = listRowTexts.map((_, i) => {
      const saved = restoredSave?.checklistVersion === 2 ? restoredMarks[i] : (i === 1 || i === 2 ? 0 : restoredMarks[i > 2 ? i - 1 : i]);
      return saved === 1 || saved === 2 ? saved : 0;
    });

    function renderListChecks() {
      const setFrame = (cell, target) => {
        // Панель обновляется в tick2: уже установленный кадр не трогаем повторно.
        if (cell.animationFrame === target && cell.animationSpeed === 0) return;
        cell.animationSpeed = 0;
        cell.stopAnimation();
        cell.animationFrame = target;
      };
      listMarks.forEach((mark, i) => {
        if (listCheckCells[i]) setFrame(listCheckCells[i], mark === 1 ? 1 : 0);
        if (listCrossCells[i]) setFrame(listCrossCells[i], mark === 2 ? 1 : 0);
      });
    }
    renderListChecks();
    setListParts(false);

    // ------------------------------------------------------------------------
    // Механика кошки: найденные несоответствия, появление и реакция на ошибки
    // ------------------------------------------------------------------------
    function canFeedCat() {
      const target = decisionPending ? callNumber + 1 : callNumber;
      return varManager.instVars.CatFood > 0 && !isGameOver && !overlay &&
        runtime.globalVars.shopOpen !== 1 && runtime.globalVars.isTransitioning !== 1 &&
        (decisionPending || firstCallSoundPending || radioPhase === "search") &&
        target <= 10 && target > catCooldownThrough && catState === 0 && catTargetCall !== target;
    }
    function exposeCatMistakes(fields) {
      if (catState !== 1 || !currentPerson?.isEcho) return;
      const aliases = {
        frequency: ["frequency", "frequency_mhz"],
        route: ["route", "start_location_id", "end_location_id"],
        cargo: ["cargo", "cargo_id"],
        weather: ["weather", "arrival_weather_claim_id"],
        sound: ["sound", "sound_claims"],
        biome: ["biome"],
        name: ["name"],
      };
      for (const field of fields) {
        const candidates = aliases[field] || [field];
        if (candidates.some((candidate) => currentPerson.mistakes?.includes(candidate))) {
          catExposed.add(field);
        }
      }
    }
    function beginCatCall() {
      if (catState === 0 && catTargetCall === callNumber && callNumber > catCooldownThrough) {
        catState = 1;
        catTargetCall = 0;
      }
      catExposed.clear();
      if (catState === 1) exposeCatMistakes(["name", "frequency", "route"]);
      updateCatUI();
    }
    function finishCatCall() {
      if (catState === 2) {
        // Перезарядка включает весь следующий звонок, даже если его сразу отклонить.
        catState = 0;
        catTargetCall = 0;
        catCooldownThrough = callNumber + 1;
      } else if (callNumber >= catCooldownThrough) {
        catCooldownThrough = 0;
      }
      // Спокойная кошка не уходит: следующий звонок не требует нового корма.
      catExposed.clear();
    }
    function setListMark(index, mark) {
      playWriteList();
      listMarks[index] = listMarks[index] === mark ? 0 : mark;
      renderListChecks();
      void saveCheckpoint("action");
    }

    let saveRevision =
      Number.isSafeInteger(restoredSave?.revision) && restoredSave.revision >= 0
        ? restoredSave.revision
        : 0;

    // ------------------------------------------------------------------------
    // Снимок состояния и автосохранение
    // Структура version: 2 сохранена для совместимости с существующими файлами.
    // ------------------------------------------------------------------------
    function makeCheckpoint() {
      const variables = {};
      for (const name of VAR_NAMES) variables[name] = varManager.instVars[name];
      const currentMarks = listMarks.slice();
      const allCallMarks = Object.fromEntries(
        Object.entries(checklistHistory).map(([call, marks]) => [
          call,
          marks.slice(),
        ]),
      );
      allCallMarks[String(callNumber)] = currentMarks.slice();
      return {
        version: 2,
        revision: ++saveRevision,
        savedAt: new Date().toISOString(),
        variables,
        roomSelect: runtime.globalVars.roomSelect === 1 ? 1 : 0,
        inventory: {
          coffeeInStock, coinOwned, coinPurchased, modulesBought, noiseRemaining,
          cansInStock,
          candlesInStock,
          catFood: varManager.instVars.CatFood,
        },
        activeEffects: { canTicks: Math.max(0, ...cannedActive), candleTicks },
        consumables: { cannedActive: cannedActive.slice(), candleLeft: candleTicks, candleProtected, usedThisCall: { ...usedThisCall } },
        dialog: {
          tab: dialogTab === "questions" ? "radio" : dialogTab,
          device: currentDevice,
        },
        questionVersion: 3,
        questionsAsked: questionsAsked.map(Boolean),
        devicesUsed: devicesUsed.slice(),
        chatHistory: radioPhase === "handshake"
          ? [
              ...chatHistory.slice(0, 1),
              formatRadioNotice("Приём. Говорит Маяк-11. Как слышно?"),
              formatCallerReply(generatePhrase("greetings")),
            ]
          : chatHistory.slice(),
        deviceChatHistory: deviceChatHistory.slice(),
        callNumber,
        currentPerson: currentPerson,
        shiftPersons: shiftPersons,
        waitOrder: waitOrder.slice(),
        crossedCouriers: crossedCouriers.slice(),
        checklistVersion: 2,
        generatorVersion: 4,
        listMarks: currentMarks,
        checklistHistory: allCallMarks,
        isShopDisabled: isShopDisabled,
        betweenCalls: decisionPending,
        firstCallPending: firstCallSoundPending,
        radio: { tuned, phase: radioPhase === "handshake" ? "connected" : radioPhase },
        cat: { version: 3, targetCall: catTargetCall, cooldownThrough: catCooldownThrough, state: catState, exposed: [...catExposed] },
      };
    }

    function showSaveNotice(text, isError = false) {
      if (!saveNoticeText || runtime.layout.name !== GAME_LAYOUT) return;
      saveNoticeText.text = text;
      saveNoticeText.colorRgb = isError ? [1, 0.38, 0.36] : [0.36, 1, 0.55];
      saveNoticeText.opacity = 1;
      saveNoticeText.isVisible = true;
      saveNoticeExpires = Date.now() + (text === "." ? 500 : 3500);
      const view = viewRect(saveNoticeText.layer);
      const off = followOffsets.get(saveNoticeText);
      if (off) {
        saveNoticeText.x = view.cx + off.dx;
        saveNoticeText.y = view.cy + off.dy;
      }
    }
    if (newGameSaveWarning) {
      showSaveNotice(newGameSaveWarning, true);
      newGameSaveWarning = "";
    }

    // После завершения игры новые снимки не создаются, чтобы не перезаписать итог.
    function saveCheckpoint(reason) {
      if (!SAVE_REASONS.has(reason) || isGameOver) return Promise.resolve(false);
      const snapshot = makeCheckpoint();
      return storageOperation(() => writeCheckpoint(snapshot))
        .then(() => {
          showSaveNotice(".");
          return true;
        })
        .catch((e) => {
          saveFolderProblem = e?.message || String(e);
          showSaveNotice("ОШИБКА СОХРАНЕНИЯ", true);
          return false;
        });
    }

    // ------------------------------------------------------------------------
    // Указатель: hit-testing, вкладки, вопросы и ячейки чек-листа
    // ------------------------------------------------------------------------
    function isPointerOver(instance, clientX, clientY) {
      if (!instance || !instance.isVisible) return false;
      const [lx, ly] = instance.layer.cssPxToLayer(clientX, clientY);
      const left = instance.x - instance.width * instance.originX;
      const right = instance.x + instance.width * (1 - instance.originX);
      const top = instance.y - instance.height * instance.originY;
      const bottom = instance.y + instance.height * (1 - instance.originY);
      return lx >= left && lx <= right && ly >= top && ly <= bottom;
    }

    // Один шаг меняет частоту на 0.1 МГц. Интервал 10 мс даёт прохождение
    // всего диапазона 0.1–200.0 примерно за 20 секунд с учётом задержки 250 мс.
    const RADIO_HOLD_INITIAL_DELAY_MS = 250;
    const RADIO_HOLD_STEP_MS = 10;
    const RADIO_HOLD_MAX_STEPS_PER_TICK = 6;
    let radioHold = null;
    function canTuneHeldRadio() {
      return !isGameOver && !firstCallSoundPending && !decisionPending &&
        radioPhase === "search" && !overlay && !coinBusy &&
        runtime.globalVars.shopOpen !== 1 && runtime.globalVars.isTransitioning !== 1 &&
        runtime.globalVars.roomSelect !== 1;
    }
    function stopRadioHold(e) {
      if (!radioHold || (e?.pointerId != null && e.pointerId !== radioHold.id)) return;
      const dirty = radioHold.dirty;
      radioHold = null;
      if (dirty && radioPhase === "search" && !isGameOver) void saveCheckpoint("action");
    }
    function startRadioHold(e, delta, button) {
      if (radioHold || !canTuneHeldRadio()) return;
      const previousTuned = tuned;
      tuneRadio(delta);
      if (tuned === previousTuned || !canTuneHeldRadio()) return;
      const now = performance.now();
      radioHold = { id: e.pointerId, delta, button, next: now + RADIO_HOLD_INITIAL_DELAY_MS, dirty: false };
    }
    function updateRadioHold() {
      if (!radioHold) return;
      if (!canTuneHeldRadio() || !radioHold.button.isVisible) { stopRadioHold(); return; }
      const now = performance.now();
      if (now < radioHold.next) return;

      // Накапливаем шаги по времени, а не полагаемся на частоту кадров.
      // Каждый отдельный шаг проверяет сигнал и границы диапазона.
      let steps = 0;
      while (radioHold && now >= radioHold.next && steps < RADIO_HOLD_MAX_STEPS_PER_TICK) {
        const previousTuned = tuned;
        tuneRadio(radioHold.delta, false);
        if (tuned === previousTuned) { stopRadioHold(); return; }
        radioHold.dirty = true;
        radioHold.next += RADIO_HOLD_STEP_MS;
        steps++;
        if (!canTuneHeldRadio()) { stopRadioHold(); return; }
      }
      // После редкого долгого кадра не прокручиваем большой накопленный долг.
      if (radioHold && now >= radioHold.next) radioHold.next = now + RADIO_HOLD_STEP_MS;
    }
    function radioHoldMove(e) {
      if (!radioHold || e.pointerId !== radioHold.id) return;
      if ((e.pointerType === "mouse" && (e.buttons & 1) === 0) ||
          !isPointerOver(radioHold.button, e.clientX, e.clientY)) stopRadioHold(e);
    }
    function radioHoldVisibility() { if (document.hidden) stopRadioHold(); }
    onRuntime("pointerup", stopRadioHold);
    onRuntime("pointercancel", stopRadioHold);
    onRuntime("pointermove", radioHoldMove);
    onRuntime("tick", updateRadioHold);
    if (typeof window !== "undefined") {
      window.addEventListener("pointerup", stopRadioHold, true);
      window.addEventListener("pointercancel", stopRadioHold, true);
      window.addEventListener("blur", stopRadioHold);
      window.addEventListener("pointermove", radioHoldMove, true);
      document.addEventListener("visibilitychange", radioHoldVisibility);
    }

    onRuntime("pointerdown", (e) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      if (
        runtime.globalVars.isTransitioning === 1 ||
        runtime.globalVars.shopOpen === 1 ||
        overlay ||
        isGameOver
      )
        return;

      if (isPointerOver(radioMinus, e.clientX, e.clientY)) { startRadioHold(e, -1, radioMinus); return; }
      if (isPointerOver(radioPlus, e.clientX, e.clientY)) { startRadioHold(e, 1, radioPlus); return; }
      if (isPointerOver(listButton, e.clientX, e.clientY)) {
        const expanded = !listPanel.isVisible;
        playSound(expanded ? "openList" : "closeList");
        listPanel.isVisible = expanded;
        if (listCloseButton) listCloseButton.isVisible = expanded;
        renderListChecks();
        setListParts(expanded);
        return;
      }

      if (isPointerOver(dialogTabRadio, e.clientX, e.clientY)) {
        playClick();
        if (dialogTab !== "radio" && dialogTab !== "questions") {
          dialogTab = "radio";
          hoveredQuestion = -1;
          renderDialog();
        }
        return;
      }
      if (isPointerOver(dialogTabDevices, e.clientX, e.clientY)) {
        playClick();
        if (dialogTab !== "devices") {
          dialogTab = "devices";
          hoveredQuestion = -1;
          renderDialog();
        }
        return;
      }
      if (isPointerOver(dialogTabListOfExOnes, e.clientX, e.clientY)) {
        playClick();
        if (dialogTab !== "mail") {
          dialogTab = "mail";
          hoveredQuestion = -1;
          renderDialog();
        }
        return;
      }

      const clickedQuestion = questionAt(e.clientX, e.clientY);
      if (clickedQuestion >= 0) {
        playClick();
        askQuestion(clickedQuestion);
        return;
      }
      if (!listPanel.isVisible) return;

      if (isPointerOver(listCloseButton, e.clientX, e.clientY)) {
        playSound("closeList");
        listPanel.isVisible = false;
        if (listCloseButton) listCloseButton.isVisible = false;
        setListParts(false);
        return;
      }

      for (let i = 0; i < listMarks.length; i++) {
        if (isPointerOver(listCheckCells[i], e.clientX, e.clientY)) {
          setListMark(i, 1);
          break;
        }

        if (isPointerOver(listCrossCells[i], e.clientX, e.clientY)) {
          setListMark(i, 2);
          break;
        }
      }
    });

    onRuntime("pointermove", (e) => {
      if (
        dialogTab !== "questions" ||
        overlay ||
        runtime.globalVars.shopOpen === 1 ||
        isGameOver
      )
        return;
      const idx = questionAt(e.clientX, e.clientY);
      const hovered = idx >= 0 && !questionsAsked[idx] ? idx : -1;
      if (hovered === hoveredQuestion) return;
      hoveredQuestion = hovered;
      renderQuestions();
    });

    onRuntime("tick", syncMailScroller);
    onRuntime("tick", syncShopList);

    // Восстанавливаем радио из сохранения либо запускаем поиск для нового вызова.
    if (!restoredSave && !firstCallSoundPending && chatHistory.length === 0) {
      if (currentSpeaker)
        chatHistory.push(formatCallerReply(generatePhrase("greetings")));
    }

    if (decisionPending) {
      startNextCall();
    } else if (restoredSave && firstCallSoundPending) {
      firstCallSoundPending = false;
      prepareRadio(); updateInventoryUI();
      void saveCheckpoint("action");
    } else if (radioPhase === "connected") setRadioFrequency();
    else if (!firstCallSoundPending) { if (restoredSave?.radio?.phase === "search") setRadioFrequency(); else prepareRadio(); }
    else setRadioEmpty();
    updateEnergyUI();
    updateCreditsUI();
    refreshShopTexts();
    renderDialog();
    updateCatUI();
    updateInventoryUI();

    // ------------------------------------------------------------------------
    // Режим разработчика: скрытая панель, включается комбинацией C + D + "-".
    // Не сохраняется между запусками и не влияет на игру, пока панель скрыта.
    // ------------------------------------------------------------------------
    let debugPanel = null;
    let debugInfo = null;
    const debugPressedKeys = new Set();

    function debugRefreshUI() {
      updateEnergyUI();
      updateCreditsUI();
      updateInventoryUI();
      updateCatUI();
      syncWallButtons();
    }

    function debugSkipCall() {
      if (isGameOver || runtime.globalVars.isTransitioning === 1) return;
      clearTimeout(handshakeTimer);
      clearTimeout(nextCallTimer);
      handshakeTimer = null;
      nextCallTimer = null;

      if (callNumber >= 10) {
        openEndScreen();
        return;
      }

      // Закрываем блокирующие окна и завершаем обучение. Иначе пропуск
      // первого звонка мог оставить radioClickAllowed() навсегда выключенным.
      if (overlay === "map") closeMap();
      else if (overlay === "hint") closeHint();
      if (runtime.globalVars.shopOpen === 1) closeShop();
      isTutorialPhase = false;
      firstCallSoundPending = false;

      // Принудительно завершаем текущий этап решения: следующий абонент
      // появляется сразу, без настройки частоты и ожидания реплик.
      decisionPending = true;
      startNextCall();
    }

    function debugPlayEnding(kind) {
      clearTimeout(handshakeTimer);
      clearTimeout(nextCallTimer);

      if (kind === "death") {
        varManager.instVars.Energy = 0;
        updateEnergyUI();
        handleEnergyDepleted();
      } else if (kind === "secret") {
        isGameOver = true;
        endScreenStats = { Status: "Секретная концовка", CoinSecret: true };
        runtime.goToLayout(END_LAYOUT);
      } else {
        openEndScreen();
      }
    }

    function toggleDebugPanel() {
      if (!debugPanel) return;
      debugPanel.style.display =
        debugPanel.style.display === "none" ? "flex" : "none";
    }

    function mountDebugPanel() {
      if (debugPanel || typeof document === "undefined" || runtime.isInWorker) return;

      const panel = document.createElement("div");
      Object.assign(panel.style, {
        position: "fixed",
        top: "12px",
        right: "12px",
        zIndex: "2000000",
        display: "none",
        flexDirection: "column",
        gap: "7px",
        width: "min(390px, calc(100vw - 24px))",
        maxHeight: "calc(100vh - 24px)",
        overflowY: "auto",
        boxSizing: "border-box",
        padding: "12px",
        color: "#d8ffe2",
        background: "rgba(5, 12, 9, .97)",
        border: "2px solid #84e6a6",
        borderRadius: "6px",
        font: "13px/1.3 monospace",
      });

      const title = document.createElement("div");
      title.textContent = "DEBUG · C + D + '-' — скрыть";
      title.style.fontWeight = "bold";
      panel.appendChild(title);

      function addButton(label, action) {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = label;
        Object.assign(button.style, {
          padding: "6px 8px",
          color: "#e6f2e6",
          background: "#273a32",
          border: "1px solid #82988a",
          borderRadius: "3px",
          cursor: "pointer",
          font: "inherit",
          textAlign: "left",
        });
        button.addEventListener("click", action);
        panel.appendChild(button);
        return button;
      }

      addButton("Вся информация о текущем собеседнике", () => {
        debugInfo.textContent = JSON.stringify({
          callNumber,
          radioPhase,
          decisionPending,
          isEcho: currentPerson?.isEcho === true,
          speaker: currentSpeaker,
          person: currentPerson,
        }, null, 2);
        debugInfo.style.display = "block";
      });

      const energyRow = document.createElement("div");
      Object.assign(energyRow.style, { display: "flex", gap: "6px" });
      const energyInput = document.createElement("input");
      energyInput.type = "number";
      energyInput.min = "0";
      energyInput.max = String(MAX_ENERGY);
      energyInput.step = "1";
      energyInput.value = String(varManager.instVars.Energy);
      Object.assign(energyInput.style, { width: "70px", font: "inherit" });
      const energyApply = document.createElement("button");
      energyApply.type = "button";
      energyApply.textContent = "Установить энергию";
      energyApply.addEventListener("click", () => {
        const value = Number(energyInput.value);
        if (!Number.isFinite(value)) return;
        varManager.instVars.Energy = Math.max(0, Math.min(MAX_ENERGY, value));
        isGameOver = false;
        debugRefreshUI();
      });
      energyRow.append(energyInput, energyApply);
      panel.appendChild(energyRow);

      addButton("Выдать кофе", () => {
        coffeeInStock = true;
        debugRefreshUI();
      });
      addButton("+1 консервы", () => {
        cansInStock += 1;
        debugRefreshUI();
      });
      addButton("+1 свеча", () => {
        candlesInStock += 1;
        debugRefreshUI();
      });
      addButton("+1 кошачий корм", () => {
        varManager.instVars.CatFood += 1;
        debugRefreshUI();
      });
      addButton("+1 модуль анализатора (+2 использования)", () => {
        modulesBought += 1;
        noiseRemaining += 2;
        debugRefreshUI();
      });
      addButton("Выдать монету смерти", () => {
        coinOwned = true;
        coinPurchased = true;
        debugRefreshUI();
      });
      addButton("Следующий звонок (без настройки частоты)", debugSkipCall);
      addButton("Кат-сцена: итоги смены", () => debugPlayEnding("results"));
      addButton("Кат-сцена: смерть", () => debugPlayEnding("death"));
      addButton("Кат-сцена: секретная концовка", () => debugPlayEnding("secret"));
      addButton("Скрыть информацию / очистить панель", () => {
        debugInfo.textContent = "";
        debugInfo.style.display = "none";
      });

      debugInfo = document.createElement("pre");
      Object.assign(debugInfo.style, {
        display: "none",
        margin: "4px 0 0",
        padding: "8px",
        maxHeight: "45vh",
        overflow: "auto",
        whiteSpace: "pre-wrap",
        overflowWrap: "anywhere",
        color: "#b9c9bb",
        background: "#101719",
      });
      panel.appendChild(debugInfo);

      document.body.appendChild(panel);
      debugPanel = panel;
    }

    function onDebugKeyDown(event) {
      const code = event.key === "-" ? "Minus" : event.code;
      debugPressedKeys.add(code);
      const comboPressed = debugPressedKeys.has("KeyC") &&
        debugPressedKeys.has("KeyD") &&
        (debugPressedKeys.has("Minus") || debugPressedKeys.has("NumpadSubtract"));
      if (comboPressed && !event.repeat) {
        event.preventDefault();
        toggleDebugPanel();
      }
    }

    function onDebugKeyUp(event) {
      debugPressedKeys.delete(event.key === "-" ? "Minus" : event.code);
    }

    function resetDebugKeys() {
      debugPressedKeys.clear();
    }

    if (typeof document !== "undefined" && !runtime.isInWorker) {
      mountDebugPanel();
      document.addEventListener("keydown", onDebugKeyDown);
      document.addEventListener("keyup", onDebugKeyUp);
      window.addEventListener("blur", resetDebugKeys);
    }

    // ------------------------------------------------------------------------
    // Внешний API для событий Construct 3 и освобождение ресурсов layout'а
    // ------------------------------------------------------------------------
    globalThis.sideEcho = {
      config: config,
      addCredits: (amt) => {
        varManager.instVars.Credits += amt;
        updateCreditsUI();
      },
      spendCredits: (amt) => {
        varManager.instVars.Credits -= amt;
        updateCreditsUI();
      },
      openShop,
      closeShop,
      openHint,
      closeHint,
      openEndScreen,
      addStat: (name, amt = 1) => {
        if (name in varManager.instVars) varManager.instVars[name] += amt;
      },
      onNewCall: startNextCall,
      getCallNumber: () => callNumber,
      questions: {
        list: questions,
        asked: questionsAsked,
        reset: resetQuestions,
      },
      onQuestionAsked: null,
      onDecision: null,
    };

    // Удаляем DOM и отписываемся от событий, чтобы не оставлять следов при смене layout'а.
    cleanup = () => {
      radioHold = null;
      if (typeof window !== "undefined") {
        window.removeEventListener("pointerup", stopRadioHold, true);
        window.removeEventListener("pointercancel", stopRadioHold, true);
        window.removeEventListener("blur", stopRadioHold);
        window.removeEventListener("pointermove", radioHoldMove, true);
        document.removeEventListener("visibilitychange", radioHoldVisibility);
      }
      mapModal?.remove(); mapButton?.remove(); coinButton?.remove();
      if (typeof document !== "undefined") document.removeEventListener("keydown",mapEscape);
      unmountHintScroller();
      unmountMailScroller();
      unmountShopList();
      debugPanel?.remove();
      debugPanel = null;
      debugInfo = null;
      if (typeof document !== "undefined") {
        document.removeEventListener("keydown", onDebugKeyDown);
        document.removeEventListener("keyup", onDebugKeyUp);
        window.removeEventListener("blur", resetDebugKeys);
      }
      for (const [name, cb] of runtimeListeners)
        runtime.removeEventListener(name, cb);
      clearTimeout(creditsFlashTimer);
      clearTimeout(messageTimer);
      clearTimeout(nextCallTimer);
      clearTimeout(handshakeTimer);
      if (globalThis.sideEcho?.onNewCall) delete globalThis.sideEcho;
    };
  });
});