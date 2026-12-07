import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import './animation-viewer.css';
import { earthGravity, gravityBounds } from '../science/basketball';

type Props = {
  title: string;
  children: ReactNode;
  gravity: number;
  onGravity: (value: number) => void;
  playing: boolean;
  onPlaying: () => void;
};

export default function AnimationViewer({ title, children, gravity, onGravity, playing, onPlaying }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const [expanded, setExpanded] = useState(false);
  const id = useId();

  useEffect(() => {
    if (!expanded) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previous; };
  }, [expanded]);

  function close() {
    setExpanded(false);
    opener.current?.focus({ preventScroll: true });
  }

  return (
    <div className="animation-viewer">
      {/* Inline graphics repeat the adjacent accessible measurements. Only the
          expanded viewer is exposed as a dialog; the opener stays accessible. */}
      <dialog ref={dialog} className="animation-dialog" aria-hidden={!expanded} aria-label={expanded ? title : undefined}
        onClose={close}>
        {expanded && <div className="viewer-heading"><h2>{title}</h2>
          <button type="button" autoFocus onClick={() => dialog.current?.close()}>Close</button></div>}
        <div className="viewer-picture">{children}</div>
        {expanded && <div className="viewer-controls">
          <div className="viewer-reading"><label htmlFor={id}>Local gravity</label>
            <output htmlFor={id}>{gravity.toFixed(2)} m/s² · {(gravity / earthGravity).toFixed(2)}× Earth</output></div>
          <input id={id} type="range" min={gravityBounds.min} max={gravityBounds.max} step=".01" value={gravity}
            onChange={event => onGravity(event.currentTarget.valueAsNumber)} />
          <div className="viewer-actions">
            <button type="button" onClick={() => onGravity(earthGravity)}>Reset to Earth</button>
            <button type="button" onClick={onPlaying}>{playing ? 'Pause' : 'Play'}</button>
          </div>
        </div>}
      </dialog>
      <button type="button" ref={opener} className="expand-animation" aria-label={`View full screen: ${title}`}
        onClick={() => { dialog.current?.showModal(); setExpanded(true); }}>View full screen</button>
    </div>
  );
}
