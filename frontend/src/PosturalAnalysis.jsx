import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import ModalClose from "./ModalClose";
import usePressLoupe from "./usePressLoupe.jsx";
import { compressImageFile } from "./imageFile";
import { formatDatePt } from "./evolutionStory";
import {
  POSTURE_FINDINGS,
  POSTURE_VIEWS,
  assessmentMetrics,
  assessmentViews,
  formatDegrees,
  landmarkHint,
  plumbX,
  viewLandmarks,
  viewLines
} from "./posture";

const MAX_PHOTO_CHARS = 900000;

function Modal({ title, subtitle, onClose, children, footer, wide = false }) {
  return createPortal(
    <div
      className="posture-backdrop"
      onPointerDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section className={wide ? "posture-modal is-wide" : "posture-modal"} role="dialog" aria-modal="true" aria-label={title}>
        <header className="posture-modal-header">
          <div>
            <h4>{title}</h4>
            {subtitle ? <p>{subtitle}</p> : null}
          </div>
          <ModalClose onClick={onClose} />
        </header>
        <div className="posture-modal-body">{children}</div>
        {footer ? <footer className="posture-modal-footer">{footer}</footer> : null}
      </section>
    </div>,
    document.body
  );
}

function Overlay({ viewId, points, grid = false }) {
  const plumb = plumbX(viewId, points);
  return (
    <>
      {grid ? <span className="posture-grid" aria-hidden="true" /> : null}
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="posture-lines" aria-hidden="true">
        {plumb !== null ? <line className="is-plumb" x1={plumb} y1="0" x2={plumb} y2="100" /> : null}
        {viewLines(viewId, points).map(([first, second], index) => (
          <line key={index} x1={first.x} y1={first.y} x2={second.x} y2={second.y} />
        ))}
      </svg>
      {Object.entries(points).map(([id, point]) => (
        <span key={id} className="posture-dot" style={{ left: `${point.x}%`, top: `${point.y}%` }} />
      ))}
    </>
  );
}

function PosturePhoto({ viewId, src, points, grid }) {
  return (
    <div className="posture-photo">
      {src ? <img src={src} alt="Foto da análise postural" /> : <p className="muted-text">Carregando foto...</p>}
      {src ? <Overlay viewId={viewId} points={points} grid={grid} /> : null}
    </div>
  );
}

function MarkingStage({ viewId, src, points, landmark, onPoint }) {
  const loupe = usePressLoupe({
    enabled: Boolean(landmark),
    onRelease: (point) => onPoint({ x: Math.round(point.x * 100) / 100, y: Math.round(point.y * 100) / 100 })
  });
  return (
    <div {...loupe.canvasProps} className="posture-photo is-marking">
      <img ref={loupe.imageRef} draggable={false} src={src} alt="Foto para marcar os pontos" />
      <Overlay viewId={viewId} points={points} />
      {loupe.press ? loupe.renderLoupe({ label: landmark?.label || "", markerClassName: "photo-press-marker" }) : null}
    </div>
  );
}

// Gira a foto e amplia o suficiente para não sobrar canto vazio.
async function rotateImage(src, angle) {
  const image = await new Promise((resolve, reject) => {
    const element = new Image();
    element.onload = () => resolve(element);
    element.onerror = reject;
    element.src = src;
  });
  const radians = (angle * Math.PI) / 180;
  const sin = Math.abs(Math.sin(radians));
  const cos = Math.abs(Math.cos(radians));
  const scale = Math.max(cos + (image.height / image.width) * sin, cos + (image.width / image.height) * sin);
  const canvas = document.createElement("canvas");
  canvas.width = image.width;
  canvas.height = image.height;
  const ctx = canvas.getContext("2d");
  ctx.translate(image.width / 2, image.height / 2);
  ctx.rotate(radians);
  ctx.scale(scale, scale);
  ctx.drawImage(image, -image.width / 2, -image.height / 2);
  return canvas.toDataURL("image/jpeg", 0.85);
}

async function readPhoto(file) {
  let dataUrl = await compressImageFile(file);
  if (dataUrl.length > MAX_PHOTO_CHARS) {
    dataUrl = await compressImageFile(file, 960, 0.72);
  }
  const image = await new Promise((resolve, reject) => {
    const element = new Image();
    element.onload = () => resolve(element);
    element.onerror = reject;
    element.src = dataUrl;
  });
  return { imageDataUrl: dataUrl, aspect: Math.round((image.width / image.height) * 10000) / 10000 };
}

