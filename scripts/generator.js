// ============================================================================
// SIDE ECHO — генерация смены из JSON в корне Project files
// Факты, заявления абонента и показания приборов создаются один раз за смену.
// ============================================================================

import { randomInt, rnd } from "./utils.js";

const DATA_PATHS = Object.freeze({
  generation: "generation.json",
  echoSettings: "echo_settings.json",
  dialogueSettings: "dialogue_settings.json",
  names: "names.json",
  cargo: "cargo.json",
  locations: "locations.json",
  weather: "weather_conditions.json",
  soundEvents: "sound_events.json",
  locationProfiles: "location_profiles.json",
  routeProfiles: "route_profiles.json",
  weatherSoundProfiles: "weather_sound_profiles.json",
  greetings: "greetings.json",
  cargoDialogues: "cargo_dialogues.json",
  weatherDialogues: "weather_dialogues.json",
  routeDialogues: "route_dialogues.json",
  soundDialogues: "sound_dialogues.json",
  echoDialogues: "echo_dialogues.json",
  reactions: "reactions.json",
  voiceAnalysis: "voice_analysis.json",
});

let generatorDataPromise = null;

async function readProjectJson(runtime, path) {
  let url;
  try {
    url = await runtime.assets.getProjectFileUrl(path);
    const response = await fetch(url);
    if (response.ok === false) {
      throw new Error(`HTTP ${response.status}`);
    }
    return await response.json();
  } catch (error) {
    throw new Error(`SIDE ECHO: не удалось загрузить ${path}: ${error?.message || error}`);
  }
}

function requireArray(value, label) {
  if (!Array.isArray(value) || value.length === 0) {
    throw new Error(`SIDE ECHO: ${label} должен быть непустым массивом`);
  }
  return value;
}

function indexById(items, label) {
  const result = new Map();
  for (const item of requireArray(items, label)) {
    if (!item?.id || result.has(item.id)) {
      throw new Error(`SIDE ECHO: пустой или повторяющийся ID в ${label}: ${item?.id}`);
    }
    result.set(item.id, item);
  }
  return result;
}

function prepareData(files) {
  const names = requireArray(files.names.callsigns, "names.callsigns");
  const cargo = requireArray(files.cargo.cargo, "cargo.cargo");
  const locations = requireArray(files.locations.locations, "locations.locations");
  const weather = requireArray(files.weather.weather_conditions, "weather.weather_conditions");
  const sounds = requireArray(files.soundEvents.sound_events, "soundEvents.sound_events");
  const routes = requireArray(files.routeProfiles.routes, "routeProfiles.routes");
  const locationProfiles = requireArray(files.locationProfiles.profiles, "locationProfiles.profiles");

  const index = {
    names: indexById(names, "names.callsigns"),
    cargo: indexById(cargo, "cargo.cargo"),
    locations: indexById(locations, "locations.locations"),
    weather: indexById(weather, "weather.weather_conditions"),
    sounds: indexById(sounds, "soundEvents.sound_events"),
    locationProfiles: new Map(locationProfiles.map((profile) => [profile.location_id, profile])),
  };

  for (const route of routes) {
    if (!index.locations.has(route.start) || !index.locations.has(route.end)) {
      throw new Error(`SIDE ECHO: маршрут ${route.id} ссылается на неизвестную локацию`);
    }
  }
  for (const profile of locationProfiles) {
    if (!index.locations.has(profile.location_id)) {
      throw new Error(`SIDE ECHO: профиль ссылается на неизвестную локацию ${profile.location_id}`);
    }
    for (const role of ["main_sounds", "ambient_sounds", "rare_sounds", "forbidden_sounds"]) {
      for (const id of profile[role] || []) {
        if (!index.sounds.has(id)) {
          throw new Error(`SIDE ECHO: профиль ${profile.location_id} ссылается на неизвестный звук ${id}`);
        }
      }
    }
  }

  return { ...files, index };
}

export function loadGeneratorData(runtime) {
  if (!generatorDataPromise) {
    generatorDataPromise = Promise.all(
      Object.entries(DATA_PATHS).map(async ([key, path]) => [key, await readProjectJson(runtime, path)]),
    ).then((entries) => prepareData(Object.fromEntries(entries)));
  }
  return generatorDataPromise;
}

function randomRange(minimum, maximum) {
  return minimum + randomInt(maximum - minimum + 1);
}

function sampleUnique(items, count) {
  const pool = items.slice();
  const result = [];
  while (result.length < count && pool.length > 0) {
    result.push(pool.splice(randomInt(pool.length), 1)[0]);
  }
  return result;
}

