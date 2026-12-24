import assert from "node:assert/strict";
import { test } from "node:test";
import { computeMetrics, postureSeries } from "./posture.js";

const find = (list, id) => list.find((item) => item.id === id);

test("ombro direito mais alto, respeitando a proporção da foto", () => {
  // foto 1000 x 2000: 200 px na horizontal e 200*tan(5°) px na vertical
  const rise = (200 * Math.tan((5 * Math.PI) / 180)) / 20;
  const points = { ombroD: { x: 40, y: 30 - rise }, ombroE: { x: 60, y: 30 } };
  const metric = find(computeMetrics("frente", points, 0.5), "ombros");
  assert.equal(metric.value, 5);
  assert.equal(metric.direction, "direito mais alto");
});

test("ponto não marcado não gera medida", () => {
  assert.deepEqual(computeMetrics("frente", { ombroD: { x: 40, y: 30 } }, 1), []);
});

test("cabeça para a frente nos dois perfis", () => {
  const right = computeMetrics("perfilD", { orelha: { x: 60, y: 20 }, ombro: { x: 50, y: 30 } }, 1);
  const left = computeMetrics("perfilE", { orelha: { x: 40, y: 20 }, ombro: { x: 50, y: 30 } }, 1);
  assert.equal(find(right, "cabecaFrente").direction, "para a frente");
  assert.equal(find(right, "cabecaFrente").value, 45);
  assert.equal(find(left, "cabecaFrente").direction, "para a frente");
});

test("desvio do tronco usa o lado da cliente, de frente e de costas", () => {
  const points = {
    ombroD: { x: 45, y: 20 }, ombroE: { x: 65, y: 20 },
    tornozeloD: { x: 40, y: 90 }, tornozeloE: { x: 60, y: 90 }
  };
  assert.equal(find(computeMetrics("frente", points, 1), "desvioTronco").direction, "para a esquerda");
  assert.equal(find(computeMetrics("costas", points, 1), "desvioTronco").direction, "para a direita");
});

test("série vai da análise mais antiga para a mais nova", () => {
  const make = (date, y) => ({ date, views: { frente: { aspect: 1, points: { ombroD: { x: 40, y }, ombroE: { x: 60, y: 30 } } } } });
  const [series] = postureSeries([make("2026-02-01", 30), make("2026-01-01", 28)]);
  assert.deepEqual(series.points.map((point) => point.date), ["2026-01-01", "2026-02-01"]);
});
