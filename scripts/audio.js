// ============================================================================
// SIDE ECHO — аудиосистема
// Менеджер создаётся один раз для текущего runtime.
// ============================================================================

import { randomInt, rnd } from "./utils.js";

export function createAudioManager(runtime) {
  // --------------------------------------------------------------------------
  // Аудиосистема: кэширование, одноразовые звуки и фоновое сопровождение
  // --------------------------------------------------------------------------
  // Аудио: общий AudioContext Construct, кэш декодированных дорожек.
  const soundNames = ["menu_theme", "main_ambient1", "writeList1", "writeList2", "writeList3", "fax", "fax2", "fax3", "openList", "closeList", "device", "cantBuy", "itemBuy", "cordsSent", "newCall", "cordsNotSent", "energyReFill", "button4", "button1", "button2", "button3", "turn", "catAngry1", "catAngry2", "catHappy"];
  const audioBuffers = new Map();
  let audioScene = 0;
  let ambientSource = null;
  let ambientGain = null;
  let ambientWanted = false;
  let ambientPending = false;
  // В Map хранятся Promise'ы загрузки: одновременные вызовы используют одну задачу.
  function getSound(name) {
    if (!audioBuffers.has(name)) {
      const task = Promise.resolve().then(async () => {
        const audio = runtime.objects.Audio;
        const url = runtime.assets.getMediaFileUrl(name + ".webm");
        const bytes = await runtime.assets.fetchArrayBuffer(url);
        return audio.audioContext.decodeAudioData(bytes);
      }).catch(e => { audioBuffers.delete(name); throw e; });
      audioBuffers.set(name, task);
    }
    return audioBuffers.get(name);
  }
  // audioScene отсекает устаревшие async-колбэки после смены layout'а.
  function playSound(name, volume = 0.8, onEnd = null) {
    const scene = audioScene;
    void getSound(name).then(buffer => {
      if (scene !== audioScene && !name.startsWith("button")) return;
      const audio = runtime.objects.Audio;
      if (audio.isSilent) { onEnd?.(); return; }
      const ctx = audio.audioContext;
      const source = ctx.createBufferSource();
      const gain = ctx.createGain();
      source.buffer = buffer; gain.gain.value = volume;
      source.connect(gain); gain.connect(audio.destinationNode);
      source.onended = () => { source.disconnect(); gain.disconnect(); if (scene === audioScene) onEnd?.(); };
      source.start();
    }).catch(e => { console.warn("SIDE ECHO: звук " + name, e); if (scene === audioScene) onEnd?.(); });
  }
  const playClick = () => playSound("button" + (1 + randomInt(4)), 0.65);
  const playWriteList = () => playSound("writeList" + (1 + randomInt(3)));
  const playFax = () => playSound(rnd(["fax", "fax2", "fax3"]));
  // Фон запускается в одном экземпляре; pending блокирует повтор во время загрузки.
  function startAmbient(track = "main_ambient1") {
    ambientWanted = true;
    if (ambientSource || ambientPending) return;
    ambientPending = true;
    const scene = audioScene;
    void getSound(track).then(buffer => {
      if (!ambientWanted || scene !== audioScene) return;
      const audio = runtime.objects.Audio;
      const ctx = audio.audioContext;
      const source = ctx.createBufferSource();
      const gain = ctx.createGain();
      source.buffer = buffer; source.loop = true; gain.gain.value = 0.32;
      source.connect(gain); gain.connect(audio.destinationNode);
      source.start(); ambientSource = source; ambientGain = gain;
    }).catch(e => console.warn("SIDE ECHO: ambient", e)).finally(() => {
      if (scene === audioScene) ambientPending = false;
    });
  }
  function stopAmbient() {
    ambientWanted = false; ambientPending = false; audioScene++;
    if (ambientSource) { try { ambientSource.stop(); } catch (_) {} ambientSource.disconnect(); }
    ambientGain?.disconnect(); ambientSource = null; ambientGain = null;
  }
  // Предзагрузка не блокирует старт игры; ошибки звука не ломают механику.
  function preloadSounds() {
    for (const name of soundNames) void getSound(name).catch(e => console.warn("SIDE ECHO: preload", name, e));
  }

  return {
    playSound,
    playClick,
    playWriteList,
    playFax,
    preloadSounds,
    startAmbient,
    stopAmbient,
  };
}