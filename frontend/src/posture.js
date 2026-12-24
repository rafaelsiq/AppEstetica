// Regras da análise postural: vistas, pontos, medidas e achados.
// Os pontos são guardados em porcentagem da foto (x e y de 0 a 100).

export const POSTURE_VIEWS = [
  { id: "frente", label: "Frente", kind: "front" },
  { id: "costas", label: "Costas", kind: "back" },
  { id: "perfilD", label: "Perfil direito", kind: "side" },
  { id: "perfilE", label: "Perfil esquerdo", kind: "side" }
];

const PAIRS = [
  { id: "orelha", label: "Orelha", metric: "cabeca", metricLabel: "Inclinação da cabeça" },
  { id: "ombro", label: "Ombro", metric: "ombros", metricLabel: "Nível dos ombros" },
  { id: "quadril", label: "Quadril", metric: "quadril", metricLabel: "Nível do quadril" },
  { id: "joelho", label: "Joelho", metric: "joelhos", metricLabel: "Nível dos joelhos" },
  { id: "tornozelo", label: "Tornozelo", metric: "tornozelos", metricLabel: "Nível dos tornozelos" }
];

export const POSTURE_FINDINGS = [
  "Cabeça inclinada",
  "Cabeça anteriorizada",
  "Ombro direito mais alto",
  "Ombro esquerdo mais alto",
  "Ombros projetados para a frente",
  "Hipercifose",
  "Hiperlordose",
  "Retificação lombar",
  "Desnível do quadril",
  "Pelve em anteversão",
  "Pelve em retroversão",
  "Joelho valgo",
  "Joelho varo",
  "Joelho hiperestendido",
  "Suspeita de escoliose"
];

export function viewInfo(viewId) {
  return POSTURE_VIEWS.find((view) => view.id === viewId) || POSTURE_VIEWS[0];
}

export function viewLandmarks(viewId) {
  const view = viewInfo(viewId);
  if (view.kind === "side") {
    return PAIRS.map((pair) => ({ id: pair.id, label: pair.label }));
  }
  return PAIRS.flatMap((pair) => [
    { id: `${pair.id}D`, label: `${pair.label} ${pair.id === "orelha" ? "direita" : "direito"}`, side: "D" },
    { id: `${pair.id}E`, label: `${pair.label} ${pair.id === "orelha" ? "esquerda" : "esquerdo"}`, side: "E" }
  ]);
}

// Na foto de frente, o lado direito da cliente aparece à esquerda.
export function landmarkHint(viewId, landmark) {
  if (!landmark?.side) {
    return "";
  }
  const front = viewInfo(viewId).kind === "front";
  const onLeft = front ? landmark.side === "D" : landmark.side === "E";
  return onLeft ? "à esquerda da foto" : "à direita da foto";
}

export function viewLines(viewId, points = {}) {
  const lines = [];
  if (viewInfo(viewId).kind === "side") {
    const chain = PAIRS.map((pair) => points[pair.id]).filter(Boolean);
    chain.slice(1).forEach((point, index) => lines.push([chain[index], point]));
    return lines;
  }
  PAIRS.forEach((pair) => {
    const right = points[`${pair.id}D`];
    const left = points[`${pair.id}E`];
    if (right && left) {
      lines.push([right, left]);
    }
  });
  return lines;
}

// Posição horizontal do fio de prumo (referência vertical), em % da foto.
export function plumbX(viewId, points = {}) {
  if (viewInfo(viewId).kind === "side") {
    return points.tornozelo ? points.tornozelo.x : null;
  }
  const right = points.tornozeloD;
  const left = points.tornozeloE;
  return right && left ? (right.x + left.x) / 2 : null;
}

const round = (value) => Math.round(value * 10) / 10;
const degrees = (radians) => (radians * 180) / Math.PI;
const LEVEL_TOLERANCE = 0.5;

