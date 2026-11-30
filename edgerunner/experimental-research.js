import { novemberCharts, renderConceptFigures } from "./research-nov28.js";

const archive = document.querySelector(".experimental-research");
const process = document.querySelector("#process");
const concepts = document.querySelector("#concept-development");
const svgNamespace = "http://www.w3.org/2000/svg";

function html(tag, className = "", text = "") {
  const element = document.createElement(tag);
  if (className) element.className = className;
  element.textContent = text;
  return element;
}

function svg(tag, attributes = {}, text = "") {
  const element = document.createElementNS(svgNamespace, tag);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
  if (text) element.textContent = text;
  return element;
}

function scale([minimum, maximum], first, last) {
  return value => first + (Number(value) - minimum) * (last - first) / (maximum - minimum);
}

function samples(dataset) {
  return dataset.series.map((series, seriesIndex) =>
    series.rows.map((row, rowIndex) => ({
      row,
      series,
      seriesIndex,
      x: series.xValues?.[rowIndex] ?? ((dataset.xColumn === undefined ? rowIndex : Number(row[dataset.xColumn])) + (series.xOffset ?? 0)),
      y: Number(row[dataset.yColumn]),
    })),
  );
}

function drawAxes(chart, dataset, geometry, compact) {
  const { left, right, top, bottom, x, y } = geometry;
  for (const tick of dataset.yAxis.ticks) {
    const sy = y(tick);
    chart.append(
      svg("line", { class: "plot-grid", x1: left, y1: sy, x2: right, y2: sy }),
      svg("text", { x: left - 7, y: sy + 4, "text-anchor": "end" }, String(tick)),
    );
  }
  const ticks = compact && dataset.xAxis.compactTicks ? dataset.xAxis.compactTicks : dataset.xAxis.ticks;
  for (const [index, tick] of ticks.entries()) {
    const sx = x(tick);
    chart.append(
      svg("line", { class: "plot-axis", x1: sx, y1: bottom, x2: sx, y2: bottom + 4 }),
      svg("text", { x: sx, y: bottom + 18, "text-anchor": "middle" }, dataset.xAxis.tickLabels?.[index] ?? String(tick)),
    );
  }
  chart.append(
    svg("path", { class: "plot-axis", d: `M${left} ${top}V${bottom}H${right}` }),
    svg("text", { x: (left + right) / 2, y: bottom + 39, "text-anchor": "middle", class: "plot-axis-title" }, dataset.xAxis.label),
    svg("text", {
      transform: `translate(12 ${(top + bottom) / 2}) rotate(-90)`,
      "text-anchor": "middle",
      class: "plot-axis-title",
    }, dataset.yAxis.label),
  );
}

function drawReferences(chart, dataset, geometry) {
  const { left, right, top, bottom, x, y } = geometry;
  for (const reference of dataset.references ?? []) {
    const vertical = reference.axis === "x";
    const coordinate = vertical ? x(reference.value) : y(reference.value);
    const line = vertical
      ? { x1: coordinate, y1: top, x2: coordinate, y2: bottom }
      : { x1: left, y1: coordinate, x2: right, y2: coordinate };
    chart.append(svg("line", { ...line, class: "plot-reference" }));
    chart.append(svg("text", {
      x: vertical ? coordinate + 4 : right - 12,
      y: vertical ? top + 11 : coordinate - 5,
      "text-anchor": vertical ? "start" : "end",
      class: "plot-note",
    }, reference.label));
  }
}

function drawSeries(chart, dataset, grouped, geometry) {
  const { left, right, bottom, x, y } = geometry;
  const isBar = dataset.kind === "bar";
  const unit = (right - left) / (dataset.xAxis.range[1] - dataset.xAxis.range[0]);
  const barWidth = Math.min(38, unit * .28);

  for (const points of grouped) {
    const drawing = svg("g", { class: `plot-series plot-series--${points[0].series.tone}` });
    for (const point of points) {
      const barOffset = isBar ? (point.seriesIndex - (grouped.length - 1) / 2) * (barWidth + 3) : 0;
      point.sx = x(point.x) + barOffset;
      point.sy = y(point.y);
    }
    if (isBar) {
      for (const point of points) {
        drawing.append(svg("rect", {
          "data-point": point.index, x: point.sx - barWidth / 2, y: point.sy, width: barWidth, height: bottom - point.sy,
        }));
      }
    } else {
      drawing.append(svg("polyline", { points: points.map(point => `${point.sx},${point.sy}`).join(" ") }));
      for (const point of points) {
        drawing.append(svg("circle", { "data-point": point.index, cx: point.sx, cy: point.sy, r: points.length > 20 ? 1.8 : 3 }));
      }
    }
    chart.append(drawing);
  }
}

