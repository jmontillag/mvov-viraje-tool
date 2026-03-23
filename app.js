const G = 9.81;

const presets = {
  transporte: {
    label: "Transporte comercial",
    weight: 6.6e5,
    surface: 122.6,
    rho: 1.225,
    cd0: 0.022,
    k: 0.045,
    clMax: 1.55,
    thrust: 1.8e5,
    nLim: 2.5,
    speed: 130,
    bank: 28
  },
  entrenador: {
    label: "Entrenador ligero",
    weight: 1.1e4,
    surface: 16.2,
    rho: 1.225,
    cd0: 0.03,
    k: 0.055,
    clMax: 1.7,
    thrust: 2.5e3,
    nLim: 3.8,
    speed: 55,
    bank: 35
  },
  caza: {
    label: "Caza ligero",
    weight: 9.0e4,
    surface: 27.9,
    rho: 1.225,
    cd0: 0.02,
    k: 0.08,
    clMax: 1.4,
    thrust: 1.2e5,
    nLim: 7.5,
    speed: 180,
    bank: 50
  }
};

const dom = {
  modeButtons: Array.from(document.querySelectorAll("[data-explorer-mode]")),
  presetSelect: document.getElementById("presetSelect"),
  presetSelectSticky: document.getElementById("presetSelectSticky"),
  speedSlider: document.getElementById("speedSlider"),
  speedSliderSticky: document.getElementById("speedSliderSticky"),
  bankSlider: document.getElementById("bankSlider"),
  bankSliderSticky: document.getElementById("bankSliderSticky"),
  zSlider: document.getElementById("zSlider"),
  zSliderSticky: document.getElementById("zSliderSticky"),
  speedValue: document.getElementById("speedValue"),
  speedValueSticky: document.getElementById("speedValueSticky"),
  bankValue: document.getElementById("bankValue"),
  bankValueSticky: document.getElementById("bankValueSticky"),
  zValue: document.getElementById("zValue"),
  zValueSticky: document.getElementById("zValueSticky"),
  weightInput: document.getElementById("weightInput"),
  surfaceInput: document.getElementById("surfaceInput"),
  rhoInput: document.getElementById("rhoInput"),
  cd0Input: document.getElementById("cd0Input"),
  kInput: document.getElementById("kInput"),
  clMaxInput: document.getElementById("clMaxInput"),
  thrustInput: document.getElementById("thrustInput"),
  nLimInput: document.getElementById("nLimInput"),
  statusBadge: document.getElementById("statusBadge"),
  statusText: document.getElementById("statusText"),
  limitText: document.getElementById("limitText"),
  dragMetricLabel: document.getElementById("dragMetricLabel"),
  dragMetricNote: document.getElementById("dragMetricNote"),
  marginMetricLabel: document.getElementById("marginMetricLabel"),
  marginMetricNote: document.getElementById("marginMetricNote"),
  nMetric: document.getElementById("nMetric"),
  rateMetric: document.getElementById("rateMetric"),
  radiusMetric: document.getElementById("radiusMetric"),
  clMetric: document.getElementById("clMetric"),
  dragMetric: document.getElementById("dragMetric"),
  marginMetric: document.getElementById("marginMetric"),
  dragFormula: document.getElementById("dragFormula"),
  dragFormulaDetail: document.getElementById("dragFormulaDetail"),
  envelopeExplanation: document.getElementById("envelopeExplanation"),
  chartModeHelp: document.getElementById("chartModeHelp"),
  chartButtons: Array.from(document.querySelectorAll("[data-chart-mode]")),
  surfaceScaleButtons: Array.from(document.querySelectorAll("[data-surface-z-scale]")),
  forcesCanvas: document.getElementById("forcesCanvas"),
  trajectoryCanvas: document.getElementById("trajectoryCanvas"),
  envelopeCanvas: document.getElementById("envelopeCanvas"),
  dragSurfaceCanvas: document.getElementById("dragSurfaceCanvas"),
  dragVsSpeedCanvas: document.getElementById("dragVsSpeedCanvas"),
  dragVsLoadCanvas: document.getElementById("dragVsLoadCanvas"),
  nVsSpeedCanvas: document.getElementById("nVsSpeedCanvas"),
  rateVsSpeedCanvas: document.getElementById("rateVsSpeedCanvas"),
  radiusVsSpeedCanvas: document.getElementById("radiusVsSpeedCanvas"),
  bankOnlyElements: Array.from(document.querySelectorAll(".mode-bank-only")),
  zConstOnlyElements: Array.from(document.querySelectorAll(".mode-zconst-only"))
};

let animationStart = performance.now();
let chartMode = "vn";
let explorerMode = "bank";
let surfaceZScaleMode = "speed";

function populatePresets() {
  Object.entries(presets).forEach(([key, preset]) => {
    const option = document.createElement("option");
    option.value = key;
    option.textContent = preset.label;
    dom.presetSelect.appendChild(option);
    dom.presetSelectSticky.appendChild(option.cloneNode(true));
  });
}

function applyPreset(key) {
  const preset = presets[key];
  dom.weightInput.value = preset.weight;
  dom.surfaceInput.value = preset.surface;
  dom.rhoInput.value = preset.rho;
  dom.cd0Input.value = preset.cd0;
  dom.kInput.value = preset.k;
  dom.clMaxInput.value = preset.clMax;
  dom.thrustInput.value = preset.thrust;
  dom.nLimInput.value = preset.nLim;
  dom.speedSlider.value = preset.speed;
  dom.speedSliderSticky.value = preset.speed;
  dom.bankSlider.value = preset.bank;
  dom.bankSliderSticky.value = preset.bank;
  dom.presetSelect.value = key;
  dom.presetSelectSticky.value = key;
  syncZControlsFromParams(getParams());
  render();
}

function syncQuickControlsFromMain() {
  dom.speedSliderSticky.value = dom.speedSlider.value;
  dom.bankSliderSticky.value = dom.bankSlider.value;
  dom.zSliderSticky.value = dom.zSlider.value;
  dom.presetSelectSticky.value = dom.presetSelect.value;
}

function syncMainControlsFromQuick() {
  dom.speedSlider.value = dom.speedSliderSticky.value;
  dom.bankSlider.value = dom.bankSliderSticky.value;
  dom.zSlider.value = dom.zSliderSticky.value;
  dom.presetSelect.value = dom.presetSelectSticky.value;
}

function getParams() {
  return {
    weight: Number(dom.weightInput.value),
    surface: Number(dom.surfaceInput.value),
    rho: Number(dom.rhoInput.value),
    cd0: Number(dom.cd0Input.value),
    k: Number(dom.kInput.value),
    clMax: Number(dom.clMaxInput.value),
    thrust: Number(dom.thrustInput.value),
    nLim: Number(dom.nLimInput.value)
  };
}

function getControls() {
  return {
    speed: Number(dom.speedSlider.value),
    bankDeg: Number(dom.bankSlider.value)
  };
}

function computeEmax(params) {
  return 1 / (2 * Math.sqrt(params.cd0 * params.k));
}

function computeReferenceSpeed(params) {
  return Math.sqrt((2 * params.weight) / (params.rho * params.surface)) * Math.pow(params.k / params.cd0, 0.25);
}

function computeZ(params) {
  return (params.thrust * computeEmax(params)) / params.weight;
}

function computeThrustFromZ(params, zValue) {
  return (zValue * params.weight) / computeEmax(params);
}

function syncZControlsFromParams(params) {
  const zValue = computeZ(params);
  dom.zSlider.value = zValue;
  dom.zSliderSticky.value = zValue;
}

function dragForSpeedAndLoad(params, speed, nValue) {
  const dragParasitic = 0.5 * params.rho * speed * speed * params.surface * params.cd0;
  const dragInduced = (2 * params.k * nValue * nValue * params.weight * params.weight) /
    (params.rho * speed * speed * params.surface);
  return {
    dragParasitic,
    dragInduced,
    drag: dragParasitic + dragInduced
  };
}

function computeState(params, controls) {
  const speed = Math.max(1e-6, controls.speed);
  const mu = controls.bankDeg * Math.PI / 180;
  const tanMu = Math.tan(mu);
  const cosMu = Math.cos(mu);
  const n = 1 / Math.max(cosMu, 1e-6);
  const chiDot = G * tanMu / speed;
  const radius = Math.abs(tanMu) < 1e-8 ? Infinity : speed * speed / (G * tanMu);
  const q = 0.5 * params.rho * speed * speed;
  const clRequired = (2 * n * params.weight) / (params.rho * speed * speed * params.surface);
  const dragParts = dragForSpeedAndLoad(params, speed, n);
  const dragParasitic = dragParts.dragParasitic;
  const dragInduced = dragParts.dragInduced;
  const drag = dragParts.drag;
  const thrustMargin = params.thrust - drag;
  const nClMax = (0.5 * params.rho * speed * speed * params.surface * params.clMax) / params.weight;
  const thrustTerm = params.thrust - dragParasitic;
  const nThrustMax = thrustTerm > 0
    ? Math.sqrt((thrustTerm * params.rho * speed * speed * params.surface) / (2 * params.k * params.weight * params.weight))
    : 0;
  const nEnvelope = Math.max(0, Math.min(params.nLim, nClMax, nThrustMax));
  const feasible = n <= nEnvelope && n >= 1;

  return {
    mode: "bank",
    speed,
    bankDeg: controls.bankDeg,
    mu,
    tanMu,
    n,
    chiDot,
    radius,
    q,
    clRequired,
    drag,
    dragParasitic,
    dragInduced,
    thrustMargin,
    nClMax,
    nThrustMax,
    nEnvelope,
    feasible
  };
}

function computeStateFixedThrust(params, controls) {
  const speed = Math.max(1e-6, controls.speed);
  const eMax = computeEmax(params);
  const referenceSpeed = computeReferenceSpeed(params);
  const z = computeZ(params);
  const v = speed / referenceSpeed;
  const thrustTerm = params.thrust - 0.5 * params.rho * speed * speed * params.surface * params.cd0;
  const nThrust = thrustTerm > 0
    ? Math.sqrt((thrustTerm * params.rho * speed * speed * params.surface) / (2 * params.k * params.weight * params.weight))
    : 0;
  const n = nThrust;
  const mu = n >= 1 ? Math.acos(Math.min(1, 1 / n)) : 0;
  const tanMu = n >= 1 ? Math.sqrt(Math.max(0, n * n - 1)) : 0;
  const chiDot = n >= 1 ? rateFromN(speed, n) : 0;
  const radius = chiDot > 1e-8 ? speed / chiDot : Infinity;
  const q = 0.5 * params.rho * speed * speed;
  const clRequired = n >= 1 ? (2 * n * params.weight) / (params.rho * speed * speed * params.surface) : 0;
  const dragParts = dragForSpeedAndLoad(params, speed, Math.max(n, 1));
  const dragParasitic = dragParts.dragParasitic;
  const dragInduced = n >= 1 ? dragParts.dragInduced : 0;
  const drag = n >= 1 ? dragParasitic + dragInduced : dragParasitic;
  const thrustMargin = params.thrust - drag;
  const nClMax = (0.5 * params.rho * speed * speed * params.surface * params.clMax) / params.weight;
  const nEnvelope = Math.max(0, Math.min(params.nLim, nClMax, nThrust));
  const feasible = n >= 1 && n <= Math.min(params.nLim, nClMax) + 1e-6;

  return {
    mode: "zconst",
    speed,
    bankDeg: mu * 180 / Math.PI,
    mu,
    tanMu,
    n,
    chiDot,
    radius,
    q,
    clRequired,
    drag,
    dragParasitic,
    dragInduced,
    thrustMargin,
    nClMax,
    nThrustMax: nThrust,
    nEnvelope,
    feasible,
    eMax,
    referenceSpeed,
    z,
    v
  };
}