function weightedSampleUnique(items, count, getWeight) {
  const pool = items.slice();
  const result = [];
  while (result.length < count && pool.length > 0) {
    const weights = pool.map((item) => Math.max(0, getWeight(item)));
    const total = weights.reduce((sum, weight) => sum + weight, 0);
    let index;
    if (total <= 0) {
      index = randomInt(pool.length);
    } else {
      let roll = Math.random() * total;
      index = pool.length - 1;
      for (let i = 0; i < pool.length; i++) {
        roll -= weights[i];
        if (roll < 0) {
          index = i;
          break;
        }
      }
    }
    result.push(pool.splice(index, 1)[0]);
  }
  return result;
}

function fromId(map, id, label) {
  const value = map.get(id);
  if (!value) throw new Error(`SIDE ECHO: неизвестный ${label}: ${id}`);
  return value;
}

function soundCandidates(locationId, data) {
  const profile = fromId(data.index.locationProfiles, locationId, "профиль локации");
  const forbidden = new Set(profile.forbidden_sounds || []);
  const candidates = new Map();
  for (const role of ["main_sounds", "ambient_sounds", "rare_sounds"]) {
    for (const id of profile[role] || []) {
      if (forbidden.has(id) || candidates.has(id)) continue;
      candidates.set(id, {
        sound: fromId(data.index.sounds, id, "звук"),
        role,
      });
    }
  }
  return [...candidates.values()];
}

function weatherCategoryModifier(sound, weather) {
  let key = null;
  if (sound.category === "wind" || sound.analyzer_group === "wind") key = "wind";
  else if (sound.category === "weather" || sound.analyzer_group === "precipitation") key = "rain";
  else if (sound.analyzer_group === "background") key = "ambient";
  return key ? weather.sound_modifiers?.[key] ?? 1 : 1;
}

function generateSoundSet(locationId, weatherId, minimum, maximum, data) {
  const weather = fromId(data.index.weather, weatherId, "погода");
  const selection = data.weatherSoundProfiles.selection || {};
  const roleWeights = selection.role_weights || {
    main_sounds: 1,
    ambient_sounds: 0.65,
    rare_sounds: 0.2,
  };
  const candidates = soundCandidates(locationId, data);
  const count = Math.min(randomRange(minimum, maximum), candidates.length);
  return weightedSampleUnique(candidates, count, ({ sound, role }) => {
    const roleWeight = roleWeights[role] ?? 1;
    const audibility = sound.audibility ?? 1;
    const weatherEffect = data.weatherSoundProfiles.weather_effects?.[weatherId]?.[sound.id] ?? 1;
    return roleWeight * audibility * weatherEffect * weatherCategoryModifier(sound, weather);
  }).map(({ sound }) => sound.id);
}

function pickTemplate(templates, previousIds, key) {
  requireArray(templates, `шаблоны ${key}`);
  const previous = previousIds.get(key);
  const pool = templates.length > 1 ? templates.filter((template) => template.id !== previous) : templates;
  const selected = rnd(pool);
  previousIds.set(key, selected.id);
  return selected;
}

function renderTemplate(template, values) {
  return template.text.replace(/\{([a-z_]+)\}/g, (_, key) => values[key] ?? `{${key}}`);
}

function soundNames(ids, data) {
  return ids.map((id) => fromId(data.index.sounds, id, "звук").name);
}

function makeBaseRecord(callsign, frequencyMhz, data) {
  const cargo = rnd(data.cargo.cargo);
  const route = rnd(data.routeProfiles.routes);
  const routePoints = {};

  for (const role of ["start", "end"]) {
    const locationId = route[role];
    const weatherId = rnd(data.weather.weather_conditions).id;
    routePoints[role] = {
      locationId,
      weatherId,
      expectedSoundIds: generateSoundSet(
        locationId,
        weatherId,
        data.weatherSoundProfiles.selection.minimum_expected_sounds_per_point,
        data.weatherSoundProfiles.selection.maximum_expected_sounds_per_point,
        data,
      ),
    };
  }

  const startLocation = fromId(data.index.locations, route.start, "локация");
  const endLocation = fromId(data.index.locations, route.end, "локация");
  const arrivalWeather = fromId(data.index.weather, routePoints.end.weatherId, "погода");
  const facts = {
    callsignId: callsign.id,
    callsign: callsign.text,
    frequencyMhz,
    cargoId: cargo.id,
    routeId: route.id,
    startLocationId: route.start,
    endLocationId: route.end,
    routePoints,
  };

  return {
    facts,
    fax: {
      callsign: callsign.text,
      frequencyMhz,
      cargo: cargo.forms.nominative,
      route: { start: startLocation.name, end: endLocation.name },
      arrivalWeather: arrivalWeather.name,
      expectedSounds: soundNames(routePoints.end.expectedSoundIds, data),
    },
  };
}