function drawAnnotations(chart, dataset, geometry) {
  for (const annotation of dataset.annotations ?? []) {
    const x = geometry.x(annotation.x);
    const y = geometry.y(annotation.y);
    chart.append(
      svg("circle", { cx: x, cy: y, r: 4, class: "plot-annotation" }),
      svg("text", { x: x + 5, y: y + annotation.dy, class: "plot-note" }, annotation.label),
    );
  }
}

function researchTable(columns, rows, caption) {
  const table = html("table", "research-table");
  table.createCaption().textContent = caption;
  const header = table.createTHead().insertRow();
  for (const column of columns) {
    const cell = html("th", "", column);
    cell.scope = "col";
    header.append(cell);
  }
  const body = table.createTBody();
  for (const row of rows) {
    const record = body.insertRow();
    for (const value of row) record.insertCell().textContent = value;
  }
  return table;
}

function dataTables(dataset) {
  const details = html("details", "research-data");
  details.append(html("summary", "", "View measured values"));
  for (const { name, rows } of dataset.tables ?? dataset.series) {
    details.append(researchTable(dataset.columns, rows, name));
  }
  return details;
}

function chartLegend(dataset) {
  const legend = html("ul", "research-legend");
  for (const series of dataset.series) {
    const item = html("li");
    const swatch = html("span", `plot-swatch plot-swatch--${series.tone}`);
    swatch.setAttribute("aria-hidden", "true");
    item.append(swatch, document.createTextNode(series.name));
    legend.append(item);
  }
  return legend;
}

function createChart(figure, dataset) {
  const host = figure.querySelector("[data-plot]");
  const chart = svg("svg", { role: "img", "aria-label": figure.querySelector("figcaption").textContent.trim() });
  const frame = html("div", "plot-frame");
  frame.append(chart);
  const readout = html("p", "research-readout");
  readout.setAttribute("role", "status");
  const previous = html("button", "", "Previous");
  const next = html("button", "", "Next");
  previous.type = next.type = "button";
  previous.setAttribute("aria-label", "Previous measurement");
  next.setAttribute("aria-label", "Next measurement");
  const controls = html("div", "research-chart-controls");
  const buttons = html("div", "research-step-buttons");
  buttons.append(previous, next);
  controls.append(html("p", "", "Select a point or step through the measurements."), buttons);
  const grouped = samples(dataset);
  const points = grouped.flat();
  points.forEach((point, index) => { point.index = index; });
  let current = dataset.initialSelection ?? 0;
  let width = 0;
  let height = 0;
  let marker;

  function select(index) {
    current = index;
    const point = points[current];
    const label = point.row.map((value, column) => `${dataset.columns[column]}: ${value}`);
    if (grouped.length > 1) label.unshift(point.series.name);
    readout.textContent = label.join(" · ");
    previous.disabled = current === 0;
    next.disabled = current === points.length - 1;
    if (marker) {
      marker.setAttribute("cx", point.sx);
      marker.setAttribute("cy", point.sy);
    }
  }

  function draw(size) {
    if (!size || size === width) return;
    width = size;
    height = width < 450 ? 260 : 302;
    chart.setAttribute("viewBox", `0 0 ${width} ${height}`);
    chart.replaceChildren();
    const left = 49;
    const right = width - 18;
    const top = 19;
    const bottom = height - 53;
    const geometry = {
      left, right, top, bottom, x: scale(dataset.xAxis.range, left, right), y: scale(dataset.yAxis.range, bottom, top),
    };
    drawAxes(chart, dataset, geometry, width < 425);
    drawReferences(chart, dataset, geometry);
    drawSeries(chart, dataset, grouped, geometry);
    drawAnnotations(chart, dataset, geometry);
    marker = svg("circle", { r: 5, class: "plot-selection", "pointer-events": "none" });
    chart.append(marker);
    select(current);
  }

  previous.addEventListener("click", () => select(current - 1));
  next.addEventListener("click", () => select(current + 1));
  chart.addEventListener("click", event => {
    if (!width) return;
    const hit = event.target.getAttribute("data-point");
    if (hit !== null) {
      select(Number(hit));
      return;
    }
    const box = chart.getBoundingClientRect();
    const clickX = (event.clientX - box.left) * width / box.width;
    const clickY = (event.clientY - box.top) * height / box.height;
    let nearest = 0;
    let distance = Infinity;
    for (const [index, point] of points.entries()) {
      const candidate = Math.hypot(point.sx - clickX, (point.sy - clickY) * .6);
      if (candidate < distance) {
        distance = candidate;
        nearest = index;
      }
    }
    select(nearest);
  });

  host.append(frame);
  if (grouped.length > 1) host.append(chartLegend(dataset));
  host.append(controls, readout, dataTables(dataset));
  select(current);
  new ResizeObserver(([entry]) => draw(Math.floor(entry.contentRect.width))).observe(frame);
}