function computeFixedThrustOptima(params, state) {
  if (explorerMode !== "zconst") {
    return [];
  }

  const vr = state.referenceSpeed;
  const z = state.z;
  if (!Number.isFinite(vr) || !Number.isFinite(z) || vr <= 0 || z <= 0) {
    return [];
  }

  const optima = [];

  const speedNMax = vr * Math.sqrt(z);
  if (Number.isFinite(speedNMax) && speedNMax > 0) {
    optima.push({
      key: "nmax",
      label: "n max",
      speed: speedNMax,
      n: z,
      rateDeg: z >= 1 ? rateFromN(speedNMax, z) * 180 / Math.PI : 0,
      radius: z >= 1 ? speedNMax / rateFromN(speedNMax, z) : Infinity
    });
  }

  if (z > 1) {
    const nRate = Math.sqrt(2 * z - 1);
    const rateMax = (G / vr) * Math.sqrt(2 * (z - 1));
    optima.push({
      key: "ratemax",
      label: "chi max",
      speed: vr,
      n: nRate,
      rateDeg: rateMax * 180 / Math.PI,
      radius: rateMax > 0 ? vr / rateMax : Infinity
    });

    const speedRMin = vr / Math.sqrt(z);
    const nRMin = Math.sqrt(2 - 1 / (z * z));
    const radiusMin = (vr * vr / G) / Math.sqrt(z * z - 1);
    optima.push({
      key: "rmin",
      label: "R min",
      speed: speedRMin,
      n: nRMin,
      rateDeg: radiusMin > 0 ? (speedRMin / radiusMin) * 180 / Math.PI : 0,
      radius: radiusMin
    });
  }

  return optima;
}

function activeLimit(params, state) {
  const limits = [
    { key: "estructura", value: params.nLim, label: "estructura (n_lim)" },
    { key: "aerodinamica", value: state.nClMax, label: "aerodinamica (C_L,max)" },
    { key: "empuje", value: state.nThrustMax, label: "empuje (T = D)" }
  ];
  limits.sort((a, b) => a.value - b.value);
  return limits[0];
}

function formatNumber(value, digits = 2) {
  if (!Number.isFinite(value)) {
    return "\u221e";
  }
  return value.toLocaleString("es-ES", {
    maximumFractionDigits: digits,
    minimumFractionDigits: digits
  });
}

function formatCompact(value, digits = 1) {
  return value.toLocaleString("es-ES", {
    maximumFractionDigits: digits,
    notation: "compact"
  });
}

function rateFromN(speed, nValue) {
  if (speed <= 0 || nValue < 1) {
    return 0;
  }
  return (G * Math.sqrt(Math.max(0, nValue * nValue - 1))) / speed;
}

function sampleEnvelope(params, speedMax, sampleCount = 220) {
  const samples = [];
  for (let i = 0; i <= sampleCount; i += 1) {
    const v = (speedMax * i) / sampleCount;
    const sample = computeState(params, { speed: Math.max(v, 0.1), bankDeg: 0 });
    samples.push({
      v,
      nThrust: sample.nThrustMax,
      nCl: sample.nClMax,
      nFeasible: sample.nEnvelope,
      rateThrustDeg: rateFromN(Math.max(v, 0.1), sample.nThrustMax) * 180 / Math.PI,
      rateClDeg: rateFromN(Math.max(v, 0.1), sample.nClMax) * 180 / Math.PI,
      rateFeasibleDeg: rateFromN(Math.max(v, 0.1), sample.nEnvelope) * 180 / Math.PI,
      rateStructDeg: rateFromN(Math.max(v, 0.1), params.nLim) * 180 / Math.PI
    });
  }
  return samples;
}

function sampleIsoThrustContour(params, speedMax, targetThrust, sampleCount = 220) {
  const samples = [];
  for (let i = 0; i <= sampleCount; i += 1) {
    const v = Math.max((speedMax * i) / sampleCount, 0.1);
    const dragParts = dragForSpeedAndLoad(params, v, 1);
    const thrustTerm = targetThrust - dragParts.dragParasitic;
    const nIso = thrustTerm > 0
      ? Math.sqrt((thrustTerm * params.rho * v * v * params.surface) / (2 * params.k * params.weight * params.weight))
      : NaN;
    const rateIsoDeg = Number.isFinite(nIso) && nIso >= 1
      ? rateFromN(v, nIso) * 180 / Math.PI
      : NaN;

    samples.push({
      v,
      nIsoCurrent: Number.isFinite(nIso) && nIso >= 1 ? nIso : NaN,
      rateIsoCurrentDeg: rateIsoDeg
    });
  }
  return samples;
}

function updateMetrics(params, state) {
  dom.speedValue.textContent = `${formatNumber(state.speed, 0)} m/s`;
  dom.speedValueSticky.textContent = `${formatNumber(state.speed, 0)} m/s`;
  dom.bankValue.textContent = `${formatNumber(state.bankDeg, 1)} deg`;
  dom.bankValueSticky.textContent = `${formatNumber(state.bankDeg, 1)} deg`;
  if (state.mode === "zconst") {
    dom.zValue.textContent = formatNumber(state.z, 2);
    dom.zValueSticky.textContent = formatNumber(state.z, 2);
  }

  dom.nMetric.textContent = formatNumber(state.n, 2);
  dom.rateMetric.textContent = `${formatNumber(state.chiDot * 180 / Math.PI, 2)} deg/s`;
  dom.radiusMetric.textContent = Number.isFinite(state.radius)
    ? `${formatCompact(state.radius, 1)} m`
    : "Recta";
  dom.clMetric.textContent = formatNumber(state.clRequired, 2);
  if (state.mode === "zconst") {
    dom.dragMetricLabel.textContent = "Empuje fijo";
    dom.dragMetricNote.textContent = "T = z W / E_max";
    dom.dragMetric.textContent = `${formatCompact(params.thrust, 2)} N`;
    dom.marginMetricLabel.textContent = "Parametro z";
    dom.marginMetricNote.textContent = "z = T E_max / W";
    dom.marginMetric.textContent = formatNumber(state.z, 2);
  } else {
    dom.dragMetricLabel.textContent = "Resistencia requerida";
    dom.dragMetricNote.textContent = "D(V,n) para viraje sostenido";
    dom.dragMetric.textContent = `${formatCompact(state.drag, 2)} N`;
    dom.marginMetricLabel.textContent = "Margen de empuje";
    dom.marginMetricNote.textContent = "T_disponible - D";
    dom.marginMetric.textContent = `${state.thrustMargin >= 0 ? "+" : ""}${formatCompact(state.thrustMargin, 2)} N`;
  }

  const currentLimit = activeLimit(params, state);
  if (state.mode === "zconst" && state.n < 1) {
    dom.statusBadge.className = "status-pill warn";
    dom.statusBadge.textContent = "No hay viraje sostenido";
    dom.statusText.textContent =
      "Con este empuje fijo y esta velocidad, el estado sostenido cae en n < 1. El avion no puede mantener un viraje horizontal uniforme real en ese punto.";
  } else if (state.feasible) {
    dom.statusBadge.className = "status-pill ok";
    dom.statusBadge.textContent = "Viraje sostenido posible";
    dom.statusText.textContent =
      state.mode === "zconst"
        ? "Con este valor de z, el punto actual pertenece a la familia de virajes sostenidos y respeta tambien los limites estructurales y aerodinamicos."
        : "Con estos valores el avion puede mantener simultaneamente el giro y la velocidad. El punto actual cae dentro de la region realizable.";
  } else if (state.n <= params.nLim && state.clRequired <= params.clMax) {
    dom.statusBadge.className = "status-pill warn";
    dom.statusBadge.textContent = "Viraje transitorio";
    dom.statusText.textContent =
      "La geometria del viraje existe, pero no puede sostenerse a velocidad constante porque el empuje requerido supera al disponible. Si se insiste en ese alabeo, V tendera a disminuir.";
  } else {
    const reasons = [];
    if (state.n > params.nLim) {
      reasons.push(`n = ${formatNumber(state.n, 2)} supera n_lim = ${formatNumber(params.nLim, 2)}`);
    }
    if (state.clRequired > params.clMax) {
      reasons.push(`C_L = ${formatNumber(state.clRequired, 2)} supera C_L,max = ${formatNumber(params.clMax, 2)}`);
    }
    if (state.drag > params.thrust) {
      reasons.push(`D = ${formatCompact(state.drag, 2)} es mayor que T = ${formatCompact(params.thrust, 2)}`);
    }

    dom.statusBadge.className = "status-pill bad";
    dom.statusBadge.textContent = "Punto no realizable";
    dom.statusText.textContent =
      `El estado seleccionado viola al menos un limite basico del avion: ${reasons.join("; ")}.`;
  }

  dom.limitText.textContent = state.mode === "zconst"
    ? `Con z = ${formatNumber(state.z, 2)}, el punto actual queda fijado por T = D. Si ademas se exige realizabilidad completa, el margen restante lo decide ${currentLimit.label}.`
    : `A esta velocidad, el techo de maniobra lo fija ${currentLimit.label}. El mayor n sostenible es ${formatNumber(state.nEnvelope, 2)}.`;
}

function updateDragModelPanel(params, state) {
  if (state.mode === "zconst") {
    dom.dragFormula.innerHTML =
      "z = 0,5 (v<sup>2</sup> + n<sup>2</sup> / v<sup>2</sup>)";

    dom.dragFormulaDetail.innerHTML =
      `Aqui se trabaja con <strong>v = V / V<sub>R</sub></strong> y <strong>z = T E<sub>max</sub> / W</strong>. ` +
      `Para el estado actual: V<sub>R</sub> = ${formatNumber(state.referenceSpeed, 1)} m/s, ` +
      `E<sub>max</sub> = ${formatNumber(state.eMax, 2)} y z = ${formatNumber(state.z, 2)}.`;
    return;
  }

  dom.dragFormula.innerHTML =
    "D(V,n) = 0,5 &rho; V<sup>2</sup> S C<sub>D0</sub> + " +
    "2 k n<sup>2</sup> W<sup>2</sup> / (&rho; V<sup>2</sup> S)";

  dom.dragFormulaDetail.innerHTML =
    `Con los valores actuales: D = ${formatCompact(state.dragParasitic, 2)} N ` +
    `(parasita) + ${formatCompact(state.dragInduced, 2)} N (inducida) = ` +
    `<strong>${formatCompact(state.drag, 2)} N</strong>. ` +
    "Asi se ve que subir V aumenta la parte parasita, mientras que subir n dispara la parte inducida como n<sup>2</sup>.";
}