// aspect = largura / altura da foto, para os ângulos saírem em proporção real.
export function computeMetrics(viewId, points = {}, aspect = 1) {
  const view = viewInfo(viewId);
  const ratio = Number(aspect) > 0 ? Number(aspect) : 1;
  const px = (point) => point.x * ratio;
  const metrics = [];
  const fromVertical = (bottom, top) => degrees(Math.atan2(px(top) - px(bottom), bottom.y - top.y));

  if (view.kind === "side") {
    // Positivo = para a frente do corpo. No perfil direito a frente fica à direita da foto.
    const forward = view.id === "perfilD" ? 1 : -1;
    const lean = (id, label, lowerId, upperId) => {
      if (!points[lowerId] || !points[upperId]) {
        return;
      }
      const value = fromVertical(points[lowerId], points[upperId]) * forward;
      const direction = Math.abs(value) < LEVEL_TOLERANCE ? "alinhado" : value > 0 ? "para a frente" : "para trás";
      metrics.push({ id, label, value: round(Math.abs(value)), direction });
    };
    lean("cabecaFrente", "Posição da cabeça", "ombro", "orelha");
    lean("tronco", "Inclinação do tronco", "quadril", "ombro");
    const { quadril, joelho, tornozelo } = points;
    if (quadril && joelho && tornozelo && tornozelo.y !== quadril.y) {
      const t = (joelho.y - quadril.y) / (tornozelo.y - quadril.y);
      const offset = (joelho.x - (quadril.x + t * (tornozelo.x - quadril.x))) * forward;
      const bend = Math.abs(180 - angleAt(quadril, joelho, tornozelo, ratio));
      const direction = bend < LEVEL_TOLERANCE ? "alinhado" : offset > 0 ? "em flexão" : "em hiperextensão";
      metrics.push({ id: "joelhoPerfil", label: "Joelho", value: round(bend), direction });
    }
    return metrics;
  }

  PAIRS.forEach((pair) => {
    const right = points[`${pair.id}D`];
    const left = points[`${pair.id}E`];
    if (!right || !left) {
      return;
    }
    const value = degrees(Math.atan2(Math.abs(right.y - left.y), Math.abs(px(right) - px(left))));
    const direction = value < LEVEL_TOLERANCE
      ? "nivelado"
      : right.y < left.y ? "direito mais alto" : "esquerdo mais alto";
    metrics.push({ id: pair.metric, label: pair.metricLabel, value: round(value), direction });
  });

  const { ombroD, ombroE, tornozeloD, tornozeloE } = points;
  if (ombroD && ombroE && tornozeloD && tornozeloE) {
    const middle = (first, second) => ({ x: (first.x + second.x) / 2, y: (first.y + second.y) / 2 });
    const value = fromVertical(middle(tornozeloD, tornozeloE), middle(ombroD, ombroE));
    const toImageRight = view.kind === "front" ? "esquerda" : "direita";
    const toImageLeft = view.kind === "front" ? "direita" : "esquerda";
    const direction = Math.abs(value) < LEVEL_TOLERANCE
      ? "alinhado"
      : `para a ${value > 0 ? toImageRight : toImageLeft}`;
    metrics.push({ id: "desvioTronco", label: "Desvio do tronco", value: round(Math.abs(value)), direction });
  }
  return metrics;
}

function angleAt(first, vertex, last, ratio) {
  const ax = (first.x - vertex.x) * ratio;
  const ay = first.y - vertex.y;
  const bx = (last.x - vertex.x) * ratio;
  const by = last.y - vertex.y;
  const size = Math.hypot(ax, ay) * Math.hypot(bx, by);
  if (!size) {
    return 180;
  }
  return degrees(Math.acos(Math.min(1, Math.max(-1, (ax * bx + ay * by) / size))));
}

export function formatDegrees(value) {
  return `${String(value).replace(".", ",")}°`;
}

export function assessmentViews(assessment) {
  return POSTURE_VIEWS.filter((view) => assessment?.views?.[view.id]);
}

export function assessmentMetrics(assessment) {
  return assessmentViews(assessment).flatMap((view) => {
    const data = assessment.views[view.id];
    return computeMetrics(view.id, data.points, data.aspect).map((metric) => ({
      ...metric,
      key: `${view.id}:${metric.id}`,
      view: view.label
    }));
  });
}

export function sortAssessments(items) {
  const stamp = (item) => item?.createdAt?.seconds || 0;
  return [...items].sort(
    (first, second) => String(second.date).localeCompare(String(first.date)) || stamp(second) - stamp(first)
  );
}

// Uma série por medida e vista, da análise mais antiga para a mais nova.
export function postureSeries(assessments) {
  const series = new Map();
  sortAssessments(assessments).reverse().forEach((assessment) => {
    assessmentMetrics(assessment).forEach((metric) => {
      const current = series.get(metric.key) || { key: metric.key, label: `${metric.label} · ${metric.view}`, points: [] };
      current.points.push({ date: assessment.date, value: metric.value, direction: metric.direction });
      series.set(metric.key, current);
    });
  });
  return [...series.values()];
}
