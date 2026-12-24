import { useCallback, useEffect, useRef, useState } from "react";

const PRESS_LOUPE_SIZE = 120;
const PRESS_LOUPE_ZOOM = 2.5;
const PRESS_LOUPE_GAP = 40;
const PRESS_LOUPE_HOLD_MS = 180;

// Segurar sobre uma imagem mostra uma lupa; o ponto é escolhido onde o dedo/mouse é solto.
// No toque, a lupa só aparece depois de um instante parado, para não travar a rolagem da página.
export default function usePressLoupe({ enabled, ignoreSelector = "button", onPressStart, onRelease }) {
  const [press, setPress] = useState(null);
  const canvasNodeRef = useRef(null);
  const imageRef = useRef(null);
  const pressRef = useRef(null);
  const scrollBlockerRef = useRef(null);

  const canvasRef = useCallback((node) => {
    if (canvasNodeRef.current && scrollBlockerRef.current) {
      canvasNodeRef.current.removeEventListener("touchmove", scrollBlockerRef.current);
    }
    canvasNodeRef.current = node;
    if (node) {
      scrollBlockerRef.current = (event) => {
        if (pressRef.current?.active) {
          event.preventDefault();
        }
      };
      node.addEventListener("touchmove", scrollBlockerRef.current, { passive: false });
    }
  }, []);

  useEffect(() => () => clearTimeout(pressRef.current?.timer), []);

  const pointFromClient = (clientX, clientY) => {
    const rect = canvasNodeRef.current.getBoundingClientRect();
    const px = Math.min(Math.max(clientX - rect.left, 0), rect.width);
    const py = Math.min(Math.max(clientY - rect.top, 0), rect.height);
    return { px, py, width: rect.width, height: rect.height, x: (px / rect.width) * 100, y: (py / rect.height) * 100 };
  };

  const cancel = () => {
    const state = pressRef.current;
    if (state) {
      clearTimeout(state.timer);
    }
    pressRef.current = null;
    setPress(null);
    return state;
  };

  const handlePointerDown = (event) => {
    if (!enabled || event.button > 0 || (ignoreSelector && event.target.closest(ignoreSelector))) {
      return;
    }
    cancel();
    const point = pointFromClient(event.clientX, event.clientY);
    const isTouch = event.pointerType === "touch";
    const state = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      active: !isTouch,
      last: point,
      timer: null
    };
    pressRef.current = state;
    onPressStart?.();
    if (isTouch) {
      state.timer = setTimeout(() => {
        state.active = true;
        setPress(state.last);
      }, PRESS_LOUPE_HOLD_MS);
    } else {
      try {
        event.currentTarget.setPointerCapture?.(event.pointerId);
      } catch {
        // Sem captura o arraste ainda funciona enquanto o ponteiro estiver sobre a imagem.
      }
      setPress(point);
    }
  };

  const handlePointerMove = (event) => {
    const state = pressRef.current;
    if (!state || state.pointerId !== event.pointerId) {
      return;
    }
    state.last = pointFromClient(event.clientX, event.clientY);
    if (state.active) {
      setPress(state.last);
    } else if (Math.hypot(event.clientX - state.startX, event.clientY - state.startY) > 10) {
      // Arrastou antes de segurar: é rolagem da página, não seleção.
      cancel();
    }
  };

  const handlePointerUp = (event) => {
    if (!pressRef.current || pressRef.current.pointerId !== event.pointerId) {
      return;
    }
    const state = cancel();
    onRelease(state.active ? state.last : pointFromClient(event.clientX, event.clientY));
  };

  const canvasProps = {
    ref: canvasRef,
    "data-press-loupe": enabled ? "true" : "false",
    onPointerDown: handlePointerDown,
    onPointerMove: handlePointerMove,
    onPointerUp: handlePointerUp,
    onPointerCancel: cancel,
    onContextMenu: (event) => {
      if (enabled) {
        event.preventDefault();
      }
    }
  };

  const renderLoupe = ({ label, markerClassName }) => {
    const image = imageRef.current;
    if (!press || !image || !image.naturalWidth) {
      return null;
    }
    // A imagem pode usar object-fit: contain, então calcula a área realmente desenhada dentro da caixa.
    const boxWidth = image.clientWidth;
    const boxHeight = image.clientHeight;
    const scale = Math.min(boxWidth / image.naturalWidth, boxHeight / image.naturalHeight);
    const drawnWidth = image.naturalWidth * scale;
    const drawnHeight = image.naturalHeight * scale;
    const offsetX = (boxWidth - drawnWidth) / 2;
    const offsetY = (boxHeight - drawnHeight) / 2;
    const size = PRESS_LOUPE_SIZE;
    const half = size / 2;

    // Prefere a lupa acima do dedo; se não couber, abaixo; senão, ao lado.
    let left = Math.min(Math.max(press.px, half), Math.max(half, press.width - half)) - half;
    let top = press.py - PRESS_LOUPE_GAP - size;
    if (top < 0) {
      top = press.py + PRESS_LOUPE_GAP;
      if (top + size > press.height) {
        top = Math.min(Math.max(press.py - half, 0), Math.max(0, press.height - size));
        left = press.px > press.width / 2
          ? Math.max(0, press.px - PRESS_LOUPE_GAP - size)
          : Math.min(Math.max(0, press.width - size), press.px + PRESS_LOUPE_GAP);
      }
    }

    return (
      <>
        <span className={markerClassName} style={{ left: `${press.x}%`, top: `${press.y}%` }} aria-hidden />
        <div className="press-loupe" style={{ left, top, width: size, height: size }} aria-hidden>
          <div
            className="press-loupe-lens"
            style={{
              backgroundImage: `url(${image.currentSrc || image.src})`,
              backgroundSize: `${drawnWidth * PRESS_LOUPE_ZOOM}px ${drawnHeight * PRESS_LOUPE_ZOOM}px`,
              backgroundPosition: `${half - (press.px - offsetX) * PRESS_LOUPE_ZOOM}px ${half - (press.py - offsetY) * PRESS_LOUPE_ZOOM}px`
            }}
          />
          {label ? <span className="press-loupe-label">{label}</span> : null}
        </div>
      </>
    );
  };

  return { press, imageRef, canvasProps, cancel, renderLoupe };
}