function buildExplanation(params, state) {
  const currentLimit = activeLimit(params, state);
  const rateDeg = state.chiDot * 180 / Math.PI;
  const envelopeTone = state.feasible ? "callout" : (currentLimit.key === "empuje" ? "callout warning" : "callout danger");
  const radiusText = Number.isFinite(state.radius) ? `${formatNumber(state.radius, 0)} m` : "muy grande";

  if (state.mode === "zconst") {
    const optima = computeFixedThrustOptima(params, state);
    const optimumSummary = optima.length
      ? optima.map((optimum) => `${optimum.label}: V = ${formatNumber(optimum.speed, 0)} m/s`).join(" · ")
      : "No aparecen optimos de viraje sostenido porque z es demasiado bajo.";

    dom.envelopeExplanation.innerHTML = `
      <p>
        En este modo se fija el empuje mediante <strong>z = T E<sub>max</sub> / W</strong>, y la
        velocidad <strong>V</strong> pasa a ser la variable libre. El punto actual se desliza
        sobre la propia curva <strong>T = D</strong>.
      </p>
      <p>
        Las ecuaciones del tema quedan asi: <strong>n(v,z) = v sqrt(2z - v<sup>2</sup>)</strong>,
        <strong>(V<sub>R</sub>/g) &chi;&#775; = sqrt(2z - v<sup>2</sup> - 1/v<sup>2</sup>)</strong> y
        <strong>(g/V<sub>R</sub><sup>2</sup>) R = v / sqrt(2z - v<sup>2</sup> - 1/v<sup>2</sup>)</strong>.
      </p>
      <p>
        Con el avion actual: <strong>V<sub>R</sub> = ${formatNumber(state.referenceSpeed, 1)} m/s</strong>,
        <strong>E<sub>max</sub> = ${formatNumber(state.eMax, 2)}</strong>,
        <strong>z = ${formatNumber(state.z, 2)}</strong> y
        <strong>v = ${formatNumber(state.v, 2)}</strong>.
      </p>
      <p>
        Optimos teoricos para este z: <strong>${optimumSummary}</strong>
      </p>
      <div class="${envelopeTone}">
        <strong>Lectura fisica:</strong> ${state.n < 1
          ? "el empuje fijado solo permite estados con n < 1 en esta zona de velocidades, asi que no existe un viraje horizontal uniforme real."
          : state.feasible
            ? "al mover V ves como el punto recorre la familia T = D y alcanza los maximos o minimos teoricos que dan los apuntes."
            : `la familia T = D existe, pero el punto actual queda recortado por ${currentLimit.label}. Esto permite distinguir entre optimo matematico y optimo realizable.`}
      </div>
    `;
    return;
  }

  dom.envelopeExplanation.innerHTML = `
    <p>
      Para cada velocidad <strong>V</strong>, la curva azul <strong>T = D</strong> indica el
      mayor <strong>factor de carga n</strong> que puede sostenerse en un viraje uniforme
      sin que el avion acelere ni desacelere. Sale de imponer
      <strong>T disponible = D(V,n)</strong>.
    </p>
    <p>
      La curva azul oscura <strong>D = D actual</strong> mantiene fijo el empuje requerido
      del punto seleccionado. Al mover los sliders, esa curva cambia y permite ver
      que otros virajes pedirian exactamente la misma traccion que el estado actual.
    </p>
    <p>
      A velocidad fija, aumentar el alabeo implica aumentar <strong>n</strong>, luego subir
      la sustentacion requerida y, con ello, la resistencia inducida, que crece como
      <strong>n<sup>2</sup></strong>. Por eso la demanda de empuje sube tan deprisa.
    </p>
    <p>
      En el punto actual: <strong>V = ${formatNumber(state.speed, 0)} m/s</strong>,
      <strong>&mu; = ${formatNumber(state.bankDeg, 1)} deg</strong>,
      <strong>n = ${formatNumber(state.n, 2)}</strong>,
      <strong>&chi;&#775; = ${formatNumber(rateDeg, 2)} deg/s</strong> y
      <strong>R = ${radiusText}</strong>.
      El empuje requerido es <strong>${formatCompact(state.drag, 2)} N</strong> frente a un
      disponible de <strong>${formatCompact(params.thrust, 2)} N</strong>.
    </p>
    <div class="${envelopeTone}">
      <strong>Lectura fisica:</strong> ${state.feasible
        ? "el punto cae dentro de la envolvente, asi que el viraje puede mantenerse con V constante."
        : currentLimit.key === "empuje"
          ? "el punto queda por encima de la curva T = D. El avion aun puede estar instantaneamente en esa geometria, pero no puede sostenerla: terminara perdiendo velocidad hasta entrar en la region realizable o hasta acercarse a la perdida."
          : `el limite dominante no es el empuje, sino ${currentLimit.label}. Aunque hubiese mas empuje, seguiria faltando margen por ese motivo.`}
    </div>
  `;
}

function updateExplorerModeUi(params, state) {
  dom.modeButtons.forEach((button) => {
    button.classList.toggle("is-active", button.dataset.explorerMode === explorerMode);
  });

  dom.bankOnlyElements.forEach((element) => {
    element.classList.toggle("is-hidden", explorerMode !== "bank");
  });
  dom.zConstOnlyElements.forEach((element) => {
    element.classList.toggle("is-hidden", explorerMode !== "zconst");
  });

  if (explorerMode === "zconst") {
    syncZControlsFromParams(params);
    dom.bankValue.textContent = `${formatNumber(state.bankDeg, 1)} deg`;
    dom.bankValueSticky.textContent = `${formatNumber(state.bankDeg, 1)} deg`;
  }
}

function updateChartModeUi() {
  dom.chartButtons.forEach((button) => {
    button.classList.toggle("is-active", button.dataset.chartMode === chartMode);
  });

  if (explorerMode === "zconst") {
    dom.chartModeHelp.textContent = chartMode === "vn"
      ? "Con z fijo, la curva T = D es la propia familia de virajes sostenidos. El punto se desplaza sobre ella al variar V, y se marcan n max, chi max y R min."
      : "En el plano V-chi, el punto recorre la curva T = D al variar V. Asi se comprueba visualmente donde aparecen chi max y R min para el z actual.";
    return;
  }

  dom.chartModeHelp.textContent = chartMode === "vn"
    ? "En esta vista se ve directamente que, a cada velocidad, existe un n maximo sostenible. Ademas aparece una curva dinamica D = D actual, que reutiliza el empuje requerido del punto actual."
    : "En esta vista aparecen las familias n = cte y R = cte como en el tema, junto con la envolvente de virajes sostenidos y la curva dinamica D = D actual.";
}

function nFromRadius(speed, radius) {
  return Math.sqrt(1 + ((speed * speed) / (G * radius)) ** 2);
}

function nFromRate(speed, rateRad) {
  return Math.sqrt(1 + ((speed * rateRad) / G) ** 2);
}

function nFromCL(params, speed, clValue) {
  return (0.5 * params.rho * speed * speed * params.surface * clValue) / params.weight;
}

function niceNumber(value) {
  if (!Number.isFinite(value) || value <= 0) {
    return value;
  }
  const exponent = Math.floor(Math.log10(value));
  const fraction = value / (10 ** exponent);
  let niceFraction;
  if (fraction < 1.5) {
    niceFraction = 1;
  } else if (fraction < 3) {
    niceFraction = 2;
  } else if (fraction < 7) {
    niceFraction = 5;
  } else {
    niceFraction = 10;
  }
  return niceFraction * (10 ** exponent);
}

function resizeCanvasForHiDpi(canvas) {
  const ratio = window.devicePixelRatio || 1;
  const { width, height } = canvas.getBoundingClientRect();
  const displayWidth = Math.round(width * ratio);
  const displayHeight = Math.round(height * ratio);
  if (canvas.width !== displayWidth || canvas.height !== displayHeight) {
    canvas.width = displayWidth;
    canvas.height = displayHeight;
  }
  const ctx = canvas.getContext("2d");
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  return { ctx, width, height };
}

function drawArrow(ctx, x1, y1, x2, y2, color, label) {
  const angle = Math.atan2(y2 - y1, x2 - x1);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  const head = 12;
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - head * Math.cos(angle - Math.PI / 6), y2 - head * Math.sin(angle - Math.PI / 6));
  ctx.lineTo(x2 - head * Math.cos(angle + Math.PI / 6), y2 - head * Math.sin(angle + Math.PI / 6));
  ctx.closePath();
  ctx.fill();
  if (label) {
    ctx.font = "14px Segoe UI";
    ctx.fillText(label, (x1 + x2) / 2 + 8, (y1 + y2) / 2 - 8);
  }
}

function drawAircraftRearView(ctx, x, y, bankAngle) {
  const wingHalf = 62;
  const tailHalf = 28;
  const roll = -bankAngle;
  const wingUx = Math.cos(roll);
  const wingUy = Math.sin(roll);
  const bodyUx = -Math.sin(roll);
  const bodyUy = Math.cos(roll);
  const tailCx = x - bodyUx * 22;
  const tailCy = y - bodyUy * 22;

  const drawBar = (cx, cy, ux, uy, halfLength, thickness, color) => {
    const px = -uy * thickness / 2;
    const py = ux * thickness / 2;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(cx - ux * halfLength + px, cy - uy * halfLength + py);
    ctx.lineTo(cx + ux * halfLength + px, cy + uy * halfLength + py);
    ctx.lineTo(cx + ux * halfLength - px, cy + uy * halfLength - py);
    ctx.lineTo(cx - ux * halfLength - px, cy - uy * halfLength - py);
    ctx.closePath();
    ctx.fill();
  };

  drawBar(x, y, wingUx, wingUy, wingHalf, 12, "#25364f");
  drawBar(tailCx, tailCy, wingUx, wingUy, tailHalf, 7, "#5f7690");

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(roll);
  ctx.fillStyle = "#d9863f";
  ctx.beginPath();
  ctx.moveTo(-6, 18);
  ctx.lineTo(-6, -14);
  ctx.lineTo(6, -14);
  ctx.lineTo(6, 18);
  ctx.quadraticCurveTo(6, 26, 0, 26);
  ctx.quadraticCurveTo(-6, 26, -6, 18);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = "#c26b2f";
  ctx.beginPath();
  ctx.moveTo(x - bodyUx * 48, y - bodyUy * 48);
  ctx.lineTo(x - bodyUx * 18 + wingUx * 8, y - bodyUy * 18 + wingUy * 8);
  ctx.lineTo(x - bodyUx * 18 - wingUx * 8, y - bodyUy * 18 - wingUy * 8);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#1d2430";
  ctx.font = "13px Segoe UI";
  ctx.fillText("vista trasera", x - 42, y + 76);

  ctx.fillStyle = "#5e6672";
  ctx.font = "11px Segoe UI";
  ctx.fillText("alas", x + wingUx * 54 + bodyUx * 10, y + wingUy * 54 + bodyUy * 10);
  ctx.fillText("est. horiz.", tailCx + wingUx * 18 - bodyUx * 18, tailCy + wingUy * 18 - bodyUy * 18);
  ctx.fillText("deriva", x - bodyUx * 56 + wingUx * 8, y - bodyUy * 56 + wingUy * 8);
}

function drawAircraftTopView(ctx, x, y, heading) {
  const fx = Math.cos(heading);
  const fy = Math.sin(heading);
  const rx = -Math.sin(heading);
  const ry = Math.cos(heading);

  const drawRect = (cx, cy, ux, uy, halfLength, thickness, color) => {
    const px = -uy * thickness / 2;
    const py = ux * thickness / 2;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(cx - ux * halfLength + px, cy - uy * halfLength + py);
    ctx.lineTo(cx + ux * halfLength + px, cy + uy * halfLength + py);
    ctx.lineTo(cx + ux * halfLength - px, cy + uy * halfLength - py);
    ctx.lineTo(cx - ux * halfLength - px, cy - uy * halfLength - py);
    ctx.closePath();
    ctx.fill();
  };

  drawRect(x - fx * 6, y - fy * 6, fx, fy, 28, 12, "#d9863f");
  drawRect(x - fx * 2, y - fy * 2, rx, ry, 26, 10, "#25364f");
  drawRect(x - fx * 28, y - fy * 28, rx, ry, 15, 6, "#48617d");

  ctx.fillStyle = "#d9863f";
  ctx.beginPath();
  ctx.moveTo(x + fx * 36, y + fy * 36);
  ctx.lineTo(x + rx * 6 + fx * 20, y + ry * 6 + fy * 20);
  ctx.lineTo(x - rx * 6 + fx * 20, y - ry * 6 + fy * 20);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#25364f";
  ctx.beginPath();
  ctx.moveTo(x - fx * 28 + rx * 3, y - fy * 28 + ry * 3);
  ctx.lineTo(x - fx * 28 - rx * 3, y - fy * 28 - ry * 3);
  ctx.lineTo(x - fx * 40, y - fy * 40);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#1d2430";
  ctx.font = "13px Segoe UI";
  ctx.fillText("vista superior", x - 50, y + 86);
  ctx.fillStyle = "#5e6672";
  ctx.font = "11px Segoe UI";
  ctx.fillText("alas", x + 24, y - 26);
  ctx.fillText("est. horiz.", x - 58, y - 34);
  ctx.fillText("deriva", x - 54, y - 50);
}