export function buildPostureDraft(assessment, photoById, date) {
  if (!assessment) {
    return { date, views: {}, findings: [], observations: "" };
  }
  const views = {};
  Object.entries(assessment.views || {}).forEach(([viewId, view]) => {
    views[viewId] = { ...view, imageDataUrl: view.imageDataUrl || photoById.get(view.photoId) || "" };
  });
  return {
    date: assessment.date,
    views,
    findings: assessment.findings || [],
    observations: assessment.observations || ""
  };
}

export function PostureEditor({ clientName, initial, title, consentText, saving, error, closeRef, onClose, onSave }) {
  const [draft, setDraft] = useState(initial);
  const [viewId, setViewId] = useState(() => POSTURE_VIEWS.find((view) => initial.views[view.id])?.id || "frente");
  const [current, setCurrent] = useState("");
  const [straighten, setStraighten] = useState(null);
  const [message, setMessage] = useState("");
  const dirty = JSON.stringify(draft) !== JSON.stringify(initial);

  const requestClose = () => {
    if (!dirty || window.confirm("Descartar esta análise postural?")) {
      onClose();
    }
  };
  if (closeRef) {
    closeRef.current = requestClose;
  }

  const view = draft.views[viewId];
  const landmarks = viewLandmarks(viewId);
  const landmark = landmarks.find((item) => item.id === current) ||
    (current === "" ? landmarks.find((item) => !view?.points[item.id]) : null) || null;

  const setView = (patch) => setDraft((previous) => ({
    ...previous,
    views: { ...previous.views, [viewId]: { ...previous.views[viewId], ...patch } }
  }));

  const selectView = (id) => {
    setViewId(id);
    setCurrent("");
    setStraighten(null);
    setMessage("");
  };

  const handleFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) {
      return;
    }
    setMessage("");
    try {
      const photo = await readPhoto(file);
      setView({ ...photo, points: {}, changedPhoto: true });
      setCurrent("");
      setStraighten(0);
    } catch {
      setMessage("Não foi possível carregar a foto. Tente outra imagem.");
    }
  };

  const applyStraighten = async () => {
    if (straighten) {
      const imageDataUrl = await rotateImage(view.imageDataUrl, straighten);
      setView({ imageDataUrl, points: {}, changedPhoto: true });
    }
    setStraighten(null);
  };

  const placePoint = (point) => {
    if (!landmark) {
      return;
    }
    const points = { ...view.points, [landmark.id]: point };
    setView({ points });
    const index = landmarks.findIndex((item) => item.id === landmark.id);
    const next = [...landmarks.slice(index + 1), ...landmarks.slice(0, index)].find((item) => !points[item.id]);
    setCurrent(next ? next.id : "done");
  };

  const skip = () => {
    const index = landmarks.findIndex((item) => item.id === landmark?.id);
    const next = landmarks.slice(index + 1).find((item) => !view.points[item.id]);
    setCurrent(next ? next.id : "done");
  };

  const removePoint = () => {
    const target = view.points[current] ? current : Object.keys(view.points).at(-1);
    if (!target) {
      return;
    }
    const points = { ...view.points };
    delete points[target];
    setView({ points });
    setCurrent(target);
  };

  const removeView = () => {
    if (!window.confirm("Remover a foto e os pontos desta vista?")) {
      return;
    }
    setDraft((previous) => {
      const views = { ...previous.views };
      delete views[viewId];
      return { ...previous, views };
    });
    setCurrent("");
    setStraighten(null);
  };

  const toggleFinding = (finding) => setDraft((previous) => ({
    ...previous,
    findings: previous.findings.includes(finding)
      ? previous.findings.filter((item) => item !== finding)
      : [...previous.findings, finding]
  }));

  const save = () => {
    if (!Object.keys(draft.views).length) {
      setMessage("Adicione pelo menos uma foto.");
      return;
    }
    if (!draft.date) {
      setMessage("Informe a data.");
      return;
    }
    onSave(draft);
  };

  const metrics = assessmentMetrics(draft);

  return (
    <Modal
      title={title}
      subtitle={`${clientName} · as fotos ficam só no prontuário`}
      onClose={requestClose}
      footer={(
        <>
          {message || error ? <p className="error-text">{message || error}</p> : null}
          <button type="button" className="secondary-btn" onClick={requestClose}>Cancelar</button>
          <button type="button" className="primary-btn" onClick={save} disabled={saving || straighten !== null}>
            {saving ? "Salvando..." : "Salvar análise"}
          </button>
        </>
      )}
    >
      {consentText ? <p className="muted-text">{consentText}</p> : null}
      <div className="posture-chips" role="tablist" aria-label="Vista">
        {POSTURE_VIEWS.map((option) => (
          <button
            key={option.id}
            type="button"
            role="tab"
            aria-selected={viewId === option.id}
            className={viewId === option.id ? "is-selected" : ""}
            onClick={() => selectView(option.id)}
          >
            {option.label}{draft.views[option.id] ? " ✓" : ""}
          </button>
        ))}
      </div>

      {!view ? (
        <label className="posture-drop">
          <input type="file" accept="image/*" onChange={handleFile} />
          <strong>Tirar ou escolher foto</strong>
          <span>Corpo inteiro, celular na altura do quadril, a uns 2,5 m, pés alinhados.</span>
        </label>
      ) : straighten !== null ? (
        <>
          <p>Se a foto saiu torta, gire até uma linha reta da parede ou do chão acompanhar a grade.</p>
          <div className="posture-photo">
            <img src={view.imageDataUrl} alt="Foto para endireitar" style={{ transform: `rotate(${straighten}deg)` }} />
            <span className="posture-grid" aria-hidden="true" />
          </div>
          <input
            type="range"
            min="-10"
            max="10"
            step="0.5"
            value={straighten}
            aria-label="Girar foto"
            onChange={(event) => setStraighten(Number(event.target.value))}
          />
          <button type="button" className="primary-btn" onClick={applyStraighten}>Continuar para marcar os pontos</button>
        </>
      ) : (
        <>
          <p className="posture-instruction" role="status">
            {landmark
              ? <>Toque em: <strong>{landmark.label}</strong>{landmark.side ? ` (${landmarkHint(viewId, landmark)})` : ""}</>
              : "Pontos marcados. Toque no nome de um ponto para ajustar."}
          </p>
          <MarkingStage viewId={viewId} src={view.imageDataUrl} points={view.points} landmark={landmark} onPoint={placePoint} />
          <div className="posture-tools">
            <button type="button" className="secondary-btn" onClick={skip} disabled={!landmark}>Pular ponto</button>
            <button type="button" className="secondary-btn" onClick={removePoint} disabled={!Object.keys(view.points).length}>Desfazer</button>
            <label className="secondary-btn posture-replace">
              Trocar foto
              <input type="file" accept="image/*" onChange={handleFile} />
            </label>
            <button type="button" className="link-btn is-danger" onClick={removeView}>Remover vista</button>
          </div>
          <div className="posture-chips">
            {landmarks.map((item) => (
              <button
                key={item.id}
                type="button"
                className={landmark?.id === item.id ? "is-selected" : view.points[item.id] ? "is-done" : ""}
                onClick={() => setCurrent(item.id)}
              >
                {item.label}{view.points[item.id] ? " ✓" : ""}
              </button>
            ))}
          </div>
        </>
      )}

      <h5>Medidas</h5>
      <MetricTable metrics={metrics} />
      <h5>Achados</h5>
      <div className="posture-chips">
        {[...new Set([...POSTURE_FINDINGS, ...draft.findings])].map((finding) => (
          <button
            key={finding}
            type="button"
            aria-pressed={draft.findings.includes(finding)}
            className={draft.findings.includes(finding) ? "is-selected" : ""}
            onClick={() => toggleFinding(finding)}
          >
            {finding}
          </button>
        ))}
      </div>
      <label className="posture-field">
        Observações
        <textarea
          rows={3}
          value={draft.observations}
          onChange={(event) => setDraft((previous) => ({ ...previous, observations: event.target.value }))}
        />
      </label>
      <label className="posture-field">
        Data
        <input
          type="date"
          value={draft.date}
          onChange={(event) => setDraft((previous) => ({ ...previous, date: event.target.value }))}
        />
      </label>
    </Modal>
  );
}

