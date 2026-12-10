"use strict";

const form = document.querySelector("#preferences");
const scenario = document.querySelector("#scenario");
const more = document.querySelector("#more");
const less = document.querySelector("#less");
const merge = document.querySelector("#merge");
const error = document.querySelector("#error");
const comparison = document.querySelector("#comparison");
const summary = document.querySelector("#summary");

function el(tag, className, value) {
  const element = document.createElement(tag);
  element.className = className;
  if (value !== undefined) element.textContent = value;
  return element;
}

function panel(title, subtitle, result, added = []) {
  const section = el("section", "lab-panel");
  section.append(el("h3", "policy-name", title), el("p", "qualifier", subtitle));
  const metrics = el("dl", "metrics");
  for (const [label, value] of [
    ["Wanted in pool", `${result.available}/${result.pool.length}`],
    ["Wanted in feed", `${result.preferred}/${result.feed.length}`],
    ["‘Show less’ in feed", `${result.muted}/${result.feed.length}`],
    ["Past-interest fit", result.averageHistory.toFixed(2)],
  ]) {
    const metric = el("div", "metric");
    metric.append(el("dt", "metric-label", label), el("dd", "metric-value", value));
    metrics.append(metric);
  }
  section.append(metrics);
  const list = el("ol", "rank-list lab-list");
  result.feed.forEach((clip, i) => {
    const row = el("li", "clip");
    row.dataset.match = clip.topic === more.value ? "wanted" : clip.topic === less.value ? "less" : "neutral";
    const details = el("div", "clip-details");
    details.append(el("span", "video-title", clip.title), el("span", "video-topic", clip.topic));
    if (added.includes(clip.id)) details.append(el("span", "candidate-badge", "New candidate"));
    row.append(el("span", "position", String(i + 1).padStart(2, "0")), details);
    list.append(row);
  });
  section.append(list);
  return section;
}

function diagnose(result) {
  if (result.catalogueMatches < feedStrategy.reserved) {
    return ["Limited by supply", `Only ${result.catalogueMatches} ${more.value} clip is available. It reaches the expanded shortlist, but ${result.retrieve.preferred ? "only one reaches the feed" : "it does not score high enough to reach the feed"}.`];
  }
  if (!result.history.available && result.retrieve.preferred > result.rerank.preferred) {
    return ["The shortlist missed the request", `${result.catalogueMatches} ${more.value} clips exist, but none reached the history-based pool. The second candidate source puts ${result.retrieve.preferred} in this feed.`];
  }
  if (result.rerank.preferred > result.history.preferred && result.retrieve.preferred === result.rerank.preferred) {
    return ["Reranking is enough here", `The history-based pool already contains ${more.value}. Moving those clips up gives the same wanted-topic count as the second candidate source.`];
  }
  return ["Compare the trade-off", `The catalogue has ${result.catalogueMatches} ${more.value} clips out of ${result.catalogSize}. Compare how many reach the feed, how many unwanted clips remain and what changes in past-interest fit.`];
}

function render() {
  if (more.value === less.value) {
    error.hidden = false;
    less.setAttribute("aria-invalid", "true");
    less.focus();
    return;
  }
  error.hidden = true;
  less.removeAttribute("aria-invalid");
  const result = feedStrategy.simulate(scenario.value, more.value, less.value, merge.value);
  const [title, body] = diagnose(result);
  summary.replaceChildren(el("strong", "diagnosis-title", title), el("span", "diagnosis-detail", body));
  comparison.replaceChildren(
    panel("History only", "Past behaviour chooses and orders clips.", result.history),
    panel("Rerank only", "The request can reorder the same shortlist.", result.rerank),
    panel("Retrieve + rerank", merge.value === "rrf" ? "The two candidate lists are merged by rank." : "The request can also bring in new candidates.", result.retrieve, result.added),
  );
}

function loadPreset() {
  const preset = feedStrategy.scenarios[scenario.value];
  document.querySelector("#scenario-detail").textContent = preset.detail;
  more.value = preset.more;
  less.value = preset.less;
  render();
}

scenario.addEventListener("change", loadPreset);
merge.addEventListener("change", render);
form.addEventListener("submit", (event) => { event.preventDefault(); render(); });
form.addEventListener("reset", (event) => { event.preventDefault(); merge.value = "reserved"; loadPreset(); });
loadPreset();