function drawForces(params, state) {
  const { ctx, width, height } = resizeCanvasForHiDpi(dom.forcesCanvas);
  ctx.clearRect(0, 0, width, height);

  ctx.fillStyle = "#fffaf2";
  ctx.fillRect(0, 0, width, height);

  const cx = width * 0.36;
  const cy = height * 0.66;
  const cosMu = Math.max(Math.cos(state.mu), 1e-6);
  const tanMu = Math.tan(state.mu);
  const maxUp = cy - height * 0.18;
  const maxDown = height * 0.9 - cy;
  const maxRight = width * 0.54 - cx;
  const baseWeightLength = 120;
  const weightLength = Math.min(
    baseWeightLength,
    maxUp,
    maxDown,
    Math.abs(tanMu) > 1e-4 ? maxRight / Math.abs(tanMu) : baseWeightLength
  );
  const verticalLength = weightLength;
  const liftLength = verticalLength / cosMu;
  const horizontalLength = liftLength * Math.sin(state.mu);

  ctx.strokeStyle = "rgba(29, 36, 48, 0.12)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cx, height * 0.12);
  ctx.lineTo(cx, height * 0.88);
  ctx.moveTo(width * 0.1, cy);
  ctx.lineTo(width * 0.9, cy);
  ctx.stroke();

  ctx.fillStyle = "#1d2430";
  ctx.font = "13px Segoe UI";
  ctx.fillText("vertical", cx + 8, height * 0.14);
  ctx.fillText("hacia el centro del giro", width * 0.63, cy - 10);

  drawArrow(ctx, cx, cy, cx, cy + weightLength, "#bc3f3f", "W");
  drawArrow(ctx, cx, cy, cx + horizontalLength, cy - verticalLength, "#0a6c74", "L");
  drawArrow(ctx, cx, cy, cx, cy - verticalLength, "#2d7a50", "L cos mu");
  drawArrow(ctx, cx, cy, cx + horizontalLength, cy, "#c26b2f", "L sin mu");

  ctx.strokeStyle = "rgba(10, 108, 116, 0.4)";
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.moveTo(cx + horizontalLength, cy - verticalLength);
  ctx.lineTo(cx + horizontalLength, cy);
  ctx.lineTo(cx, cy - verticalLength);
  ctx.stroke();
  ctx.setLineDash([]);

  drawAircraftRearView(ctx, width * 0.78, height * 0.58, state.mu);

  ctx.fillStyle = "#1d2430";
  ctx.font = "15px Segoe UI";
  ctx.fillText(`mu = ${formatNumber(state.bankDeg, 1)} deg`, width * 0.64, height * 0.16);
  ctx.fillText(`n = ${formatNumber(state.n, 2)}`, width * 0.64, height * 0.21);

  ctx.fillStyle = "#5e6672";
  ctx.font = "14px Segoe UI";
  ctx.fillText(
    "En viraje horizontal uniforme, L cos mu debe equilibrar W y L sin mu curva la trayectoria.",
    width * 0.08,
    height * 0.93
  );
}

function drawTrajectory(state, now) {
  const { ctx, width, height } = resizeCanvasForHiDpi(dom.trajectoryCanvas);
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "#fffaf2";
  ctx.fillRect(0, 0, width, height);

  const cx = width * 0.5;
  const cy = height * 0.54;
  const usable = Math.min(width, height) * 0.27;
  const isTurning = Number.isFinite(state.radius);
  const displayRadius = isTurning ? usable : usable * 6;
  const theta = ((now - animationStart) * 0.001 * Math.max(0.05, Math.abs(state.chiDot))) % (2 * Math.PI);
  const straightProgress = ((now - animationStart) * 0.00012 * state.speed) % 1;
  const x = isTurning
    ? cx + displayRadius * Math.cos(theta)
    : 60 + straightProgress * (width - 120);
  const y = isTurning
    ? cy - displayRadius * Math.sin(theta)
    : cy;

  ctx.strokeStyle = "rgba(29, 36, 48, 0.12)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(32, cy);
  ctx.lineTo(width - 32, cy);
  ctx.moveTo(cx, 24);
  ctx.lineTo(cx, height - 24);
  ctx.stroke();

  ctx.fillStyle = "#5e6672";
  ctx.font = "13px Segoe UI";
  ctx.fillText("x", width - 26, cy - 8);
  ctx.fillText("y", cx + 10, 40);
  ctx.fillText("(0,0)", cx + 8, cy + 16);

  if (isTurning) {
    ctx.strokeStyle = "#d7e7e7";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, displayRadius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = "#0a6c74";
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i <= 120; i += 1) {
      const a = theta * i / 120;
      const px = cx + displayRadius * Math.cos(a);
      const py = cy - displayRadius * Math.sin(a);
      if (i === 0) {
        ctx.moveTo(px, py);
      } else {
        ctx.lineTo(px, py);
      }
    }
    ctx.stroke();

    ctx.strokeStyle = "#c26b2f";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(x, y);
    ctx.stroke();

    ctx.fillStyle = "#c26b2f";
    ctx.beginPath();
    ctx.arc(cx, cy, 5, 0, 2 * Math.PI);
    ctx.fill();
  } else {
    ctx.strokeStyle = "#0a6c74";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(60, cy);
    ctx.lineTo(width - 60, cy);
    ctx.stroke();
  }

  const heading = isTurning ? -(theta + Math.PI / 2) : 0;

  drawAircraftTopView(ctx, x, y, heading);

  const tangentLength = 64;
  drawArrow(
    ctx,
    x,
    y,
    x + tangentLength * Math.cos(heading),
    y + tangentLength * Math.sin(heading),
    "#0a6c74",
    "V"
  );

  if (isTurning) {
    drawArrow(ctx, cx, cy, x, y, "#c26b2f", "R");
  }

  ctx.fillStyle = "#1d2430";
  ctx.font = "14px Segoe UI";
  ctx.fillText(
    isTurning
      ? `R real = ${formatNumber(state.radius, 0)} m`
      : "Con mu = 0 deg la trayectoria es recta",
    24,
    28
  );
  ctx.fillText(`chi dot = ${formatNumber(state.chiDot * 180 / Math.PI, 2)} deg/s`, 24, 50);
}

function computePlotRangesVN(params, state) {
  const vStall = Math.sqrt((2 * params.weight) / (params.rho * params.surface * params.clMax));
  const vThrustHigh = Math.sqrt(Math.max(0, (2 * params.thrust) / (params.rho * params.surface * params.cd0)));
  const speedMax = Math.max(
    120,
    state.speed * 1.25,
    vStall * 2.6,
    vThrustHigh * 1.08
  );

  let envelopePeak = 1;
  for (let v = 20; v <= speedMax; v += speedMax / 160) {
    const sample = computeState(params, { speed: v, bankDeg: 0 });
    envelopePeak = Math.max(envelopePeak, sample.nEnvelope);
  }

  const isoSamples = sampleIsoThrustContour(params, speedMax, state.drag, 160);
  const isoPeak = isoSamples.reduce((peak, sample) => (
    Number.isFinite(sample.nIsoCurrent) ? Math.max(peak, sample.nIsoCurrent) : peak
  ), 1);

  const nMax = Math.max(params.nLim + 0.35, state.n + 0.4, envelopePeak + 0.35, isoPeak + 0.35, 2.2);
  return { speedMax, nMax };
}

function computePlotRangesRate(params, state) {
  const { speedMax } = computePlotRangesVN(params, state);
  const samples = sampleEnvelope(params, speedMax);
  const rateEnvelopePeak = samples.reduce((peak, sample) => Math.max(peak, sample.rateFeasibleDeg), 0);
  const isoSamples = sampleIsoThrustContour(params, speedMax, state.drag, 160);
  const rateIsoPeak = isoSamples.reduce((peak, sample) => (
    Number.isFinite(sample.rateIsoCurrentDeg) ? Math.max(peak, sample.rateIsoCurrentDeg) : peak
  ), 0);
  const ratePoint = state.chiDot * 180 / Math.PI;
  const rateMax = Math.max(4, rateEnvelopePeak * 1.15, rateIsoPeak * 1.15, ratePoint * 1.15);
  return { speedMax, rateMax };
}

function drawEnvelope(params, state) {
  const { ctx, width, height } = resizeCanvasForHiDpi(dom.envelopeCanvas);
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "#fffaf2";
  ctx.fillRect(0, 0, width, height);

  if (chartMode === "vrate") {
    drawEnvelopeRate(ctx, width, height, params, state);
  } else {
    drawEnvelopeVN(ctx, width, height, params, state);
  }
}

function drawOptimumMarkersVN(ctx, xScale, yScale, optima, ranges) {
  optima.forEach((optimum) => {
    if (!Number.isFinite(optimum.speed) || !Number.isFinite(optimum.n)) {
      return;
    }
    if (optimum.speed < 0 || optimum.speed > ranges.speedMax || optimum.n < 1 || optimum.n > ranges.nMax) {
      return;
    }

    const x = xScale(optimum.speed);
    const y = yScale(optimum.n);
    ctx.fillStyle = "#7b4aa3";
    ctx.beginPath();
    ctx.moveTo(x, y - 6);
    ctx.lineTo(x + 6, y);
    ctx.lineTo(x, y + 6);
    ctx.lineTo(x - 6, y);
    ctx.closePath();
    ctx.fill();
    ctx.font = "11px Segoe UI";
    ctx.fillText(optimum.label, x + 8, y - 8);
  });
}

function drawOptimumMarkersRate(ctx, xScale, yScale, optima, ranges) {
  optima.forEach((optimum) => {
    if (!Number.isFinite(optimum.speed) || !Number.isFinite(optimum.rateDeg)) {
      return;
    }
    if (optimum.speed < 0 || optimum.speed > ranges.speedMax || optimum.rateDeg < 0 || optimum.rateDeg > ranges.rateMax) {
      return;
    }

    const x = xScale(optimum.speed);
    const y = yScale(optimum.rateDeg);
    ctx.fillStyle = "#7b4aa3";
    ctx.beginPath();
    ctx.moveTo(x, y - 6);
    ctx.lineTo(x + 6, y);
    ctx.lineTo(x, y + 6);
    ctx.lineTo(x - 6, y);
    ctx.closePath();
    ctx.fill();
    ctx.font = "11px Segoe UI";
    ctx.fillText(optimum.label, x + 8, y - 8);
  });
}