let datasetRequest;

function experimentData() {
  datasetRequest ??= fetch(new URL("./assets/data/experimental-research.json", import.meta.url)).then(response => {
    if (!response.ok) throw new Error("Experimental data unavailable.");
    return response.json();
  });
  return datasetRequest;
}

async function loadArchive() {
  const figures = [...archive.querySelectorAll("[data-experiment-chart]")];
  const tables = [...archive.querySelectorAll("[data-experiment-table]")];
  const logs = [...archive.querySelectorAll("[data-serial-excerpt]")];
  try {
    const data = await experimentData();
    const plots = { ...data, ...novemberCharts(data) };
    for (const figure of figures) createChart(figure, plots[figure.dataset.experimentChart]);
    for (const host of tables) {
      const record = data[host.dataset.experimentTable];
      host.classList.add("experiment-table");
      host.append(researchTable(record.columns, record.rows, host.dataset.caption));
    }
    for (const figure of logs) {
      figure.querySelector("pre").textContent = data[figure.dataset.serialExcerpt].serialExcerpt.join("\n");
    }
  } catch {
    const unfilled = [
      ...figures.map(figure => figure.querySelector("[data-plot]")),
      ...tables,
      ...logs.map(figure => figure.querySelector("pre")),
    ];
    for (const host of unfilled) {
      if (host.hasChildNodes()) continue;
      host.append(html("span", "research-caption", "This record is available in the experimental data download."));
    }
  }
}

async function loadConcepts() {
  try {
    const data = await experimentData();
    await renderConceptFigures(concepts, data.finalManual, html, svg);
  } catch {
    for (const host of concepts.querySelectorAll("[data-asymmetry-values], [data-material-stages]")) {
      if (host.hasChildNodes()) continue;
      host.append(html("p", "research-caption", "The figure is unavailable. See the linked experiment below."));
    }
  }
}

function revealNote(hash) {
  const target = document.getElementById(hash.slice(1));
  if (!target?.closest(".accordion")) return;
  for (let detail = target.closest("details"); detail; detail = detail.parentElement.closest("details")) {
    detail.open = true;
  }
  const summary = target.matches("details") ? target.querySelector(":scope > summary") : target;
  if (!summary.matches("summary")) summary.tabIndex = -1;
  requestAnimationFrame(() => {
    summary.focus({ preventScroll: true });
    target.scrollIntoView();
  });
}

function whenOpened(details, callback) {
  if (!details) return;
  function load() {
    if (!details.open) return;
    details.removeEventListener("toggle", load);
    callback();
  }
  details.addEventListener("toggle", load);
  load();
}

window.addEventListener("hashchange", () => revealNote(location.hash));
document.addEventListener("click", event => {
  const link = event.target.closest('a[href^="#"]');
  if (link && link.hash === location.hash) revealNote(link.hash);
});
revealNote(location.hash);
if (archive) whenOpened(process, loadArchive);
whenOpened(concepts, loadConcepts);