function applyEchoError(field, claims, data) {
  const before = JSON.stringify(claims);
  if (field === "frequency_mhz") {
    const range = data.generation.radio.frequency_range_mhz;
    const minimum = Math.round(range.minimum * 10);
    const maximum = Math.round(range.maximum * 10);
    const current = Math.round(claims.frequencyMhz * 10);
    let value = current;
    while (value === current) value = randomRange(minimum, maximum);
    claims.frequencyMhz = value / 10;
  } else if (field === "cargo_id") {
    claims.cargoId = rnd(data.cargo.cargo.filter((item) => item.id !== claims.cargoId)).id;
  } else if (field === "start_location_id" || field === "end_location_id") {
    const key = field === "start_location_id" ? "startLocationId" : "endLocationId";
    claims[key] = rnd(data.locations.locations.filter((item) => item.id !== claims[key])).id;
  } else if (field === "arrival_weather_claim_id") {
    claims.arrivalWeatherId = rnd(
      data.weather.weather_conditions.filter((item) => item.id !== claims.arrivalWeatherId),
    ).id;
  } else if (field === "sound_claims") {
    const ids = data.soundEvents.sound_events.map((sound) => sound.id);
    claims.soundIds = sampleUnique(ids, Math.min(Math.max(2, claims.soundIds.length), ids.length));
  }
  return JSON.stringify(claims) !== before;
}

function buildDialogue(person, data, previousIds) {
  const { facts, claims } = person;
  const cargo = fromId(data.index.cargo, claims.cargoId, "груз");
  const start = fromId(data.index.locations, claims.startLocationId, "локация");
  const end = fromId(data.index.locations, claims.endLocationId, "локация");
  const weather = fromId(data.index.weather, claims.arrivalWeatherId, "погода");
  const values = {
    callsign: facts.callsign,
    cargo_nominative: cargo.forms.nominative,
    cargo_accusative: cargo.forms.accusative,
    arrival_weather: weather.name,
    start_location: start.name,
    end_location: end.name,
    start_location_genitive: start.forms.genitive,
    end_location_dative: end.forms.dative,
    sound_list: soundNames(claims.soundIds, data).join(", "),
  };

  return {
    greetings: renderTemplate(pickTemplate(data.greetings.templates, previousIds, "greetings"), values),
    cargo: renderTemplate(pickTemplate(data.cargoDialogues.templates, previousIds, "cargo"), values),
    weather: renderTemplate(pickTemplate(data.weatherDialogues.templates, previousIds, "weather"), values),
    route: renderTemplate(pickTemplate(data.routeDialogues.templates, previousIds, "route"), values),
    sound: renderTemplate(pickTemplate(data.soundDialogues.templates, previousIds, "sound"), values),
  };
}

function buildReactions(isEcho, data, previousIds) {
  if (isEcho) {
    return {
      transfer: pickTemplate(data.echoDialogues.templates, previousIds, "echoTransfer").text,
      decline: pickTemplate(data.echoDialogues.templates, previousIds, "echoDecline").text,
      end: pickTemplate(data.echoDialogues.templates, previousIds, "echoEnd").text,
    };
  }

  function reaction(trigger) {
    const group = data.reactions.reactions.find((item) => item.trigger === trigger);
    if (!group) throw new Error(`SIDE ECHO: не найдена реакция ${trigger}`);
    return rnd(group.templates);
  }
  return {
    transfer: reaction("player_gives_coordinates"),
    decline: reaction("player_refuses_coordinates"),
    end: reaction("player_ends_call"),
  };
}