function drawEnvelopeVN(ctx, width, height, params, state) {
  const margin = { left: 58, right: 18, top: 20, bottom: 38 };
  const plotW = width - margin.left - margin.right;
  const plotH = height - margin.top - margin.bottom;
  const ranges = computePlotRangesVN(params, state);

  const xScale = (v) => margin.left + (v / ranges.speedMax) * plotW;
  const yScale = (n) => margin.top + plotH - ((n - 1) / (ranges.nMax - 1)) * plotH;

  ctx.strokeStyle = "rgba(29, 36, 48, 0.12)";
  ctx.lineWidth = 1;
  ctx.font = "12px Segoe UI";
  ctx.fillStyle = "#5e6672";
  for (let i = 0; i <= 5; i += 1) {
    const nValue = 1 + ((ranges.nMax - 1) * i) / 5;
    const y = yScale(nValue);
    ctx.beginPath();
    ctx.moveTo(margin.left, y);
    ctx.lineTo(width - margin.right, y);
    ctx.stroke();
    ctx.fillText(formatNumber(nValue, 1), 14, y + 4);
  }

  for (let i = 0; i <= 6; i += 1) {
    const vValue = (ranges.speedMax * i) / 6;
    const x = xScale(vValue);
    ctx.beginPath();
    ctx.moveTo(x, margin.top);
    ctx.lineTo(x, height - margin.bottom);
    ctx.stroke();
    ctx.fillText(formatNumber(vValue, 0), x - 10, height - 22);
  }

  ctx.strokeStyle = "#1d2430";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(margin.left, margin.top);
  ctx.lineTo(margin.left, height - margin.bottom);
  ctx.lineTo(width - margin.right, height - margin.bottom);
  ctx.stroke();

  ctx.fillStyle = "#1d2430";
  ctx.font = "14px Segoe UI";
  ctx.fillText("n", 16, margin.top - 6);
  ctx.fillText("V [m/s]", width - 70, height - 10);

  const samples = sampleEnvelope(params, ranges.speedMax);
  const isoSamples = sampleIsoThrustContour(params, ranges.speedMax, state.drag);
  const optima = computeFixedThrustOptima(params, state);

  drawConstantCLCurvesVN(ctx, xScale, yScale, params, ranges.speedMax, ranges.nMax);
  drawConstantRateCurvesVN(ctx, xScale, yScale, ranges.speedMax, ranges.nMax);
  drawConstantRadiusCurvesVN(ctx, xScale, yScale, ranges.speedMax, ranges.nMax);

  let started = false;
  ctx.fillStyle = "rgba(10, 108, 116, 0.18)";
  ctx.beginPath();
  samples.forEach((sample) => {
    if (sample.nFeasible >= 1) {
      const x = xScale(sample.v);
      const y = yScale(Math.min(sample.nFeasible, ranges.nMax));
      if (!started) {
        ctx.moveTo(x, yScale(1));
        ctx.lineTo(x, y);
        started = true;
      } else {
        ctx.lineTo(x, y);
      }
    }
  });
  if (started) {
    for (let i = samples.length - 1; i >= 0; i -= 1) {
      const sample = samples[i];
      if (sample.nFeasible >= 1) {
        ctx.lineTo(xScale(sample.v), yScale(1));
      }
    }
    ctx.closePath();
    ctx.fill();
  }

  drawCurve(ctx, samples, xScale, yScale, "nThrust", "#0a6c74", [0, 0]);
  drawCurve(ctx, samples, xScale, yScale, "nCl", "#c26b2f", [10, 7]);
  if (explorerMode !== "zconst") {
    drawCurve(ctx, isoSamples, xScale, yScale, "nIsoCurrent", "#214e84", [4, 6], 1);
  }

  ctx.strokeStyle = "#bc3f3f";
  ctx.lineWidth = 2.5;
  ctx.setLineDash([12, 8]);
  ctx.beginPath();
  ctx.moveTo(margin.left, yScale(params.nLim));
  ctx.lineTo(width - margin.right, yScale(params.nLim));
  ctx.stroke();
  ctx.setLineDash([]);

  const pointX = xScale(state.speed);
  const pointY = yScale(Math.max(1, Math.min(state.n, ranges.nMax)));
  ctx.fillStyle = state.feasible ? "#1d2430" : "#bc3f3f";
  ctx.beginPath();
  ctx.arc(pointX, pointY, 6, 0, 2 * Math.PI);
  ctx.fill();

  ctx.strokeStyle = "rgba(29, 36, 48, 0.3)";
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.moveTo(pointX, pointY);
  ctx.lineTo(pointX, yScale(1));
  ctx.moveTo(margin.left, pointY);
  ctx.lineTo(pointX, pointY);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = "#1d2430";
  ctx.font = "12px Segoe UI";
  ctx.fillText("Punto actual", pointX + 8, pointY - 8);
  ctx.fillText("T = D", width - 126, margin.top + 16);
  if (explorerMode !== "zconst") {
    ctx.fillStyle = "#214e84";
    ctx.fillText("D = D actual", width - 126, margin.top + 34);
  }
  ctx.fillStyle = "#1d2430";
  ctx.fillText("C_L,max", width - 130, margin.top + (explorerMode === "zconst" ? 34 : 52));
  ctx.fillText("n_lim", width - 126, yScale(params.nLim) - 6);

  if (explorerMode === "zconst") {
    drawOptimumMarkersVN(ctx, xScale, yScale, optima, ranges);
  }
}

function drawConstantRateCurvesVN(ctx, xScale, yScale, speedMax, nMax) {
  const targetCount = 5;
  const guideDegValues = [];
  for (let i = 0; i < targetCount; i += 1) {
    const fraction = targetCount === 1 ? 0.5 : 0.16 + 0.68 * (i / (targetCount - 1));
    const targetN = 1 + (nMax - 1) * fraction;
    if (targetN <= 1.02) {
      continue;
    }
    const rateDeg = (G * Math.sqrt(targetN * targetN - 1) / speedMax) * 180 / Math.PI;
    const niceRate = Math.max(0.5, Math.round(rateDeg * 2) / 2);
    if (!guideDegValues.some((value) => Math.abs(value - niceRate) < 0.26)) {
      guideDegValues.push(niceRate);
    }
  }

  guideDegValues.forEach((rateDeg) => {
    const rateRad = rateDeg * Math.PI / 180;
    const nAtMaxSpeed = nFromRate(speedMax, rateRad);
    if (nAtMaxSpeed < 1.03 || nAtMaxSpeed > nMax * 1.02) {
      return;
    }

    ctx.strokeStyle = "rgba(144, 67, 115, 0.38)";
    ctx.lineWidth = 1.35;
    ctx.setLineDash([6, 7]);
    ctx.beginPath();
    let started = false;
    for (let i = 0; i <= 220; i += 1) {
      const speed = (speedMax * i) / 220;
      const nValue = nFromRate(speed, rateRad);
      if (nValue <= nMax * 1.02) {
        const x = xScale(speed);
        const y = yScale(nValue);
        if (!started) {
          ctx.moveTo(x, y);
          started = true;
        } else {
          ctx.lineTo(x, y);
        }
      }
    }
    ctx.stroke();
    ctx.setLineDash([]);

    const labelSpeed = speedMax * 0.72;
    const labelN = nFromRate(labelSpeed, rateRad);
    if (labelN > 1 && labelN < nMax) {
      ctx.fillStyle = "rgba(144, 67, 115, 0.85)";
      ctx.font = "11px Segoe UI";
      ctx.fillText(`chi dot=${formatNumber(rateDeg, 1)}`, xScale(labelSpeed) + 4, yScale(labelN) - 4);
    }
  });
}

function drawConstantCLCurvesVN(ctx, xScale, yScale, params, speedMax, nMax) {
  const guideCLValues = [];
  const baseCLValues = [0.2, 0.4, 0.6, 0.8, 1.0, 1.2, 1.4, 1.5, params.clMax];
  baseCLValues.forEach((clValue) => {
    const rounded = Math.round(clValue * 100) / 100;
    if (!guideCLValues.some((value) => Math.abs(value - rounded) < 0.03)) {
      guideCLValues.push(rounded);
    }
  });

  const targetCount = 3;
  for (let i = 0; i < targetCount; i += 1) {
    const fraction = targetCount === 1 ? 0.5 : 0.2 + 0.6 * (i / (targetCount - 1));
    const targetN = 1 + (nMax - 1) * fraction;
    const rawCL = (2 * params.weight * targetN) / (params.rho * speedMax * speedMax * params.surface);
    const niceCL = Math.max(0.1, Math.round(rawCL * 10) / 10);
    if (!guideCLValues.some((value) => Math.abs(value - niceCL) < 0.08)) {
      guideCLValues.push(niceCL);
    }
  }

  guideCLValues.sort((a, b) => a - b);

  guideCLValues.forEach((clValue) => {
    const nAtMaxSpeed = nFromCL(params, speedMax, clValue);
    if (nAtMaxSpeed < 1.01 || nAtMaxSpeed > nMax * 1.02) {
      return;
    }

    ctx.strokeStyle = "rgba(200, 126, 34, 0.28)";
    ctx.lineWidth = 1.25;
    ctx.setLineDash([3, 6]);
    ctx.beginPath();
    let started = false;
    for (let i = 0; i <= 220; i += 1) {
      const speed = (speedMax * i) / 220;
      const nValue = nFromCL(params, speed, clValue);
      if (nValue >= 1 && nValue <= nMax * 1.02) {
        const x = xScale(speed);
        const y = yScale(nValue);
        if (!started) {
          ctx.moveTo(x, y);
          started = true;
        } else {
          ctx.lineTo(x, y);
        }
      }
    }
    ctx.stroke();
    ctx.setLineDash([]);

    const labelSpeed = speedMax * 0.76;
    const labelN = nFromCL(params, labelSpeed, clValue);
    if (labelN > 1 && labelN < nMax) {
      ctx.fillStyle = "rgba(200, 126, 34, 0.86)";
      ctx.font = "11px Segoe UI";
      ctx.fillText(`C_L=${formatNumber(clValue, 1)}`, xScale(labelSpeed) + 4, yScale(labelN) - 4);
    }
  });
}

function drawConstantRadiusCurvesVN(ctx, xScale, yScale, speedMax, nMax) {
  const targetCount = 6;
  const guideRadiusValues = [];
  for (let i = 0; i < targetCount; i += 1) {
    const fraction = targetCount === 1 ? 0.5 : 0.12 + 0.76 * (i / (targetCount - 1));
    const targetN = 1 + (nMax - 1) * fraction;
    if (targetN <= 1.01) {
      continue;
    }
    const rawRadius = (speedMax * speedMax) / (G * Math.sqrt(targetN * targetN - 1));
    const niceRadius = niceNumber(rawRadius);
    if (!guideRadiusValues.some((value) => Math.abs(value - niceRadius) / niceRadius < 0.18)) {
      guideRadiusValues.push(niceRadius);
    }
  }

  guideRadiusValues.forEach((radius) => {
    const nAtMaxSpeed = nFromRadius(speedMax, radius);
    if (nAtMaxSpeed < 1.01 || nAtMaxSpeed > nMax * 1.02) {
      return;
    }

    ctx.strokeStyle = "rgba(64, 122, 70, 0.38)";
    ctx.lineWidth = 1.35;
    ctx.setLineDash([11, 7]);
    ctx.beginPath();
    let started = false;
    for (let i = 0; i <= 220; i += 1) {
      const speed = (speedMax * i) / 220;
      const nValue = nFromRadius(speed, radius);
      if (nValue <= nMax * 1.02) {
        const x = xScale(speed);
        const y = yScale(nValue);
        if (!started) {
          ctx.moveTo(x, y);
          started = true;
        } else {
          ctx.lineTo(x, y);
        }
      }
    }
    ctx.stroke();
    ctx.setLineDash([]);

    const labelSpeed = speedMax * 0.7;
    const labelN = nFromRadius(labelSpeed, radius);
    if (labelN > 1 && labelN < nMax) {
      ctx.fillStyle = "rgba(64, 122, 70, 0.86)";
      ctx.font = "11px Segoe UI";
      ctx.fillText(`R=${formatCompact(radius, 0)} m`, xScale(labelSpeed) + 4, yScale(labelN) - 4);
    }
  });
}

