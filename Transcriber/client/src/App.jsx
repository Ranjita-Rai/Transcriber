import React, { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import { 
  Upload, 
  Download, 
  AlertCircle, 
  CheckCircle2, 
  History as HistoryIcon,
  Trash2,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const API_URL = 'http://localhost:5000';

function App() {
  const [file, setFile] = useState(null);
  const [transcription, setTranscription] = useState('');
  const [segments, setSegments] = useState([]);
  const [showTimestamps, setShowTimestamps] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [history, setHistory] = useState([]);
  const [showHistory, setShowHistory] = useState(false);
  const fileInputRef = useRef(null);

  // Load history from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem('transcription_history');
      if (saved) setHistory(JSON.parse(saved));
    } catch (e) {
      console.error("Failed to load history", e);
    }
  }, []);

  const saveToHistory = (text, fileName, segments = []) => {
    const newItem = {
      id: Date.now(),
      fileName,
      text,
      segments,
      date: new Date().toLocaleString(),
    };
    const updated = [newItem, ...history].slice(0, 10);
    setHistory(updated);
    localStorage.setItem('transcription_history', JSON.stringify(updated));
  };

  const handleFileChange = (e) => {
    const selected = e.target.files[0];
    if (selected) {
      setFile(selected);
      setError(null);
    }
  };

  const handleUpload = async () => {
    if (!file) return;

    setLoading(true);
    setError(null);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await axios.post(`${API_URL}/transcribe`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      const text = response.data.text;
      const segments = response.data.segments || [];
      setTranscription(text);
      setSegments(segments);
      saveToHistory(text, file.name, segments);
    } catch (err) {
      console.error(err);
      const errorMsg = err.response?.data?.error || 'Failed to connect to the server. Make sure the backend is running and the OpenAI API key is set.';
      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  const downloadTranscript = () => {
    const element = document.createElement('a');
    const fileBlob = new Blob([transcription], { type: 'text/plain' });
    element.href = URL.createObjectURL(fileBlob);
    element.download = `transcript-${Date.now()}.txt`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  const clearHistory = () => {
    if (window.confirm("Are you sure you want to clear all history?")) {
      setHistory([]);
      localStorage.removeItem('transcription_history');
    }
  };

  return (
    <div className="app-container">
      <div className="glass-card">
        <header>
          <h1>AudioTranscribe</h1>
          <p className="subtitle">Premium AI-powered audio and video transcription.</p>
        </header>

        {error && (
          <motion.div 
            initial={{ opacity: 0, x: -20 }} 
            animate={{ opacity: 1, x: 0 }}
            className="error-toast"
          >
            <AlertCircle size={20} />
            <span>{error}</span>
          </motion.div>
        )}

        <div className="content-area">
          {!transcription && !loading && (
            <motion.div 
              className="upload-zone"
              onClick={() => fileInputRef.current.click()}
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.98 }}
            >
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileChange} 
                hidden 
                accept="audio/*,video/*"
              />
              <div style={{ marginBottom: '1rem', display: 'flex', justifyContent: 'center' }}>
                {file ? <CheckCircle2 size={48} color="#6366f1" /> : <Upload size={48} color="#94a3b8" />}
              </div>
              <h3>{file ? file.name : "Click to upload or drag & drop"}</h3>
              <p style={{ fontSize: '0.9rem', color: '#64748b', marginTop: '0.5rem' }}>
                Supports MP3, WAV, M4A, MP4, etc.
              </p>
            </motion.div>
          )}

          {file && !transcription && !loading && (
            <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
              <button className="btn" onClick={handleUpload}>
                <Upload size={18} />
                Start Transcription
              </button>
              <button 
                className="btn btn-secondary" 
                style={{ marginLeft: '0.5rem' }}
                onClick={() => { setFile(null); setError(null); }}
              >
                Cancel
              </button>
            </div>
          )}

          {loading && (
            <div className="loader">
              <div className="spinner"></div>
              <p>AI is processing your file... This usually takes ~10-30 seconds.</p>
            </div>
          )}

          <AnimatePresence>
            {transcription && (
              <motion.div 
                initial={{ opacity: 0, y: 20 }} 
                animate={{ opacity: 1, y: 0 }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                  <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                    <input 
                      type="checkbox" 
                      checked={showTimestamps} 
                      onChange={(e) => setShowTimestamps(e.target.checked)} 
                      disabled={!segments.length}
                    />
                    Show Timestamps
                  </label>
                </div>
                {showTimestamps && segments.length > 0 ? (
                  <div className="segments-container" style={{ maxHeight: '300px', overflowY: 'auto', background: 'rgba(0,0,0,0.2)', padding: '1rem', borderRadius: '12px', marginBottom: '1.5rem', border: '1px solid var(--border)' }}>
                    {segments.map((seg, idx) => (
                      <div key={idx} style={{ marginBottom: '0.5rem', fontSize: '0.9rem' }}>
                        <span style={{ color: 'var(--primary)', fontWeight: 600, marginRight: '0.75rem' }}>
                          [{Math.floor(seg.start)}s - {Math.floor(seg.end)}s]
                        </span>
                        {seg.text}
                      </div>
                    ))}
                  </div>
                ) : (
                  <textarea 
                    value={transcription} 
                    onChange={(e) => setTranscription(e.target.value)}
                    placeholder="Transcription will appear here..."
                  />
                )}
                <div className="actions">
                  <button className="btn btn-secondary" onClick={() => { setTranscription(''); setFile(null); setSegments([]); }}>
                    <Upload size={18} />
                    New Upload
                  </button>
                  <button className="btn" onClick={downloadTranscript}>
                    <Download size={18} />
                    Download .txt
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <footer style={{ marginTop: '3rem', borderTop: '1px solid var(--border)', paddingTop: '1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <button className="btn btn-secondary" onClick={() => setShowHistory(!showHistory)}>
                <HistoryIcon size={18} />
                {showHistory ? 'Hide History' : 'View History'}
              </button>
              {history.length > 0 && showHistory && (
                <button className="btn btn-secondary" style={{ color: '#f87171' }} onClick={clearHistory}>
                  <Trash2 size={18} />
                  Clear All
                </button>
              )}
            </div>

            {showHistory && (
              <motion.div 
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                style={{ marginTop: '1.5rem', overflow: 'hidden' }}
              >
                {history.length === 0 ? (
                  <p style={{ textAlign: 'center', color: '#64748b' }}>No history yet.</p>
                ) : (
                  history.map((item) => (
                    <div key={item.id} className="history-item">
                      <div style={{ flex: 1, marginRight: '1rem' }}>
                        <div style={{ fontWeight: 600, fontSize: '0.9rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '300px' }}>
                          {item.fileName}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{item.date}</div>
                      </div>
                      <button 
                        className="btn btn-secondary" 
                        style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}
                        onClick={() => { 
                          setTranscription(item.text); 
                          setSegments(item.segments || []);
                          setShowHistory(false); 
                        }}
                      >
                        Restore
                      </button>
                    </div>
                  ))
                )}
              </motion.div>
            )}
          </footer>
        </div>
      </div>
    </div>
  );
}

export default App;