function MetricTable({ metrics, previous = null }) {
  if (!metrics.length) {
    return <p className="muted-text">As medidas aparecem quando os dois pontos de cada par são marcados.</p>;
  }
  const before = new Map((previous || []).map((metric) => [metric.key, metric]));
  return (
    <ul className="posture-metrics">
      {metrics.map((metric) => {
        const old = before.get(metric.key);
        return (
          <li key={metric.key}>
            <span>{metric.label}<small>{metric.view}</small></span>
            <strong>
              {formatDegrees(metric.value)}
              <small>{metric.direction}</small>
              {old ? <small>antes: {formatDegrees(old.value)}, {old.direction}</small> : null}
            </strong>
          </li>
        );
      })}
    </ul>
  );
}

function AssessmentPhotos({ assessment, photoById }) {
  return (
    <div className="posture-photos">
      {assessmentViews(assessment).map((view) => {
        const data = assessment.views[view.id];
        return (
          <figure key={view.id}>
            <PosturePhoto viewId={view.id} src={data.imageDataUrl || photoById.get(data.photoId)} points={data.points} />
            <figcaption>{view.label}</figcaption>
          </figure>
        );
      })}
    </div>
  );
}

export function PostureCard({ assessment, photoById, origin, badge, onOpen, children }) {
  return (
    <article className="posture-card">
      <button type="button" className="posture-card-main" onClick={onOpen}>
        <span className="posture-thumbs">
          {assessmentViews(assessment).map((view) => {
            const data = assessment.views[view.id];
            const src = data.imageDataUrl || photoById.get(data.photoId);
            return src ? <img key={view.id} src={src} alt={view.label} /> : null;
          })}
        </span>
        <span className="posture-card-copy">
          <strong>{formatDatePt(assessment.date)}{badge ? <em>{badge}</em> : null}</strong>
          <span>{origin}</span>
          <span>{assessment.findings?.length ? assessment.findings.join(", ") : "Sem achados marcados"}</span>
        </span>
      </button>
      {children}
    </article>
  );
}