function finalizePerson(base, isEcho, data, previousIds) {
  const { facts, fax } = base;
  const claims = {
    frequencyMhz: facts.frequencyMhz,
    cargoId: facts.cargoId,
    startLocationId: facts.startLocationId,
    endLocationId: facts.endLocationId,
    arrivalWeatherId: facts.routePoints.end.weatherId,
    soundIds: facts.routePoints.end.expectedSoundIds.slice(),
  };
  const person = { facts, fax, claims, isEcho, mistakes: [], generationVersion: 4 };

  if (isEcho) {
    const rules = data.echoSettings;
    const fields = rules.checkable_parameters;
    const minimum = rules.error_rules.minimum_incorrect_parameters_per_echo_call;
    const target = Math.min(fields.length, minimum + randomInt(2));
    for (const field of sampleUnique(fields, fields.length)) {
      if (person.mistakes.length >= target) break;
      if (applyEchoError(field, claims, data)) person.mistakes.push(field);
    }
    if (person.mistakes.length < minimum) {
      throw new Error("SIDE ECHO: не удалось применить минимальное количество ошибок Эхо");
    }
  }

  person.dialogue = buildDialogue(person, data, previousIds);
  person.reactions = buildReactions(isEcho, data, previousIds);
  person.voiceAnalysis = pickTemplate(data.voiceAnalysis.templates, previousIds, "voiceAnalysis").text;

  const analyzerPoint = data.generation.sound_analyzer.route_point || "end";
  const point = facts.routePoints[analyzerPoint];
  person.analyzerSoundIds = generateSoundSet(
    point.locationId,
    point.weatherId,
    data.generation.sound_analyzer.minimum_total_sounds,
    data.generation.sound_analyzer.maximum_total_sounds,
    data,
  );
  person.analyzerResult = {
    precipitation: [], wind: [], engine: [], background: [],
  };
  for (const id of person.analyzerSoundIds) {
    const sound = fromId(data.index.sounds, id, "звук");
    person.analyzerResult[sound.analyzer_group]?.push(sound.name);
  }

  const cargo = fromId(data.index.cargo, facts.cargoId, "груз");
  const start = fromId(data.index.locations, facts.startLocationId, "локация");
  const end = fromId(data.index.locations, facts.endLocationId, "локация");
  const weather = fromId(data.index.weather, facts.routePoints.end.weatherId, "погода");
  const claimCargo = fromId(data.index.cargo, claims.cargoId, "груз");
  const claimStart = fromId(data.index.locations, claims.startLocationId, "локация");
  const claimEnd = fromId(data.index.locations, claims.endLocationId, "локация");
  const claimWeather = fromId(data.index.weather, claims.arrivalWeatherId, "погода");

  // Compatibility fields for the current radio and old saves.
  person.name = facts.callsign;
  person.frequency = facts.frequencyMhz;
  person.cargo = cargo.forms.nominative;
  person.route = { start: start.name, end: end.name };
  person.weather = weather.name;
  person.wind = ["windy", "storm"].includes(weather.id);
  person.biome = end.terrain.join(", ");
  person.analyzer = {
    precipitation: person.analyzerResult.precipitation.join(", ") || "Не обнаружено",
    wind: person.analyzerResult.wind.join(", ") || "Не обнаружено",
    engine: person.analyzerResult.engine.join(", ") || "Не обнаружено",
    other_sounds: person.analyzerResult.background.join(", ") || "Не обнаружено",
  };
  person.echo_value = isEcho ? {
    name: facts.callsign,
    frequency: claims.frequencyMhz,
    cargo: claimCargo.forms.nominative,
    route: { start: claimStart.name, end: claimEnd.name },
    weather: claimWeather.name,
    wind: ["windy", "storm"].includes(claimWeather.id),
    biome: claimEnd.terrain.join(", "),
  } : {};

  return person;
}

export function generateShiftPersons(data) {
  const count = data.generation.shift.signals_per_shift;
  const frequencyRange = data.generation.radio.frequency_range_mhz;
  const frequencyUnits = [];
  for (
    let value = Math.round(frequencyRange.minimum * 10);
    value <= Math.round(frequencyRange.maximum * 10);
    value++
  ) frequencyUnits.push(value);

  const callsigns = sampleUnique(data.names.callsigns, count);
  const frequencies = sampleUnique(frequencyUnits, count);
  if (callsigns.length < count || frequencies.length < count) {
    throw new Error("SIDE ECHO: недостаточно уникальных позывных или частот для смены");
  }

  const records = Array.from({ length: count }, (_, index) =>
    makeBaseRecord(callsigns[index], frequencies[index] / 10, data),
  );

  const echoRules = data.echoSettings.calls_per_shift;
  const echoCount = randomRange(echoRules.minimum, echoRules.maximum);
  const echoPositions = new Set(sampleUnique(Array.from({ length: count }, (_, i) => i), echoCount));
  const previousIds = new Map();

  return records.map((record, index) =>
    finalizePerson(record, echoPositions.has(index), data, previousIds),
  );
}