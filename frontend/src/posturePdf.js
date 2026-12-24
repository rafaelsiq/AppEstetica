import { assessmentMetrics, assessmentViews, formatDegrees, plumbX, viewLines } from "./posture";
import { formatDatePt } from "./evolutionStory";
import { saveFile } from "./saveFile";

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });
}

// Desenha a foto com as linhas e os pontos marcados.
async function markedPhoto(viewId, view, imageDataUrl) {
  const image = await loadImage(imageDataUrl);
  const canvas = document.createElement("canvas");
  canvas.width = image.width;
  canvas.height = image.height;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(image, 0, 0);
  const x = (value) => (value / 100) * image.width;
  const y = (value) => (value / 100) * image.height;
  const unit = Math.max(image.width, image.height) / 300;
  const plumb = plumbX(viewId, view.points);
  if (plumb !== null) {
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = unit;
    ctx.setLineDash([unit * 4, unit * 3]);
    ctx.beginPath();
    ctx.moveTo(x(plumb), 0);
    ctx.lineTo(x(plumb), image.height);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.strokeStyle = "#1f4d43";
  ctx.lineWidth = unit * 1.6;
  viewLines(viewId, view.points).forEach(([first, second]) => {
    ctx.beginPath();
    ctx.moveTo(x(first.x), y(first.y));
    ctx.lineTo(x(second.x), y(second.y));
    ctx.stroke();
  });
  Object.values(view.points).forEach((point) => {
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(x(point.x), y(point.y), unit * 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });
  return { dataUrl: canvas.toDataURL("image/jpeg", 0.85), ratio: image.width / image.height };
}

export async function exportPosturePdf({ clientName, clinicName, assessment, previous, photoById }) {
  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF({ unit: "pt", format: "a4" });
  const width = pdf.internal.pageSize.getWidth();
  const height = pdf.internal.pageSize.getHeight();
  const margin = 40;
  let y = margin;
  const space = (needed) => {
    if (y + needed > height - margin) {
      pdf.addPage();
      y = margin;
    }
  };
  const text = (value, { size = 10, bold = false, gap = 6 } = {}) => {
    pdf.setFont("helvetica", bold ? "bold" : "normal");
    pdf.setFontSize(size);
    pdf.splitTextToSize(String(value), width - margin * 2).forEach((line) => {
      space(size + 4);
      pdf.text(line, margin, y + size);
      y += size + 4;
    });
    y += gap;
  };

  text("Análise postural", { size: 20, bold: true, gap: 2 });
  text(`${clinicName} · ${clientName} · ${formatDatePt(assessment.date)}`);

  const views = assessmentViews(assessment);
  const columnWidth = (width - margin * 2 - 12) / 2;
  let column = 0;
  let rowHeight = 0;
  for (const view of views) {
    const data = assessment.views[view.id];
    const image = photoById.get(data.photoId);
    if (!image) {
      continue;
    }
    const photo = await markedPhoto(view.id, data, image);
    const drawHeight = Math.min(320, columnWidth / photo.ratio);
    const drawWidth = drawHeight * photo.ratio;
    if (column === 0) {
      space(drawHeight + 26);
    }
    const x = margin + column * (columnWidth + 12);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(10);
    pdf.text(view.label, x, y + 10);
    pdf.addImage(photo.dataUrl, "JPEG", x, y + 16, drawWidth, drawHeight);
    rowHeight = Math.max(rowHeight, drawHeight + 30);
    column += 1;
    if (column === 2) {
      y += rowHeight;
      column = 0;
      rowHeight = 0;
    }
  }
  y += rowHeight;

  const before = new Map((previous ? assessmentMetrics(previous) : []).map((metric) => [metric.key, metric]));
  text("Medidas", { size: 13, bold: true });
  const metrics = assessmentMetrics(assessment);
  if (!metrics.length) {
    text("Sem pontos suficientes para calcular medidas.");
  }
  metrics.forEach((metric) => {
    const old = before.get(metric.key);
    const comparison = old ? `   (em ${formatDatePt(previous.date)}: ${formatDegrees(old.value)}, ${old.direction})` : "";
    text(`${metric.view} · ${metric.label}: ${formatDegrees(metric.value)}, ${metric.direction}${comparison}`, { gap: 0 });
  });
  y += 10;
  text("Achados", { size: 13, bold: true });
  text(assessment.findings?.length ? assessment.findings.join(", ") : "Nenhum achado marcado.");
  if (assessment.observations) {
    text("Observações", { size: 13, bold: true });
    text(assessment.observations);
  }
  text(
    "Medidas estimadas a partir de fotografia em duas dimensões, para acompanhamento da própria cliente. Não são diagnóstico.",
    { size: 8 }
  );

  const slug = String(clientName || "cliente").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-");
  await saveFile(pdf.output("blob"), `analise-postural-${slug}-${assessment.date}.pdf`, "Análise postural");
}
