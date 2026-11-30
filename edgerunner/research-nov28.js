function numericAxis(label, range, ticks) {
  return { label, range, ticks };
}

function recordTable(name, record) {
  return [{ name, rows: record.rows }];
}

function lastEnhancementIndex(rows) {
  return rows.findIndex(row => Number(row[2]) > 0) - 1;
}

export function novemberCharts(data) {
  const { finalManual, motorB, dualMotorInitial, autonomousTransition } = data;
  const changeover = lastEnhancementIndex(finalManual.rows);
  const a = finalManual.rows.slice(0, changeover + 1);
  const b = finalManual.rows.slice(changeover);
  const doseAxis = numericAxis("Cumulative injected volume (mL)", [0, 45], [0, 5, 10, 15, 20, 25, 30, 35, 40, 45]);
  doseAxis.compactTicks = [0, 10, 20, 30, 40, 45];

  function fluidSeries(name, tone, rows) {
    return { name, tone, rows, xValues: rows.map(row => Number(row[1]) + Number(row[2])) };
  }

  const raw = "RAW (ADC units)";
  const motorA = data.mechanical.verification.massG;
  return {
    finalManual: {
      kind: "line",
      xAxis: doseAxis,
      yAxis: numericAxis(raw, [60, 160], [60, 80, 100, 120, 140, 160]),
      columns: finalManual.columns,
      yColumn: 4,
      series: [fluidSeries("Manual Enhancement A", "enhancement", a), fluidSeries("Manual Neuro-blocker B", "neuro", b)],
      references: [{ axis: "x", value: Number(a.at(-1)[1]), label: "Switch to B" }],
      tables: recordTable("Final chamber manual doses", finalManual),
    },
    motorB: {
      kind: "bar",
      xAxis: { ...numericAxis("Independent water trial", [-.5, 2.5], [0, 1, 2]), tickLabels: ["01", "02", "03"] },
      yAxis: numericAxis("Measured water mass (g)", [0, 6], [0, 1, 2, 3, 4, 5, 6]),
      columns: motorB.columns,
      yColumn: 1,
      series: [{ name: "Motor B trials", tone: "ink", rows: motorB.rows.slice(0, -1) }],
      references: [{ axis: "y", value: Number(motorA), label: `Motor A reference ${motorA} g` }],
      tables: recordTable("Motor B measurements and mean", motorB),
    },
    dualMotorInitial: {
      kind: "line",
      xAxis: { ...numericAxis("Reading order after baseline", [0, 4], [0, 1, 2, 3, 4]), tickLabels: ["Initial", "1", "2", "3", "4"] },
      yAxis: numericAxis(raw, [60, 160], [60, 80, 100, 120, 140, 160]),
      columns: ["Stage", raw],
      yColumn: 1,
      series: [
        { name: "H · Manual, 5 mL per step", tone: "enhancement", rows: a.map(row => [row[0], row[4]]) },
        { name: "J · Motor-commanded, volume uncertain", tone: "commanded", rows: dualMotorInitial.rows },
      ],
      references: [{ axis: "y", value: dualMotorInitial.config.upperRaw, label: "Upper 120" }],
      tables: recordTable("J · Recorded stable readings", dualMotorInitial),
    },
    autonomousTransition: {
      kind: "line",
      xAxis: { ...numericAxis("Stable-reading stage", [0, 6], [0, 1, 2, 3, 4, 5, 6]), tickLabels: ["Initial", "A01", "A02", "A03", "B01", "B02", "B03"] },
      yAxis: numericAxis(raw, [95, 135], [95, 105, 115, 125, 135]),
      columns: autonomousTransition.columns,
      yColumn: 1,
      initialSelection: 3,
      series: [
        { name: "Enhancement A", tone: "enhancement", rows: autonomousTransition.rows.slice(0, 4) },
        { name: "Neuro-blocker B", tone: "neuro", xOffset: 3, rows: autonomousTransition.rows.slice(3) },
      ],
      references: [{ axis: "y", value: autonomousTransition.upperRaw, label: "Upper 120" }, { axis: "y", value: autonomousTransition.lowerRaw, label: "Lower 105" }],
      tables: recordTable("K · Recorded stable readings", autonomousTransition),
    },
  };
}