// Histórico na ficha: reúne as análises da própria ficha e as das sessões.
export function PostureHistory({ assessments, photoById, originLabel, onNew, onOpen, onCompare }) {
  return (
    <section className="posture-section">
      <header>
        <h3>Análise postural</h3>
        <div>
          {assessments.length >= 2 ? (
            <button type="button" className="secondary-btn" onClick={onCompare}>Comparar</button>
          ) : null}
          <button type="button" className="primary-btn" onClick={onNew}>Nova análise</button>
        </div>
      </header>
      {assessments.length === 0 ? (
        <p className="muted-text">Nenhuma análise ainda.</p>
      ) : (
        <div className="posture-list">
          {assessments.map((assessment, index) => (
            <PostureCard
              key={assessment.id}
              assessment={assessment}
              photoById={photoById}
              origin={originLabel(assessment)}
              badge={assessments.length > 1 && index === assessments.length - 1 ? "Inicial" : ""}
              onOpen={() => onOpen(assessment)}
            />
          ))}
        </div>
      )}
    </section>
  );
}

export function PostureDetail({ assessment, previous, photoById, origin, onClose, onEdit, onDelete, onPdf }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const ready = assessmentViews(assessment).every((view) => photoById.get(assessment.views[view.id].photoId));

  const pdf = async () => {
    setBusy(true);
    setError("");
    try {
      await onPdf();
    } catch {
      setError("Não foi possível gerar o PDF. Tente novamente.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      title={`Análise de ${formatDatePt(assessment.date)}`}
      subtitle={origin}
      onClose={onClose}
      footer={(
        <>
          {error ? <p className="error-text">{error}</p> : null}
          <button type="button" className="link-btn is-danger" onClick={onDelete}>Excluir</button>
          <button type="button" className="secondary-btn" onClick={onEdit} disabled={!ready}>Editar</button>
          <button type="button" className="primary-btn" onClick={pdf} disabled={!ready || busy}>
            {busy ? "Gerando..." : "Relatório em PDF"}
          </button>
        </>
      )}
    >
      <AssessmentPhotos assessment={assessment} photoById={photoById} />
      <h5>Medidas</h5>
      <MetricTable metrics={assessmentMetrics(assessment)} previous={previous ? assessmentMetrics(previous) : null} />
      <h5>Achados</h5>
      <p>{assessment.findings?.length ? assessment.findings.join(", ") : "Nenhum achado marcado."}</p>
      {assessment.observations ? (
        <>
          <h5>Observações</h5>
          <p>{assessment.observations}</p>
        </>
      ) : null}
    </Modal>
  );
}

export function PostureCompare({ assessments, photoById, originLabel, onClose }) {
  const [beforeId, setBeforeId] = useState(assessments.at(-1)?.id);
  const [afterId, setAfterId] = useState(assessments[0]?.id);
  const before = assessments.find((item) => item.id === beforeId) || assessments.at(-1);
  const after = assessments.find((item) => item.id === afterId) || assessments[0];
  const options = useMemo(
    () => assessments.map((item) => (
      <option key={item.id} value={item.id}>{formatDatePt(item.date)} · {originLabel(item)}</option>
    )),
    [assessments, originLabel]
  );
  if (!before || !after) {
    return null;
  }
  return (
    <Modal title="Comparar análises" onClose={onClose} wide>
      <div className="posture-compare">
        {[["Antes", before, setBeforeId], ["Depois", after, setAfterId]].map(([label, item, set]) => (
          <div key={label}>
            <label className="posture-field">
              {label}
              <select value={item.id} onChange={(event) => set(event.target.value)}>{options}</select>
            </label>
            <AssessmentPhotos assessment={item} photoById={photoById} />
          </div>
        ))}
      </div>
      <h5>Medidas de {formatDatePt(after.date)}</h5>
      <MetricTable metrics={assessmentMetrics(after)} previous={assessmentMetrics(before)} />
    </Modal>
  );
}
