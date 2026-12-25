import SarvamDemo from "./App";

export default function DemoLanding() {
  return (
    <div className="sarvam-demo-root">
      <section className="sarvam-film" id="film" aria-label="GODFIN × Sarvam film">
        <div className="shell sarvam-film-inner">
          <div className="sarvam-film-head">
            <p className="eyebrow">GODFIN × SARVAM · THE FILM</p>
            <span className="sarvam-film-meta">50 seconds · English captions</span>
          </div>
          <div className="sarvam-film-frame">
            <video
              controls
              playsInline
              preload="metadata"
              poster="/video/godfin-sarvam-film.poster.webp"
              width={1280}
              height={720}
              aria-label="GODFIN × Sarvam film"
            >
              <source src="/video/godfin-sarvam-film.mp4" type="video/mp4" />
              <source src="/video/godfin-sarvam-film.webm" type="video/webm" />
              <track
                default
                kind="captions"
                label="English"
                src="/video/godfin-sarvam-film.en.vtt"
                srcLang="en"
              />
              <a href="/video/godfin-sarvam-film.mp4">Watch the GODFIN × Sarvam film</a>
            </video>
          </div>
          <div className="sarvam-film-actions">
            <a className="sarvam-film-cta" href="/sarvam-integration">
              Try the app <span aria-hidden="true">→</span>
            </a>
            <a
              className="sarvam-film-repo"
              href="https://github.com/oculusrex14/godfin-sarvam"
              target="_blank"
              rel="noreferrer"
            >
              GitHub repository <span aria-hidden="true">↗</span>
            </a>
          </div>
        </div>
      </section>
      <SarvamDemo />
    </div>
  );
}