function drawComparison(concepts, finalManual, html) {
  const host = concepts.querySelector("[data-asymmetry-values]");
  const baseline = finalManual.rows[0];
  const lastA = finalManual.rows[lastEnhancementIndex(finalManual.rows)];
  const lastB = finalManual.rows.at(-1);
  const aRise = Number(lastA[4]) - Number(baseline[4]);
  const bFall = Number(lastA[4]) - Number(lastB[4]);
  const fluids = [
    { name: "Enhancement", volume: Number(lastA[1]), change: aRise, sign: "+", tone: "enhancement" },
    { name: "Neuro-blocker", volume: Number(lastB[2]), change: bFall, sign: "−", tone: "neuro" },
  ];
  const grid = html("div", "concept-comparison");
  for (const { name, volume, change, sign, tone } of fluids) {
    const card = html("div", `concept-comparison-card concept-comparison-card--${tone}`);
    const values = [
      ["Liquid added", `${volume} mL`, volume / Math.max(...fluids.map(fluid => fluid.volume))],
      ["Effect on reading", `${sign}${change.toFixed(2)} RAW`, change / Math.max(...fluids.map(fluid => fluid.change))],
    ];
    card.append(html("h5", "", name));
    for (const [label, value, fraction] of values) {
      const row = html("div", "concept-measure");
      const bar = html("span", "concept-bar");
      bar.style.setProperty("--fill", `${fraction * 100}%`);
      bar.setAttribute("aria-hidden", "true");
      row.append(html("span", "", label), html("strong", "", value), bar);
      card.append(row);
    }
    grid.append(card);
  }
  host.append(grid, html("p", "comparison-result", `Neuro-blocker reversed ${(bFall / aRise * 100).toFixed(2)}% of the preceding RAW increase.`));
}

function chamber(volume, initial, extra, maxVolume, svg) {
  const outline = svg("svg", { viewBox: "0 0 112 128", "aria-hidden": "true", class: "material-chamber" });
  const fill = 89 * volume / maxVolume;
  const surface = 112 - fill;
  outline.append(
    svg("rect", { x: 16, y: surface, width: 80, height: fill, class: "material-liquid" }),
    svg("path", { d: "M16 18v94h80V18M12 18h12m64 0h12", class: "material-outline" }),
    svg("path", { d: `M16 ${surface}h80`, class: "material-outline" }),
  );
  const columns = 7;
  const rows = Math.ceil((initial + extra) / columns);
  for (let i = 0; i < initial + extra; i += 1) {
    const x = 24 + i % columns * 10.6;
    const y = 112 - (Math.floor(i / columns) + 1) * fill / (rows + 1);
    const baseline = i < initial;
    outline.append(baseline
      ? svg("circle", { cx: x, cy: y, r: 1.9, class: "material-initial", "data-particle": "baseline" })
      : svg("path", { d: `M${x} ${y - 2.4}l2.4 2.4 -2.4 2.4 -2.4 -2.4Z`, class: "material-added", "data-particle": "enhancement" }));
  }
  return outline;
}

function drawMaterialHistory(concepts, model, html, svg) {
  const baseline = model.baseline;
  const enhancement = model.enhancement;
  const startVolume = baseline.liquidMl + enhancement.liquidMl;
  const initialMass = Number(baseline.addedSaltG);
  const totalMass = initialMass + Number(enhancement.addedSaltG);
  const maxVolume = startVolume + model.simulatorMaxBlockerMl;
  const history = concepts.querySelector("[data-material-stages]");
  const asConcentration = (mass, volume) => (1000 * mass / volume).toFixed(3);
  const stages = [
    ["Baseline", baseline.liquidMl, 0, initialMass, 0],
    ["Enhanced", startVolume, Number(enhancement.addedSaltG), totalMass, enhancement.symbols],
    ["Diluted", startVolume + model.recordedDilutionVolumeMl, Number(enhancement.addedSaltG), totalMass, enhancement.symbols],
  ];
  for (const [label, volume, addedMass, mass, symbols] of stages) {
    const stage = html("div", "material-stage");
    const values = html("dl", "material-values");
    for (const [term, value] of [
      ["Liquid", `${volume} mL`], ["Initial salt", `${initialMass.toFixed(2)} g`],
      ["Extra salt", `${addedMass.toFixed(2)} g`], ["Total salt", `${mass.toFixed(2)} g`],
      ["Concentration", `${asConcentration(mass, volume)} g/L`],
    ]) {
      values.append(html("dt", "", term), html("dd", "", value));
    }
    stage.append(html("h5", "", label), chamber(volume, baseline.symbols, symbols, maxVolume, svg), values);
    history.append(stage);
  }
  const key = html("p", "material-legend", "● Initial salt · ◆ Salt added by Enhancement");
  history.after(key);

  const simulator = concepts.querySelector("[data-dilution-model]");
  const input = simulator.querySelector("input");
  const visual = simulator.querySelector("[data-dilution-chamber]");
  const output = simulator.querySelector("[data-dilution-output]");
  input.max = String(model.simulatorMaxBlockerMl);
  function update() {
    const added = Number(input.value);
    const volume = startVolume + added;
    visual.replaceChildren(chamber(volume, baseline.symbols, enhancement.symbols, maxVolume, svg));
    output.textContent = `Added ${added} mL · Chamber ${volume} mL · Total salt ${totalMass.toFixed(2)} g · Theoretical concentration ${asConcentration(totalMass, volume)} g/L`;
  }
  input.addEventListener("input", update);
  update();
  simulator.hidden = false;
}

export async function renderConceptFigures(concepts, finalManual, html, svg) {
  drawComparison(concepts, finalManual, html);
  const response = await fetch(new URL("./assets/data/material-balance.json", import.meta.url));
  if (!response.ok) throw new Error("Material balance model unavailable.");
  drawMaterialHistory(concepts, await response.json(), html, svg);
}
