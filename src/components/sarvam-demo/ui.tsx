/* eslint-disable @typescript-eslint/ban-ts-comment */
// @ts-nocheck
"use client";

import { useEffect, useId, useRef, useState } from "react";
import { LANGUAGES } from "./lib/format";

const ICONS = {
  wallet: "M3 7h15a3 3 0 0 1 3 3v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a3 3 0 0 1 3-3h11",
  file: "M6 2h8l4 4v16H6zM14 2v5h5M9 12h6M9 16h6",
  users: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75",
  mic: "M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3zM19 10v2a7 7 0 0 1-14 0v-2M12 19v3M8 22h8",
  volume: "M11 5 6 9H2v6h4l5 4zM15.54 8.46a5 5 0 0 1 0 7.07M19.07 4.93a10 10 0 0 1 0 14.14",
  scan: "M4 7V4h3M17 4h3v3M20 17v3h-3M7 20H4v-3M7 12h10M7 9h10M7 15h10",
  plus: "M12 5v14M5 12h14",
  refresh: "M20 11a8 8 0 0 0-14.9-4M4 4v4h4M4 13a8 8 0 0 0 14.9 4M20 20v-4h-4",
  trash: "M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v5M14 11v5",
  edit: "M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4z",
  eye: "M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  check: "m5 13 4 4L19 7",
  alert: "M12 9v4M12 17h.01M10.3 3.7 2.2 18a2 2 0 0 0 1.7 3h16.2a2 2 0 0 0 1.7-3L13.7 3.7a2 2 0 0 0-3.4 0z",
  x: "M18 6 6 18M6 6l12 12",
  lock: "M6 10V8a6 6 0 0 1 12 0v2M5 10h14v11H5z",
  sparkles: "m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z",
  arrow: "M5 12h14M13 6l6 6-6 6",
  stop: "M6 6h12v12H6z",
  upload: "M12 16V4M7 9l5-5 5 5M4 20h16",
  translate: "m5 8 6 6M4 14l6-6 2-3M2 5h12M7 2h1M22 22l-5-10-5 10M14 18h6",
};

export function Icon({ name, size = 18, className = "" }) {
  return (
    <svg
      aria-hidden="true"
      className={"icon " + className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={ICONS[name] || ICONS.sparkles} />
    </svg>
  );
}

export function Modal({ eyebrow, title, onClose, children, size = "md" }) {
  const titleId = useId();
  const surfaceRef = useRef(null);
  useEffect(() => {
    surfaceRef.current?.focus();
    function onKeyDown(event) {
      if (event.key === "Escape") onClose?.();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose]);
  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose?.();
      }}
    >
      <section
        aria-labelledby={titleId}
        aria-modal="true"
        className={"modal-surface modal-" + size}
        ref={surfaceRef}
        role="dialog"
        tabIndex={-1}
      >
        <header className="modal-head">
          <div>
            {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
            <h2 id={titleId}>{title}</h2>
          </div>
          <button aria-label="Close dialog" className="icon-button" onClick={onClose} type="button">
            <Icon name="x" />
          </button>
        </header>
        {children}
      </section>
    </div>
  );
}

export function Spinner({ label = "Working…" }) {
  return (
    <span className="spinner-wrap" role="status">
      <span aria-hidden="true" className="spinner" />
      <span>{label}</span>
    </span>
  );
}

export function StatusPill({ status }) {
  const labels = {
    unpaid: "Unpaid",
    partial: "Part paid",
    overdue: "Overdue",
    paid: "Paid",
  };
  return <span className={"status-pill status-" + status}>{labels[status] || status}</span>;
}

export function LanguageSelect({ id, value, onChange, includeAuto = false }) {
  const options = includeAuto ? [["indic", "Auto-detect Indic script"], ...LANGUAGES] : LANGUAGES;
  return (
    <select id={id} value={value} onChange={(event) => onChange(event.target.value)}>
      {options.map(([code, label]) => (
        <option key={code} value={code}>
          {label}
        </option>
      ))}
    </select>
  );
}

export function Notice({ tone = "info", children }) {
  return (
    <div className={"notice notice-" + tone} role={tone === "error" ? "alert" : "note"}>
      <Icon name={tone === "error" ? "alert" : tone === "success" ? "check" : "sparkles"} size={17} />
      <div>{children}</div>
    </div>
  );
}

export function AudioPlayer({ audioBase64, audioUrl, mime = "audio/wav", autoPlay = false, playId = 0 }) {
  const audioRef = useRef(null);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);
  const source = audioUrl || (audioBase64 ? "data:" + (mime || "audio/wav") + ";base64," + audioBase64 : "");

  useEffect(() => {
    if (!autoPlay || !source) return;
    const element = audioRef.current;
    if (!element) return;
    setAutoplayBlocked(false);
    try {
      element.currentTime = 0;
      const attempt = element.play();
      if (attempt && typeof attempt.catch === "function") {
        attempt.catch(() => setAutoplayBlocked(true));
      }
    } catch {
      setAutoplayBlocked(true);
    }
  }, [autoPlay, playId, source]);

  if (!source) return null;
  return (
    <div className="audio-player-wrap">
      <audio
        className="audio-player"
        controls
        key={playId}
        onError={() => setAutoplayBlocked(true)}
        onPlay={() => setAutoplayBlocked(false)}
        preload="auto"
        ref={audioRef}
        src={source}
      >
        Your browser does not support embedded audio playback.
      </audio>
      {autoplayBlocked ? (
        <p className="form-hint audio-hint">Press play on the player to start the recording.</p>
      ) : null}
    </div>
  );
}
