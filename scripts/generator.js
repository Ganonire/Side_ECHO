// ============================================================================
// SIDE ECHO — генератор персонажей и аномалий Эхо
// Порядок случайных вызовов сохранён без изменений.
// ============================================================================

import { randomInt, rnd } from "./utils.js";

const DEFAULT_MISTAKE_FIELDS = Object.freeze([
  "frequency",
  "cargo",
  "route",
  "weather",
  "biome",
  "wind",
  "code_phrase",
]);

// --------------------------------------------------------------------------
// Генератор персонажей и аномалий Эхо
// Случайные вызовы намеренно оставлены в исходном порядке: это сохраняет
// прежнее распределение и последовательность генерируемых значений.
// --------------------------------------------------------------------------

const GENDERS = Object.freeze(["masculine", "feminine"]);
const ROUTE_ENDPOINTS = Object.freeze(["start", "end"]);
const BOOLEAN_OPTIONS = Object.freeze([true, false]);
const ENGINE_SOUNDS = Object.freeze([
  "Ровный гул двигателя",
  "Стук и скрежет",
  "Тишина, двигатель заглушен",
]);
const OTHER_SOUNDS = Object.freeze([
  "Посторонних звуков нет",
  "Шорох листвы",
  "Радиопомехи",
  "Скрип металла",
]);

function sampleUnique(items, count) {
  const result = [];
  const used = new Set();

  // Не перемешиваем исходный массив: порядок материалов конфигурации важен.
  while (result.length < count && used.size < items.length) {
    const value = rnd(items);
    if (used.has(value)) continue;
    used.add(value);
    result.push(value);
  }
  return result;
}

const allLocations = (materials) => [
  ...(materials.locations?.sectors || []),
  ...(materials.locations?.zones || []),
  ...(materials.locations?.cities || []),
];

function codePhrase(materials) {
  if (!materials.code_phrase) return "Код не задан";
  const gender = materials.code_phrase[rnd(GENDERS)];
  return `${rnd(gender.adjectives)} ${rnd(gender.nouns)}`;
}

function realPerson(materials) {
  const num = String(randomInt(99) + 1).padStart(2, "0");
  const realWeather = rnd(materials.weather);
  const realWind = rnd(materials.wind_options || BOOLEAN_OPTIONS);

  return {
    name: `${rnd(materials.animals)}-${num}`,
    frequency: (randomInt(2000) + 1) / 10,
    cargo: rnd(materials.cargo),
    code_phrase: codePhrase(materials),
    route: (() => {
      const [start, end] = sampleUnique(allLocations(materials), 2);
      return { start: start || "Неизвестно", end: end || "Неизвестно" };
    })(),
    weather: realWeather,
    wind: realWind,
    biome: rnd(materials.biomes),
    analyzer: {
      precipitation: realWeather,
      wind: realWind ? "Сильный порывистый ветер" : "Штиль, ветра нет",
      engine: rnd(ENGINE_SOUNDS),
      other_sounds: rnd(OTHER_SOUNDS),
    },
  };
}

// Возвращает значение, отличающееся от реальных данных персонажа.
function makeDifferent(field, person, materials) {
  switch (field) {
    case "frequency": {
      const target = Math.round(person.frequency * 10);
      let value;
      do {
        value = randomInt(2000) + 1;
      } while (value === target);
      return value / 10;
    }
    case "cargo": {
      const options = materials.cargo.filter(
        (value) => value !== person.cargo,
      );
      return options.length > 0 ? rnd(options) : person.cargo + " (аномалия)";
    }
    case "code_phrase": {
      let phrase = codePhrase(materials);
      let attempts = 0;
      while (phrase === person.code_phrase && attempts < 20) {
        phrase = codePhrase(materials);
        attempts += 1;
      }
      return phrase === person.code_phrase
        ? person.code_phrase + " (искажение)"
        : phrase;
    }
    case "route": {
      const endpoint = rnd(ROUTE_ENDPOINTS);
      const other = endpoint === "start" ? "end" : "start";
      const options = allLocations(materials).filter(
        (value) =>
          value !== person.route[endpoint] && value !== person.route[other],
      );
      if (options.length === 0) {
        return { ...person.route, [endpoint]: "Неизвестная зона" };
      }
      return { ...person.route, [endpoint]: rnd(options) };
    }
    case "weather": {
      const options = materials.weather.filter(
        (value) => value !== person.weather,
      );
      return options.length > 0
        ? rnd(options)
        : person.weather + " (искажение)";
    }
    case "wind":
      return !person.wind;
    case "biome": {
      const options = materials.biomes.filter(
        (value) => value !== person.biome,
      );
      return options.length > 0
        ? rnd(options)
        : person.biome + " (искажение)";
    }
    default:
      return person[field];
  }
}

function generatePerson(materials, echoChance) {
  const person = realPerson(materials);
  const isEcho = Math.random() < echoChance;
  if (!isEcho) {
    return { ...person, isEcho: false, mistakes: [], echo_value: {} };
  }

  // Эхо говорит по искажённой копии данных, а приборы видят реальные данные.
  const echoValue = {
    name: person.name,
    frequency: person.frequency,
    cargo: person.cargo,
    code_phrase: person.code_phrase,
    route: { ...person.route },
    weather: person.weather,
    wind: person.wind,
    biome: person.biome,
    monotony: rnd(materials.echo?.monotony_options || BOOLEAN_OPTIONS),
    waiting_list: rnd(
      materials.echo?.waiting_list_options || BOOLEAN_OPTIONS,
    ),
  };
  const mistakeFields =
    materials.echo?.mistake_fields || DEFAULT_MISTAKE_FIELDS;
  const mistakes = sampleUnique(mistakeFields, 3);

  for (const field of mistakes) {
    echoValue[field] = makeDifferent(field, person, materials);
  }
  return { ...person, isEcho: true, mistakes, echo_value: echoValue };
}

export function generateShiftPersons(materials, count, echoChance) {
  const persons = Array.from({ length: count }, () =>
    generatePerson(materials, echoChance),
  );

  // Смена всегда содержит хотя бы одного Эхо, как и в исходной версии.
  if (!persons.some((person) => person.isEcho)) {
    persons[0] = generatePerson(materials, 1);
  }
  return persons;
}