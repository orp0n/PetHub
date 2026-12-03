import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getApiError } from '../api/client';
import InnerLayout from '../components/InnerLayout';
import { usePetHub } from '../context/PetHubContext';

export default function ScratchCheckPage() {
  const { toast } = usePetHub();
  const timerRef = useRef(null);

  const [imgData, setImgData] = useState(null);
  const [hot, setHot] = useState(false);
  const [analysing, setAnalysing] = useState(false);
  const [result, setResult] = useState(null);

  useEffect(() => {
    return () => clearTimeout(timerRef.current);
  }, []);

  const readFile = (f) => {
    if (!f) return;
    const r = new FileReader();
    r.onload = () => setImgData(r.result);
    r.readAsDataURL(f);
  };

  const handleSample = () => {
    const c = document.createElement('canvas');
    c.width = 420;
    c.height = 300;
    const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, 420, 300);
    g.addColorStop(0, '#F7D9C4');
    g.addColorStop(1, '#E9B49A');
    x.fillStyle = g;
    x.fillRect(0, 0, 420, 300);
    x.fillStyle = 'rgba(255,255,255,.75)';
    x.beginPath();
    x.arc(210, 120, 34, 0, 7);
    x.fill();
    x.beginPath();
    x.arc(150, 190, 18, 0, 7);
    x.fill();
    x.beginPath();
    x.arc(210, 205, 20, 0, 7);
    x.fill();
    x.beginPath();
    x.arc(268, 190, 18, 0, 7);
    x.fill();
    setImgData(c.toDataURL('image/png'));
  };

  const handleAnalyse = async () => {
    if (!imgData) {
      toast('Choose a photo first.');
      return;
    }
    setAnalysing(true);
    setResult({ pending: true, score: 0, meter: 0 });

    try {
      const res = await api.post('/care/scratch-check', { imageLength: imgData.length });
      timerRef.current = setTimeout(() => {
        setResult({ pending: false, ...res.data });
        setAnalysing(false);
      }, 900);
    } catch (err) {
      setAnalysing(false);
      setResult(null);
      toast(getApiError(err, 'Failed to analyse photo.'));
    }
  };

  return (
    <InnerLayout activeNav="care" pageClass="scratch-check-page" title="Scratch check | PetHub">
      <div className="wrap">
        <div className="pagehead">
          <div>
            <h1>Scratch check</h1>
            <p>
              Upload a clear photo of the affected skin. The AI returns a condition score from 0 to
              1.
            </p>
          </div>
          <Link className="btn btn-ghost" to="/ai-chat">
            Ask the assistant
          </Link>
        </div>

        <div className="scwrap">
          <section className="panel glass">
            <h2 className="sectitle">1. Add a photo</h2>
            <div
              className={`drop${hot ? ' hot' : ''}`}
              id="drop"
              onDragOver={(e) => {
                e.preventDefault();
                setHot(true);
              }}
              onDragEnter={(e) => {
                e.preventDefault();
                setHot(true);
              }}
              onDragLeave={(e) => {
                e.preventDefault();
                setHot(false);
              }}
              onDrop={(e) => {
                e.preventDefault();
                setHot(false);
                readFile(e.dataTransfer.files?.[0]);
              }}
            >
              {imgData ? (
                <img src={imgData} alt="Selected pet photo" />
              ) : (
                <div>
                  <label className="filelabel" htmlFor="file">
                    Choose a photo
                  </label>
                  <input
                    id="file"
                    type="file"
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={(e) => readFile(e.target.files?.[0])}
                  />
                  <p>or drop an image here · JPG or PNG</p>
                  <button
                    className="btn btn-ghost btn-sm"
                    id="sample"
                    type="button"
                    style={{ marginTop: 12 }}
                    onClick={handleSample}
                  >
                    Use a sample photo
                  </button>
                </div>
              )}
            </div>
            <button
              type="button"
              className="btn btn-primary btn-block"
              id="go"
              style={{ marginTop: 14 }}
              disabled={!imgData || analysing}
              onClick={handleAnalyse}
            >
              {analysing ? 'Analysing…' : result && !result.pending ? 'Analyse again' : 'Analyse photo'}
            </button>
            <p className="tiny muted" style={{ marginTop: 10 }}>
              The photo stays on your device. Nothing is uploaded anywhere.
            </p>
          </section>

          <section className="panel glass">
            <h2 className="sectitle">2. Result</h2>
            {!result ? (
              <div id="placeholder" className="empty" style={{ padding: '40px 10px' }}>
                <h3>No photo analysed yet</h3>
                <p>The score appears here once you upload a photo.</p>
              </div>
            ) : (
              <div id="out">
                <div className="score">
                  <b id="val">{result.score.toFixed(2)}</b>
                  <span>/ 1 condition score</span>
                </div>
                <div className="meter">
                  <i id="meter" style={{ width: `${result.meter}%` }}></i>
                </div>
                <span className={`chip ${result.bandClass || ''}`} id="band">
                  {result.band || '-'}
                </span>
                <div className="badgeRows" id="rows">
                  {(result.rows || []).map(([label, val]) => (
                    <div key={label}>
                      <span>{label}</span>
                      <b>{val}</b>
                    </div>
                  ))}
                </div>
                <p className="advice" id="advice" style={{ marginTop: 14 }}>
                  {result.advice}
                </p>
                <p className="tiny muted" style={{ marginTop: 12 }}>
                  Demo model: this is a simulated result, not a diagnosis. Always confirm with a
                  vet.
                </p>
              </div>
            )}
          </section>
        </div>
      </div>
    </InnerLayout>
  );
}
