export const DEFAULT_TIMER_SECONDS = 5 * 60;
export const MAX_TIMER_SECONDS = 24 * 60 * 60;
export function formatTimer(seconds) {
  const value = Math.max(0, Math.round(seconds));
  return `${String(Math.floor(value / 60)).padStart(2, "0")}:${String(value % 60).padStart(2, "0")}`;
}
export function parseTimerInput(value) {
  const text = String(value).trim();
  let seconds;
  if (/^\d{1,4}:[0-5]\d$/.test(text)) {
    const [m, s] = text.split(":").map(Number);
    seconds = m * 60 + s;
  } else if (/^\d+(?:[.,]\d+)?$/.test(text))
    seconds = Math.round(Number(text.replace(",", ".")) * 60);
  return Number.isFinite(seconds) &&
    seconds >= 1 &&
    seconds <= MAX_TIMER_SECONDS
    ? seconds
    : null;
}
function number(value) {
  const fractions = { "½": 0.5, "¼": 0.25, "¾": 0.75 };
  value = value.toLowerCase().replace(/\s+/g, " ");
  const words = {
    a: 1,
    an: 1,
    one: 1,
    two: 2,
    three: 3,
    four: 4,
    five: 5,
    half: 0.5,
    "half a": 0.5,
    "half an": 0.5,
  };
  if (value in words) return words[value];
  if (value in fractions) return fractions[value];
  if (value.includes("/")) {
    const [a, b] = value.split("/").map(Number);
    return b ? a / b : NaN;
  }
  return Number(value);
}
export function stepDurations(steps) {
  const result = [];
  const numeral =
    "(?:\\d+\\s*\\/\\s*\\d+|\\d+(?:\\.\\d+)?|[½¼¾]|\\b(?:half(?:\\s+(?:a|an))?|a|an|one|two|three|four|five)\\b)";
  const pattern = new RegExp(
    `(${numeral})(?:\\s*(?:[–—-]|to)\\s*(${numeral}))?\\s*-?\\s*(hours?|hrs?|h|minutes?|mins?|m|seconds?|secs?|s)\\b`,
    "gi",
  );
  steps.forEach((step, index) => {
    const text = String(step);
    let previous = null;
    for (const match of text.matchAll(pattern)) {
      const unit = match[3].toLowerCase(),
        factor = /^h/.test(unit) ? 3600 : /^m/.test(unit) ? 60 : 1;
      const seconds = Math.round(
        Math.max(number(match[1]), number(match[2] || match[1])) * factor,
      );
      if (
        !Number.isFinite(seconds) ||
        seconds < 1 ||
        seconds > MAX_TIMER_SECONDS
      )
        continue;
      const end = match.index + match[0].length,
        range = Boolean(match[2]);
      if (
        previous &&
        !range &&
        !previous.range &&
        previous.factor > factor &&
        /^\s*(?:and\s*)?$/.test(text.slice(previous.end, match.index))
      ) {
        previous.seconds += seconds;
        previous.label = text.slice(previous.start, end).replace(/\s+/g, " ");
        previous.end = end;
        previous.factor = factor;
      } else {
        previous = {
          step: index + 1,
          seconds,
          label: match[0].replace(/\s+/g, " "),
          range,
          start: match.index,
          end,
          factor,
        };
        result.push(previous);
      }
    }
  });
  return result
    .filter((choice) => choice.seconds <= MAX_TIMER_SECONDS)
    .map(({ step, seconds, label, range }) => ({
      step,
      seconds,
      label,
      range,
    }));
}