function drawEnvelopeRate(ctx, width, height, params, state) {
  const margin = { left: 58, right: 18, top: 20, bottom: 38 };
  const plotW = width - margin.left - margin.right;
  const plotH = height - margin.top - margin.bottom;
  const ranges = computePlotRangesRate(params, state);

  const xScale = (v) => margin.left + (v / ranges.speedMax) * plotW;
  const yScale = (rateDeg) => margin.top + plotH - (rateDeg / ranges.rateMax) * plotH;

  ctx.strokeStyle = "rgba(29, 36, 48, 0.12)";
  ctx.lineWidth = 1;
  ctx.font = "12px Segoe UI";
  ctx.fillStyle = "#5e6672";

  for (let i = 0; i <= 5; i += 1) {
    const rateValue = (ranges.rateMax * i) / 5;
    const y = yScale(rateValue);
    ctx.beginPath();
    ctx.moveTo(margin.left, y);
    ctx.lineTo(width - margin.right, y);
    ctx.stroke();
    ctx.fillText(formatNumber(rateValue, 1), 12, y + 4);
  }

  for (let i = 0; i <= 6; i += 1) {
    const vValue = (ranges.speedMax * i) / 6;
    const x = xScale(vValue);
    ctx.beginPath();
    ctx.moveTo(x, margin.top);
    ctx.lineTo(x, height - margin.bottom);
    ctx.stroke();
    ctx.fillText(formatNumber(vValue, 0), x - 10, height - 22);
  }

  drawConstantNCurves(ctx, xScale, yScale, ranges.speedMax, params.nLim, ranges.rateMax);
  drawConstantRadiusCurves(ctx, xScale, yScale, ranges.speedMax, ranges.rateMax);

  ctx.strokeStyle = "#1d2430";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(margin.left, margin.top);
  ctx.lineTo(margin.left, height - margin.bottom);
  ctx.lineTo(width - margin.right, height - margin.bottom);
  ctx.stroke();

  ctx.fillStyle = "#1d2430";
  ctx.font = "14px Segoe UI";
  ctx.fillText("chi dot [deg/s]", 10, margin.top - 6);
  ctx.fillText("V [m/s]", width - 70, height - 10);

  const samples = sampleEnvelope(params, ranges.speedMax);
  const isoSamples = sampleIsoThrustContour(params, ranges.speedMax, state.drag);
  const optima = computeFixedThrustOptima(params, state);

  let started = false;
  ctx.fillStyle = "rgba(10, 108, 116, 0.18)";
  ctx.beginPath();
  samples.forEach((sample) => {
    if (sample.rateFeasibleDeg > 0) {
      const x = xScale(sample.v);
      const y = yScale(Math.min(sample.rateFeasibleDeg, ranges.rateMax));
      if (!started) {
        ctx.moveTo(x, yScale(0));
        ctx.lineTo(x, y);
        started = true;
      } else {
        ctx.lineTo(x, y);
      }
    }
  });
  if (started) {
    for (let i = samples.length - 1; i >= 0; i -= 1) {
      const sample = samples[i];
      if (sample.rateFeasibleDeg > 0) {
        ctx.lineTo(xScale(sample.v), yScale(0));
      }
    }
    ctx.closePath();
    ctx.fill();
  }

  drawCurve(ctx, samples, xScale, yScale, "rateThrustDeg", "#0a6c74", [0, 0], 0);
  drawCurve(ctx, samples, xScale, yScale, "rateClDeg", "#c26b2f", [10, 7], 0);
  drawCurve(ctx, samples, xScale, yScale, "rateStructDeg", "#bc3f3f", [12, 8], 0);
  if (explorerMode !== "zconst") {
    drawCurve(ctx, isoSamples, xScale, yScale, "rateIsoCurrentDeg", "#214e84", [4, 6], 0);
  }

  const pointX = xScale(state.speed);
  const pointY = yScale(Math.max(0, Math.min(state.chiDot * 180 / Math.PI, ranges.rateMax)));
  ctx.fillStyle = state.feasible ? "#1d2430" : "#bc3f3f";
  ctx.beginPath();
  ctx.arc(pointX, pointY, 6, 0, 2 * Math.PI);
  ctx.fill();

  ctx.strokeStyle = "rgba(29, 36, 48, 0.3)";
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.moveTo(pointX, pointY);
  ctx.lineTo(pointX, yScale(0));
  ctx.moveTo(margin.left, pointY);
  ctx.lineTo(pointX, pointY);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = "#1d2430";
  ctx.font = "12px Segoe UI";
  ctx.fillText("Punto actual", pointX + 8, pointY - 8);
  ctx.fillText("T = D", width - 126, margin.top + 16);
  if (explorerMode !== "zconst") {
    ctx.fillStyle = "#214e84";
    ctx.fillText("D = D actual", width - 126, margin.top + 34);
  }
  ctx.fillStyle = "#1d2430";
  ctx.fillText("C_L,max", width - 130, margin.top + (explorerMode === "zconst" ? 34 : 52));
  ctx.fillText("n_lim", width - 126, margin.top + (explorerMode === "zconst" ? 52 : 70));

  if (explorerMode === "zconst") {
    drawOptimumMarkersRate(ctx, xScale, yScale, optima, ranges);
  }
}

function drawConstantNCurves(ctx, xScale, yScale, speedMax, nLim, rateMax) {
  const guideValues = [1.15, 1.4, 2.0, 2.5, 3.0, 4.0, 6.0, 8.0]
    .filter((nValue) => nValue <= Math.max(2.5, nLim + 0.4));

  guideValues.forEach((nValue) => {
    ctx.strokeStyle = "rgba(38, 84, 124, 0.34)";
    ctx.lineWidth = 1.4;
    ctx.setLineDash([5, 8]);
    ctx.beginPath();
    let started = false;
    for (let i = 1; i <= 220; i += 1) {
      const v = (speedMax * i) / 220;
      const rateDeg = rateFromN(v, nValue) * 180 / Math.PI;
      if (rateDeg <= rateMax * 1.02) {
        const x = xScale(v);
        const y = yScale(rateDeg);
        if (!started) {
          ctx.moveTo(x, y);
          started = true;
        } else {
          ctx.lineTo(x, y);
        }
      }
    }
    ctx.stroke();
    ctx.setLineDash([]);

    const labelX = xScale(speedMax * 0.8);
    const labelRate = rateFromN(speedMax * 0.8, nValue) * 180 / Math.PI;
    if (labelRate > 0 && labelRate < rateMax) {
      ctx.fillStyle = "rgba(38, 84, 124, 0.82)";
      ctx.font = "12px Segoe UI";
      ctx.fillText(`n=${formatNumber(nValue, 2)}`, labelX + 6, yScale(labelRate) - 4);
    }
  });
}

