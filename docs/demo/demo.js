"use strict";

const form = document.querySelector("#preferences");
const more = document.querySelector("#more");
const less = document.querySelector("#less");
const error = document.querySelector("#error");

function node(tag, className, value) {
  const result = document.createElement(tag);
  result.className = className;
  result.textContent = value;
  return result;
}

function describeMovement(previous, next) {
  if (next < 0) return ["Left top 3", "down"];
  if (previous < 0) return ["New to top 3", "new"];
  if (next < previous) return [`Up ${previous - next}`, "up"];
  if (next > previous) return [`Down ${next - previous}`, "down"];
  return null;
}

function renderList(selector, clips, movement) {
  const rows = clips.map((clip, index) => {
    const row = document.createElement("li");
    const details = document.createElement("div");
    details.append(
      node("span", "video-title", clip.title),
      node("span", "video-topic", clip.topic[0].toUpperCase() + clip.topic.slice(1)),
    );
    row.append(node("span", "position", String(index + 1).padStart(2, "0")), details);
    const change = movement(clip.id, index);
    if (change) {
      const badge = node("span", "movement", change[0]);
      badge.dataset.kind = change[1];
      row.append(badge);
    }
    return row;
  });
  document.querySelector(selector).replaceChildren(...rows);
}

function showRanking() {
  if (more.value === less.value) {
    error.hidden = false;
    less.setAttribute("aria-invalid", "true");
    less.focus();
    return;
  }
  error.hidden = true;
  less.removeAttribute("aria-invalid");
  const { before, after } = ranking.compare(more.value, less.value);
  const oldRank = new Map(before.map(({ id }, i) => [id, i]));
  const newRank = new Map(after.map(({ id }, i) => [id, i]));
  renderList("#before", before, (id) => newRank.has(id) ? null : describeMovement(oldRank.get(id), -1));
  renderList("#after", after, (id, i) => describeMovement(oldRank.get(id) ?? -1, i));
  const line = `More ${more.value}, less ${less.value}`;
  document.querySelector("#active-preference").textContent = line;
  const entered = after.filter(({ id }) => !oldRank.has(id)).length;
  const rankChanges = after.filter(({ id }, i) => oldRank.has(id) && oldRank.get(id) !== i).length;
  const label = (count, noun) => `${count} ${noun}${count === 1 ? "" : "s"}`;
  document.querySelector("#summary").textContent =
    `${line}: ${label(entered, "new clip")} in the top 3; ${label(rankChanges, "position change")} among retained clips.`;
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  showRanking();
});
form.addEventListener("reset", (event) => {
  event.preventDefault();
  more.value = "travel";
  less.value = "gaming";
  showRanking();
});

showRanking();