function drawConstantRadiusCurves(ctx, xScale, yScale, speedMax, rateMax) {
  const guideValues = [200, 400, 800, 1500, 3000, 6000, 12000];

  guideValues.forEach((radius) => {
    const maxRate = (speedMax / radius) * 180 / Math.PI;
    if (maxRate <= 0.12 || maxRate > rateMax * 1.3) {
      return;
    }

    ctx.strokeStyle = "rgba(127, 97, 37, 0.34)";
    ctx.lineWidth = 1.4;
    ctx.setLineDash([10, 7]);
    ctx.beginPath();
    for (let i = 0; i <= 220; i += 1) {
      const v = (speedMax * i) / 220;
      const rateDeg = (v / radius) * 180 / Math.PI;
      const x = xScale(v);
      const y = yScale(rateDeg);
      if (i === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    }
    ctx.stroke();
    ctx.setLineDash([]);

    const labelV = speedMax * 0.18;
    const labelRate = (labelV / radius) * 180 / Math.PI;
    if (labelRate > 0 && labelRate < rateMax) {
      ctx.fillStyle = "rgba(127, 97, 37, 0.82)";
      ctx.font = "12px Segoe UI";
      ctx.fillText(`R=${formatCompact(radius, 0)} m`, xScale(labelV) + 6, yScale(labelRate) - 4);
    }
  });
}

function drawCurve(ctx, samples, xScale, yScale, key, color, dash, floorValue = 1) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  ctx.setLineDash(dash);
  ctx.beginPath();
  let started = false;
  samples.forEach((sample) => {
    if (sample.v <= 0.1) {
      return;
    }
    const nValue = sample[key];
    if (Number.isFinite(nValue) && nValue >= 1e-4) {
      const x = xScale(sample.v);
      const y = yScale(Math.max(floorValue, nValue));
      if (!started) {
        ctx.moveTo(x, y);
        started = true;
      } else {
        ctx.lineTo(x, y);
      }
    }
  });
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawMiniChartBase(canvas, xLabel, yLabel, yMax, xMin, xMax, tickFormatterX, tickFormatterY) {
  const { ctx, width, height } = resizeCanvasForHiDpi(canvas);
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "#fffaf2";
  ctx.fillRect(0, 0, width, height);

  const margin = { left: 48, right: 16, top: 12, bottom: 34 };
  const plotW = width - margin.left - margin.right;
  const plotH = height - margin.top - margin.bottom;
  const xScale = (x) => margin.left + ((x - xMin) / (xMax - xMin)) * plotW;
  const yScale = (y) => margin.top + plotH - (y / yMax) * plotH;

  ctx.strokeStyle = "rgba(29, 36, 48, 0.1)";
  ctx.lineWidth = 1;
  ctx.font = "11px Segoe UI";
  ctx.fillStyle = "#5e6672";

  for (let i = 0; i <= 4; i += 1) {
    const yVal = (yMax * i) / 4;
    const y = yScale(yVal);
    ctx.beginPath();
    ctx.moveTo(margin.left, y);
    ctx.lineTo(width - margin.right, y);
    ctx.stroke();
    ctx.fillText(tickFormatterY(yVal), 8, y + 4);
  }

  for (let i = 0; i <= 4; i += 1) {
    const xVal = xMin + ((xMax - xMin) * i) / 4;
    const x = xScale(xVal);
    ctx.beginPath();
    ctx.moveTo(x, margin.top);
    ctx.lineTo(x, height - margin.bottom);
    ctx.stroke();
    ctx.fillText(tickFormatterX(xVal), x - 10, height - 12);
  }

  ctx.strokeStyle = "#1d2430";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(margin.left, margin.top);
  ctx.lineTo(margin.left, height - margin.bottom);
  ctx.lineTo(width - margin.right, height - margin.bottom);
  ctx.stroke();

  ctx.fillStyle = "#1d2430";
  ctx.font = "12px Segoe UI";
  ctx.fillText(yLabel, 8, margin.top - 1);
  ctx.fillText(xLabel, width - 44, height - 10);

  return { ctx, width, height, xScale, yScale, margin };
}

function drawMiniDragCharts(params, state) {
  if (state.mode === "zconst") {
    drawFixedThrustMiniCharts(params, state);
    return;
  }
  drawDragVsSpeed(params, state);
  drawDragVsLoad(params, state);
}

function computeDragVsSpeedYAxisMax(params, state) {
  const speedMin = Number(dom.speedSlider.min);
  const speedMax = Number(dom.speedSlider.max);
  let yMaxData = params.thrust;

  for (let i = 0; i <= 180; i += 1) {
    const speed = speedMin + ((speedMax - speedMin) * i) / 180;
    const dragParts = dragForSpeedAndLoad(params, speed, Math.max(1, state.n));
    yMaxData = Math.max(yMaxData, dragParts.drag, dragParts.dragParasitic, dragParts.dragInduced);
  }

  return yMaxData * 1.08;
}

function computeDragVsLoadYAxisMax(params, state) {
  const nMax = Math.max(2.5, params.nLim * 1.18, state.n * 1.3, state.nEnvelope * 1.3);
  let yMaxData = params.thrust;

  for (let i = 0; i <= 180; i += 1) {
    const nValue = 1 + ((nMax - 1) * i) / 180;
    const dragParts = dragForSpeedAndLoad(params, state.speed, nValue);
    yMaxData = Math.max(yMaxData, dragParts.drag);
  }

  return {
    nMax,
    yMax: yMaxData * 1.08
  };
}

function computeSurfaceRanges(params, state) {
  const vnRanges = computePlotRangesVN(params, state);
  const speedMin = 0;
  const speedMax = vnRanges.speedMax;
  const nMax = vnRanges.nMax;
  const dragMax = surfaceZScaleMode === "load"
    ? computeDragVsLoadYAxisMax(params, state).yMax
    : computeDragVsSpeedYAxisMax(params, state);
  return { speedMin, speedMax, nMax, dragMax };
}

function projectSurfacePoint(plot, speed, nValue, dragValue) {
  const u = (speed - plot.speedMin) / (plot.speedMax - plot.speedMin);
  const v = (nValue - 1) / (plot.nMax - 1);
  const w = Math.min(dragValue, plot.dragMax) / plot.dragMax;

  return {
    x: plot.originX + (u - v) * plot.xScale,
    y: plot.originY - w * plot.zScale + (u + v) * plot.yScale
  };
}

function drawSurfaceQuad(ctx, plot, p00, p10, p11, p01) {
  const a = projectSurfacePoint(plot, p00.speed, p00.n, p00.drag);
  const b = projectSurfacePoint(plot, p10.speed, p10.n, p10.drag);
  const c = projectSurfacePoint(plot, p11.speed, p11.n, p11.drag);
  const d = projectSurfacePoint(plot, p01.speed, p01.n, p01.drag);

  const meanDrag = (p00.drag + p10.drag + p11.drag + p01.drag) / 4;
  const tint = 0.24 + 0.34 * (meanDrag / plot.dragMax);
  ctx.fillStyle = `rgba(10, 108, 116, ${Math.min(0.58, tint)})`;
  ctx.strokeStyle = "rgba(10, 108, 116, 0.12)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.lineTo(c.x, c.y);
  ctx.lineTo(d.x, d.y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function drawSurfaceCurve(ctx, plot, samples, color, label) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.6;
  ctx.setLineDash([]);
  ctx.beginPath();
  let started = false;
  samples.forEach((sample) => {
    if (!Number.isFinite(sample.drag)) {
      return;
    }
    const point = projectSurfacePoint(plot, sample.speed, sample.n, sample.drag);
    if (!started) {
      ctx.moveTo(point.x, point.y);
      started = true;
    } else {
      ctx.lineTo(point.x, point.y);
    }
  });
  ctx.stroke();

  const ref = samples[Math.max(0, Math.floor(samples.length * 0.65) - 1)];
  if (ref && Number.isFinite(ref.drag)) {
    const point = projectSurfacePoint(plot, ref.speed, ref.n, ref.drag);
    ctx.fillStyle = color;
    ctx.font = "12px Segoe UI";
    ctx.fillText(label, point.x + 8, point.y - 6);
  }
}

function drawHorizontalPlaneIntersection(ctx, plot, params, dragLevel) {
  const samples = sampleIsoThrustContour(params, plot.speedMax, dragLevel, 180)
    .filter((sample) => Number.isFinite(sample.nIsoCurrent) && sample.nIsoCurrent <= plot.nMax);

  if (samples.length < 2) {
    return;
  }

  ctx.strokeStyle = "#214e84";
  ctx.lineWidth = 2.8;
  ctx.setLineDash([7, 5]);
  ctx.beginPath();
  samples.forEach((sample, index) => {
    const point = projectSurfacePoint(plot, sample.v, sample.nIsoCurrent, dragLevel);
    if (index === 0) {
      ctx.moveTo(point.x, point.y);
    } else {
      ctx.lineTo(point.x, point.y);
    }
  });
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.strokeStyle = "rgba(10, 108, 116, 0.9)";
  ctx.lineWidth = 2.2;
  ctx.setLineDash([4, 5]);
  ctx.beginPath();
  samples.forEach((sample, index) => {
    const point = projectSurfacePoint(plot, sample.v, sample.nIsoCurrent, 0);
    if (index === 0) {
      ctx.moveTo(point.x, point.y);
    } else {
      ctx.lineTo(point.x, point.y);
    }
  });
  ctx.stroke();
  ctx.setLineDash([]);

  const planeA = projectSurfacePoint(plot, plot.speedMin, 1, dragLevel);
  const planeB = projectSurfacePoint(plot, plot.speedMax, 1, dragLevel);
  const planeC = projectSurfacePoint(plot, plot.speedMax, plot.nMax, dragLevel);
  const planeD = projectSurfacePoint(plot, plot.speedMin, plot.nMax, dragLevel);
  ctx.fillStyle = "rgba(33, 78, 132, 0.06)";
  ctx.strokeStyle = "rgba(33, 78, 132, 0.16)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(planeA.x, planeA.y);
  ctx.lineTo(planeB.x, planeB.y);
  ctx.lineTo(planeC.x, planeC.y);
  ctx.lineTo(planeD.x, planeD.y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#214e84";
  ctx.font = "12px Segoe UI";
  ctx.fillText("D actual = cte", planeB.x - 78, planeB.y - 8);
  const projectedRef = samples[Math.max(0, Math.floor(samples.length * 0.72) - 1)];
  if (projectedRef) {
    const projectedPoint = projectSurfacePoint(plot, projectedRef.v, projectedRef.nIsoCurrent, 0);
    ctx.fillStyle = "rgba(10, 108, 116, 0.9)";
    ctx.fillText("proyeccion en V-n", projectedPoint.x + 8, projectedPoint.y + 16);
  }
}

function drawDragSurface3D(params, state) {
  const { ctx, width, height } = resizeCanvasForHiDpi(dom.dragSurfaceCanvas);
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "#fffaf2";
  ctx.fillRect(0, 0, width, height);

  const ranges = computeSurfaceRanges(params, state);
  const plot = {
    ...ranges,
    originX: width * 0.34,
    originY: height * 0.78,
    xScale: width * 0.3,
    yScale: height * 0.12,
    zScale: height * 0.46
  };

  const axisColor = "rgba(29, 36, 48, 0.34)";
  const origin = projectSurfacePoint(plot, plot.speedMin, 1, 0);
  const axisV = projectSurfacePoint(plot, plot.speedMax, 1, 0);
  const axisN = projectSurfacePoint(plot, plot.speedMin, plot.nMax, 0);
  const axisD = projectSurfacePoint(plot, plot.speedMin, 1, plot.dragMax);

  ctx.strokeStyle = axisColor;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(origin.x, origin.y);
  ctx.lineTo(axisV.x, axisV.y);
  ctx.moveTo(origin.x, origin.y);
  ctx.lineTo(axisN.x, axisN.y);
  ctx.moveTo(origin.x, origin.y);
  ctx.lineTo(axisD.x, axisD.y);
  ctx.stroke();

  ctx.strokeStyle = "rgba(29, 36, 48, 0.18)";
  ctx.fillStyle = "#5e6672";
  ctx.font = "11px Segoe UI";
  for (let i = 0; i <= 5; i += 1) {
    const nValue = 1 + ((plot.nMax - 1) * i) / 5;
    const tickBase = projectSurfacePoint(plot, plot.speedMin, nValue, 0);
    const tickTip = {
      x: tickBase.x + 9,
      y: tickBase.y + 4
    };
    ctx.beginPath();
    ctx.moveTo(tickBase.x, tickBase.y);
    ctx.lineTo(tickTip.x, tickTip.y);
    ctx.stroke();
    ctx.fillText(formatNumber(nValue, 1), tickTip.x + 4, tickTip.y + 4);
  }

  const gridV = 18;
  const gridN = 12;
  for (let i = 0; i < gridV; i += 1) {
    const s0 = plot.speedMin + ((plot.speedMax - plot.speedMin) * i) / gridV;
    const s1 = plot.speedMin + ((plot.speedMax - plot.speedMin) * (i + 1)) / gridV;
    for (let j = 0; j < gridN; j += 1) {
      const n0 = 1 + ((plot.nMax - 1) * j) / gridN;
      const n1 = 1 + ((plot.nMax - 1) * (j + 1)) / gridN;
      drawSurfaceQuad(
        ctx,
        plot,
        { speed: s0, n: n0, drag: dragForSpeedAndLoad(params, Math.max(s0, 0.1), n0).drag },
        { speed: s1, n: n0, drag: dragForSpeedAndLoad(params, Math.max(s1, 0.1), n0).drag },
        { speed: s1, n: n1, drag: dragForSpeedAndLoad(params, Math.max(s1, 0.1), n1).drag },
        { speed: s0, n: n1, drag: dragForSpeedAndLoad(params, Math.max(s0, 0.1), n1).drag }
      );
    }
  }

  const vSliceSamples = [];
  for (let j = 0; j <= 120; j += 1) {
    const nValue = 1 + ((plot.nMax - 1) * j) / 120;
    vSliceSamples.push({
      speed: state.speed,
      n: nValue,
      drag: dragForSpeedAndLoad(params, state.speed, nValue).drag
    });
  }

  const nSliceSamples = [];
  for (let i = 0; i <= 180; i += 1) {
    const speed = plot.speedMin + ((plot.speedMax - plot.speedMin) * i) / 180;
    nSliceSamples.push({
      speed,
      n: Math.max(1, state.n),
      drag: dragForSpeedAndLoad(params, Math.max(speed, 0.1), Math.max(1, state.n)).drag
    });
  }

  drawHorizontalPlaneIntersection(ctx, plot, params, state.drag);
  drawSurfaceCurve(ctx, plot, vSliceSamples, "#c26b2f", "V = cte");
  drawSurfaceCurve(ctx, plot, nSliceSamples, "#6a5f97", "n = cte");

  const currentPoint = projectSurfacePoint(plot, state.speed, Math.max(1, state.n), state.drag);
  ctx.fillStyle = "#1d2430";
  ctx.beginPath();
  ctx.arc(currentPoint.x, currentPoint.y, 5.5, 0, 2 * Math.PI);
  ctx.fill();

  const basePoint = projectSurfacePoint(plot, state.speed, Math.max(1, state.n), 0);
  ctx.strokeStyle = "rgba(29, 36, 48, 0.25)";
  ctx.setLineDash([5, 5]);
  ctx.beginPath();
  ctx.moveTo(currentPoint.x, currentPoint.y);
  ctx.lineTo(basePoint.x, basePoint.y);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = "#1d2430";
  ctx.font = "12px Segoe UI";
  ctx.fillText("punto actual", currentPoint.x + 8, currentPoint.y - 6);
  ctx.fillText("V", axisV.x + 10, axisV.y + 4);
  ctx.fillText("n", axisN.x - 4, axisN.y - 8);
  ctx.fillText("D", axisD.x - 10, axisD.y - 8);
  ctx.fillText("0", origin.x - 12, origin.y + 14);

  ctx.fillStyle = "#5e6672";
  ctx.fillText(`D actual = ${formatCompact(state.drag, 2)} N`, width - 178, 28);
  ctx.fillText(`V actual = ${formatNumber(state.speed, 0)} m/s`, width - 178, 46);
  ctx.fillText(`n actual = ${formatNumber(Math.max(1, state.n), 2)}`, width - 178, 64);
  ctx.fillText(`escala z: ${surfaceZScaleMode === "load" ? "D(n)" : "D(V)"}`, width - 178, 82);
}

function drawDragVsSpeed(params, state) {
  const speedMin = Number(dom.speedSlider.min);
  const speedMax = Number(dom.speedSlider.max);
  const samples = [];
  const yMaxData = computeDragVsSpeedYAxisMax(params, state);

  for (let i = 0; i <= 180; i += 1) {
    const speed = speedMin + ((speedMax - speedMin) * i) / 180;
    const dragParts = dragForSpeedAndLoad(params, speed, state.n);
    samples.push({
      speed,
      drag: dragParts.drag,
      dragParasitic: dragParts.dragParasitic,
      dragInduced: dragParts.dragInduced
    });
  }

  const { ctx, xScale, yScale } = drawMiniChartBase(
    dom.dragVsSpeedCanvas,
    "V",
    "D [N]",
    yMaxData,
    speedMin,
    speedMax,
    (value) => formatNumber(value, 0),
    (value) => formatCompact(value, 1)
  );

  const drawSeries = (key, color, dash = []) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = key === "drag" ? 2.4 : 1.8;
    ctx.setLineDash(dash);
    ctx.beginPath();
    samples.forEach((sample, index) => {
      const x = xScale(sample.speed);
      const y = yScale(sample[key]);
      if (index === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    });
    ctx.stroke();
    ctx.setLineDash([]);
  };

  drawSeries("dragParasitic", "#d9863f", [4, 4]);
  drawSeries("dragInduced", "#5f7690", [10, 5]);
  drawSeries("drag", "#0a6c74", []);

  ctx.strokeStyle = "#bc3f3f";
  ctx.lineWidth = 1.8;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.moveTo(xScale(speedMin), yScale(params.thrust));
  ctx.lineTo(xScale(speedMax), yScale(params.thrust));
  ctx.stroke();
  ctx.setLineDash([]);

  const pointX = xScale(state.speed);
  const pointY = yScale(state.drag);
  ctx.fillStyle = "#1d2430";
  ctx.beginPath();
  ctx.arc(pointX, pointY, 4.5, 0, 2 * Math.PI);
  ctx.fill();
  ctx.font = "11px Segoe UI";
  ctx.fillText("actual", pointX + 6, pointY - 6);
  ctx.fillText("T disp.", xScale(speedMax) - 38, yScale(params.thrust) - 6);

  const labelX = speedMin + 0.72 * (speedMax - speedMin);
  const labelSample = dragForSpeedAndLoad(params, labelX, state.n);
  ctx.fillStyle = "#0a6c74";
  ctx.fillText("D total", xScale(labelX) + 6, yScale(labelSample.drag) - 6);
  ctx.fillStyle = "#d9863f";
  ctx.fillText("D parasita", xScale(labelX) + 6, yScale(labelSample.dragParasitic) - 6);
  ctx.fillStyle = "#5f7690";
  ctx.fillText("D inducida", xScale(labelX) + 6, yScale(labelSample.dragInduced) + 12);
}

function drawDragVsLoad(params, state) {
  const loadRange = computeDragVsLoadYAxisMax(params, state);
  const nMax = loadRange.nMax;
  const samples = [];

  for (let i = 0; i <= 180; i += 1) {
    const nValue = 1 + ((nMax - 1) * i) / 180;
    const dragParts = dragForSpeedAndLoad(params, state.speed, nValue);
    samples.push({ nValue, drag: dragParts.drag });
  }

  const { ctx, xScale, yScale } = drawMiniChartBase(
    dom.dragVsLoadCanvas,
    "n",
    "D [N]",
    loadRange.yMax,
    1,
    nMax,
    (value) => formatNumber(value, 1),
    (value) => formatCompact(value, 1)
  );

  ctx.strokeStyle = "#c26b2f";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  samples.forEach((sample, index) => {
    const x = xScale(sample.nValue);
    const y = yScale(sample.drag);
    if (index === 0) {
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
    }
  });
  ctx.stroke();

  ctx.strokeStyle = "#bc3f3f";
  ctx.lineWidth = 1.8;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.moveTo(xScale(1), yScale(params.thrust));
  ctx.lineTo(xScale(nMax), yScale(params.thrust));
  ctx.stroke();
  ctx.setLineDash([]);

  const pointX = xScale(state.n);
  const pointY = yScale(state.drag);
  ctx.fillStyle = "#1d2430";
  ctx.beginPath();
  ctx.arc(pointX, pointY, 4.5, 0, 2 * Math.PI);
  ctx.fill();
  ctx.font = "11px Segoe UI";
  ctx.fillText("actual", pointX + 6, pointY - 6);
  ctx.fillText("T disp.", xScale(nMax) - 38, yScale(params.thrust) - 6);
}

function drawFixedThrustMiniCharts(params, state) {
  drawLoadVsSpeedFixedThrust(params, state);
  drawRateVsSpeedFixedThrust(params, state);
  drawRadiusVsSpeedFixedThrust(params, state);
}

function drawFixedThrustSeries(params, state, sampleCount = 180) {
  const speedMin = Number(dom.speedSlider.min);
  const speedMax = Number(dom.speedSlider.max);
  const samples = [];
  for (let i = 0; i <= sampleCount; i += 1) {
    const speed = speedMin + ((speedMax - speedMin) * i) / sampleCount;
    const sampleState = computeStateFixedThrust(params, { speed });
    samples.push({
      speed,
      n: sampleState.n >= 1 ? sampleState.n : NaN,
      rateDeg: sampleState.n >= 1 ? sampleState.chiDot * 180 / Math.PI : NaN,
      radius: sampleState.n >= 1 ? sampleState.radius : NaN
    });
  }
  return { speedMin, speedMax, samples, optima: computeFixedThrustOptima(params, state) };
}

function drawVerticalOptimumLines(ctx, xScale, yScale, optima, yTop, yBottom, currentKey) {
  optima.forEach((optimum) => {
    if (!Number.isFinite(optimum.speed)) {
      return;
    }
    ctx.strokeStyle = optimum.key === currentKey ? "#7b4aa3" : "rgba(123, 74, 163, 0.45)";
    ctx.lineWidth = optimum.key === currentKey ? 2 : 1.4;
    ctx.setLineDash(optimum.key === currentKey ? [5, 4] : [3, 6]);
    ctx.beginPath();
    ctx.moveTo(xScale(optimum.speed), yScale(yBottom));
    ctx.lineTo(xScale(optimum.speed), yScale(yTop));
    ctx.stroke();
    ctx.setLineDash([]);
  });
}

function drawLoadVsSpeedFixedThrust(params, state) {
  const { speedMin, speedMax, samples, optima } = drawFixedThrustSeries(params, state);
  const yMax = Math.max(params.nLim * 1.08, ...samples.map((sample) => (Number.isFinite(sample.n) ? sample.n : 1)), 1.5);
  const { ctx, xScale, yScale } = drawMiniChartBase(
    dom.nVsSpeedCanvas,
    "V",
    "n [-]",
    yMax,
    speedMin,
    speedMax,
    (value) => formatNumber(value, 0),
    (value) => formatNumber(value, 1)
  );

  drawVerticalOptimumLines(ctx, xScale, yScale, optima, yMax, 0, "nmax");

  ctx.strokeStyle = "#0a6c74";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  let started = false;
  samples.forEach((sample) => {
    if (!Number.isFinite(sample.n)) {
      return;
    }
    const x = xScale(sample.speed);
    const y = yScale(sample.n);
    if (!started) {
      ctx.moveTo(x, y);
      started = true;
    } else {
      ctx.lineTo(x, y);
    }
  });
  ctx.stroke();

  const pointX = xScale(state.speed);
  const pointY = yScale(Math.max(0, state.n));
  ctx.fillStyle = "#1d2430";
  ctx.beginPath();
  ctx.arc(pointX, pointY, 4.5, 0, 2 * Math.PI);
  ctx.fill();
  ctx.font = "11px Segoe UI";
  ctx.fillText("actual", pointX + 6, pointY - 6);
}

function drawRateVsSpeedFixedThrust(params, state) {
  const { speedMin, speedMax, samples, optima } = drawFixedThrustSeries(params, state);
  const yMax = Math.max(1, ...samples.map((sample) => (Number.isFinite(sample.rateDeg) ? sample.rateDeg : 0))) * 1.08;
  const { ctx, xScale, yScale } = drawMiniChartBase(
    dom.rateVsSpeedCanvas,
    "V",
    "chi dot [deg/s]",
    yMax,
    speedMin,
    speedMax,
    (value) => formatNumber(value, 0),
    (value) => formatNumber(value, 1)
  );

  drawVerticalOptimumLines(ctx, xScale, yScale, optima, yMax, 0, "ratemax");

  ctx.strokeStyle = "#c26b2f";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  let started = false;
  samples.forEach((sample) => {
    if (!Number.isFinite(sample.rateDeg)) {
      return;
    }
    const x = xScale(sample.speed);
    const y = yScale(sample.rateDeg);
    if (!started) {
      ctx.moveTo(x, y);
      started = true;
    } else {
      ctx.lineTo(x, y);
    }
  });
  ctx.stroke();

  const pointX = xScale(state.speed);
  const pointY = yScale(Math.max(0, state.chiDot * 180 / Math.PI));
  ctx.fillStyle = "#1d2430";
  ctx.beginPath();
  ctx.arc(pointX, pointY, 4.5, 0, 2 * Math.PI);
  ctx.fill();
  ctx.font = "11px Segoe UI";
  ctx.fillText("actual", pointX + 6, pointY - 6);
}

function drawRadiusVsSpeedFixedThrust(params, state) {
  const { speedMin, speedMax, samples, optima } = drawFixedThrustSeries(params, state);
  const finiteRadii = samples.map((sample) => sample.radius).filter((value) => Number.isFinite(value));
  const yMax = Math.max(100, ...finiteRadii) * 1.08;
  const { ctx, xScale, yScale } = drawMiniChartBase(
    dom.radiusVsSpeedCanvas,
    "V",
    "R [m]",
    yMax,
    speedMin,
    speedMax,
    (value) => formatNumber(value, 0),
    (value) => formatCompact(value, 1)
  );

  drawVerticalOptimumLines(ctx, xScale, yScale, optima, yMax, 0, "rmin");

  ctx.strokeStyle = "#26547c";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  let started = false;
  samples.forEach((sample) => {
    if (!Number.isFinite(sample.radius)) {
      return;
    }
    const x = xScale(sample.speed);
    const y = yScale(sample.radius);
    if (!started) {
      ctx.moveTo(x, y);
      started = true;
    } else {
      ctx.lineTo(x, y);
    }
  });
  ctx.stroke();

  if (Number.isFinite(state.radius)) {
    const pointX = xScale(state.speed);
    const pointY = yScale(state.radius);
    ctx.fillStyle = "#1d2430";
    ctx.beginPath();
    ctx.arc(pointX, pointY, 4.5, 0, 2 * Math.PI);
    ctx.fill();
    ctx.font = "11px Segoe UI";
    ctx.fillText("actual", pointX + 6, pointY - 6);
  }
}

function render(now = performance.now()) {
  const params = getParams();
  const state = explorerMode === "zconst"
    ? computeStateFixedThrust(params, getControls())
    : computeState(params, getControls());
  syncQuickControlsFromMain();
  updateExplorerModeUi(params, state);
  updateMetrics(params, state);
  updateDragModelPanel(params, state);
  buildExplanation(params, state);
  updateChartModeUi();
  drawForces(params, state);
  drawTrajectory(state, now);
  drawEnvelope(params, state);
  drawMiniDragCharts(params, state);
  drawDragSurface3D(params, state);
}

function attachListeners() {
  dom.modeButtons.forEach((button) => {
    button.addEventListener("click", () => {
      explorerMode = button.dataset.explorerMode;
      render();
    });
  });

  dom.presetSelect.addEventListener("change", (event) => {
    applyPreset(event.target.value);
  });

  dom.presetSelectSticky.addEventListener("change", (event) => {
    applyPreset(event.target.value);
  });

  [
    dom.speedSlider,
    dom.bankSlider,
    dom.weightInput,
    dom.surfaceInput,
    dom.rhoInput,
    dom.cd0Input,
    dom.kInput,
    dom.clMaxInput,
    dom.thrustInput,
    dom.nLimInput
  ].forEach((element) => {
    element.addEventListener("input", () => render());
  });

  dom.speedSliderSticky.addEventListener("input", () => {
    syncMainControlsFromQuick();
    render();
  });

  dom.bankSliderSticky.addEventListener("input", () => {
    syncMainControlsFromQuick();
    render();
  });

  const updateThrustFromZSlider = (source) => {
    const params = getParams();
    const zValue = Number(source.value);
    dom.thrustInput.value = Math.round(computeThrustFromZ(params, zValue));
    dom.zSlider.value = zValue;
    dom.zSliderSticky.value = zValue;
    render();
  };

  dom.zSlider.addEventListener("input", () => updateThrustFromZSlider(dom.zSlider));
  dom.zSliderSticky.addEventListener("input", () => updateThrustFromZSlider(dom.zSliderSticky));

  dom.chartButtons.forEach((button) => {
    button.addEventListener("click", () => {
      chartMode = button.dataset.chartMode;
      render();
    });
  });

  dom.surfaceScaleButtons.forEach((button) => {
    button.addEventListener("click", () => {
      surfaceZScaleMode = button.dataset.surfaceZScale;
      dom.surfaceScaleButtons.forEach((item) => {
        item.classList.toggle("is-active", item.dataset.surfaceZScale === surfaceZScaleMode);
      });
      render();
    });
  });

  window.addEventListener("resize", () => render());
}

function animate(now) {
  render(now);
  requestAnimationFrame(animate);
}

populatePresets();
attachListeners();
dom.presetSelect.value = "transporte";
applyPreset("transporte");
requestAnimationFrame(animate);
