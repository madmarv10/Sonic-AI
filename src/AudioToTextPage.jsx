import React, { useEffect, useRef, useState } from 'react';

// Standalone API endpoint used by Sonic AI
const API_URL = 'https://api.formatt77.com';

// Enhanced text cleaning function to fix word spacing issues
function cleanTranscriptText(text) {
  if (typeof text !== 'string') return text;

  let cleaned = text;

  cleaned = cleaned
    .replace(/\bsolet\s+s\b/g, "so let's")
    .replace(/\bofyou\b/g, 'of you')
    .replace(/\bguyright\b/g, 'guy right')
    .replace(/\binthe\b/g, 'in the')
    .replace(/\bIfyou\b/g, 'If you')
    .replace(/\bWe\s+re\b/g, "We're")
    .replace(/\bwe\s+re\b/g, "we're")
    .replace(/\bI\s+m\b/g, "I'm")
    .replace(/\bi\s+m\b/g, "i'm")
    .replace(/\bdon\s+t\b/g, "don't")
    .replace(/\bwon\s+t\b/g, "won't")
    .replace(/\bcan\s+t\b/g, "can't")
    .replace(/\bisn\s+t\b/g, "isn't")
    .replace(/\bwasn\s+t\b/g, "wasn't")
    .replace(/\bhaven\s+t\b/g, "haven't")
    .replace(/\bhasn\s+t\b/g, "hasn't")
    .replace(/\bhadn\s+t\b/g, "hadn't")
    .replace(/\bwouldn\s+t\b/g, "wouldn't")
    .replace(/\bshouldn\s+t\b/g, "shouldn't")
    .replace(/\bcouldn\s+t\b/g, "couldn't")
    .replace(/\bmightn\s+t\b/g, "mightn't")
    .replace(/\bmustn\s+t\b/g, "mustn't")
    .replace(/\bshan\s+t\b/g, "shan't")
    .replace(/\bain\s+t\b/g, "ain't")
    .replace(/\bI\s+m\b/g, "I'm")
    .replace(/\byou\s+re\b/g, "you're")
    .replace(/\bhe\s+s\b/g, "he's")
    .replace(/\bshe\s+s\b/g, "she's")
    .replace(/\bit\s+s\b/g, "it's")
    .replace(/\bwe\s+re\b/g, "we're")
    .replace(/\bthey\s+re\b/g, "they're")
    .replace(/\bI\s+ll\b/g, "I'll")
    .replace(/\byou\s+ll\b/g, "you'll")
    .replace(/\bhe\s+ll\b/g, "he'll")
    .replace(/\bshe\s+ll\b/g, "she'll")
    .replace(/\bit\s+ll\b/g, "it'll")
    .replace(/\bwe\s+ll\b/g, "we'll")
    .replace(/\bthey\s+ll\b/g, "they'll")
    .replace(/\bI\s+ve\b/g, "I've")
    .replace(/\byou\s+ve\b/g, "you've")
    .replace(/\bwe\s+ve\b/g, "we've")
    .replace(/\bthey\s+ve\b/g, "they've")
    .replace(/\bI\s+d\b/g, "I'd")
    .replace(/\byou\s+d\b/g, "you'd")
    .replace(/\bhe\s+d\b/g, "he'd")
    .replace(/\bshe\s+d\b/g, "she'd")
    .replace(/\bit\s+d\b/g, "it'd")
    .replace(/\bwe\s+d\b/g, "we'd")
    .replace(/\bthey\s+d\b/g, "they'd");

  cleaned = cleaned
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/\bthe\s*([A-Z][a-z]+)/g, 'the $1')
    .replace(/\band\s*([A-Z][a-z]+)/g, 'and $1')
    .replace(/\bor\s*([A-Z][a-z]+)/g, 'or $1')
    .replace(/\bbut\s*([A-Z][a-z]+)/g, 'but $1')
    .replace(/\bin\s*([A-Z][a-z]+)/g, 'in $1')
    .replace(/\bon\s*([A-Z][a-z]+)/g, 'on $1')
    .replace(/\bat\s*([A-Z][a-z]+)/g, 'at $1')
    .replace(/\bto\s*([A-Z][a-z]+)/g, 'to $1')
    .replace(/\bfor\s*([A-Z][a-z]+)/g, 'for $1')
    .replace(/\bwith\s*([A-Z][a-z]+)/g, 'with $1')
    .replace(/\bby\s*([A-Z][a-z]+)/g, 'by $1');

  cleaned = cleaned
    .replace(/\s+/g, ' ')
    .replace(/\s+([,.!?;:])/g, '$1')
    .replace(/([([{])/g, '$1')
    .replace(/\s+([)\]}]|[,.!?;:])/g, '$1')
    .replace(/\s*,\s*/g, ', ')
    .replace(/\s*\.\s*/g, '. ')
    .replace(/\s*!\s*/g, '! ')
    .replace(/\s*\?\s*/g, '? ')
    .replace(/\s*;\s*/g, '; ')
    .replace(/\s*:\s*/g, ': ')
    .trim();

  return cleaned;
}

export default function AudioToTextPage() {
  const [selectedFile, setSelectedFile] = useState(null);
  const [transcript, setTranscript] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState('');
  const [summary, setSummary] = useState('');
  const [isSummarizing, setIsSummarizing] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState('en');
  const [savedTranscripts, setSavedTranscripts] = useState(() => {
    try {
      const saved = localStorage.getItem('audioTranscripts');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [translatedTranscript, setTranslatedTranscript] = useState('');
  const [isTranslating, setIsTranslating] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth <= 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const languageOptions = [
    { value: 'en', text: 'English', emoji: '🇬🇧' },
    { value: 'es', text: 'Spanish', emoji: '🇪🇸' },
    { value: 'fr', text: 'French', emoji: '🇫🇷' },
    { value: 'de', text: 'German', emoji: '🇩🇪' },
    { value: 'it', text: 'Italian', emoji: '🇮🇹' },
    { value: 'pt', text: 'Portuguese', emoji: '🇵🇹' },
    { value: 'ru', text: 'Russian', emoji: '🇷🇺' },
    { value: 'ja', text: 'Japanese', emoji: '🇯🇵' },
    { value: 'ko', text: 'Korean', emoji: '🇰🇷' },
    { value: 'zh', text: 'Chinese', emoji: '🇨🇳' },
    { value: 'ar', text: 'Arabic', emoji: '🇸🇦' },
    { value: 'hi', text: 'Hindi', emoji: '🇮🇳' }
  ];

  const translateTranscript = async (text, targetLanguage) => {
    if (!text || targetLanguage === 'en') {
      setTranslatedTranscript(text);
      return;
    }
    setIsTranslating(true);
    setError('');
    try {
      const response = await fetch(`${API_URL}/api/translate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({ text, target_language: targetLanguage, source_language: 'en' })
      });
      if (response.ok) {
        const data = await response.json();
        setTranslatedTranscript(data.translated_text || text);
        if (!data.translated_text) setError('Translation failed. Please try again.');
      } else {
        setError('Translation failed. Please try again.');
        setTranslatedTranscript(text);
      }
    } catch (err) {
      setError('Translation failed. Please try again.');
      setTranslatedTranscript(text);
    } finally {
      setIsTranslating(false);
    }
  };

  const handleLanguageChange = (newLanguage) => {
    setSelectedLanguage(newLanguage);
    if (transcript) translateTranscript(transcript, newLanguage);
  };

  const handleFileChange = async (e) => {
    const file = e.target.files[0];
    if (file) {
      setSelectedFile(file);
      setTranscript('');
      setSummary('');
      setError('');
      await handleTranscribe(file);
    }
  };

  const handleDragOver = (e) => { e.preventDefault(); setIsDragOver(true); };
  const handleDragLeave = (e) => { e.preventDefault(); setIsDragOver(false); };
  const handleDrop = async (e) => {
    e.preventDefault();
    setIsDragOver(false);
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      const file = files[0];
      if (file.type.startsWith('audio/') || file.type.startsWith('video/')) {
        setSelectedFile(file);
        setTranscript('');
        setSummary('');
        setError('');
        await handleTranscribe(file);
      } else {
        setError('Please select an audio or video file');
      }
    }
  };

  const handleTranscribe = async (file = null) => {
    const fileToUse = file || selectedFile;
    if (!fileToUse) return;
    setIsProcessing(true);
    setError('');
    const formData = new FormData();
    formData.append('file', fileToUse);
    try {
      const response = await fetch(`${API_URL}/api/upload_audio`, { method: 'POST', body: formData });
      if (response.ok) {
        const data = await response.json();
        if (data.transcript) {
          const cleanedTranscript = typeof data.transcript === 'string' ? cleanTranscriptText(data.transcript) : data.transcript;
          setTranscript(cleanedTranscript);
          setTranslatedTranscript(cleanedTranscript);
          if (selectedLanguage !== 'en') translateTranscript(data.transcript, selectedLanguage);
          const newTranscript = {
            id: Date.now().toString(),
            filename: fileToUse.name,
            transcript: data.transcript,
            timestamp: Date.now(),
            preview: data.transcript.substring(0, 100) + '...'
          };
          const updatedTranscripts = [newTranscript, ...savedTranscripts];
          setSavedTranscripts(updatedTranscripts);
          localStorage.setItem('audioTranscripts', JSON.stringify(updatedTranscripts));
        } else {
          setError('No transcript received from API');
        }
      } else {
        setError('Transcription failed. Please try again.');
      }
    } catch (err) {
      setError('Network error. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleAISummarize = async () => {
    if (!transcript) { setError('No transcript available to summarize'); return; }
    setIsSummarizing(true);
    setError('');
    setSummary('');
    try {
      const response = await fetch(`${API_URL}/api/summarize`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({ text: transcript, language: selectedLanguage, max_length: 200, style: 'concise' })
      });
      if (response.ok) {
        const data = await response.json();
        if (data.summary) {
          setSummary(data.summary);
          setError('');
        } else if (data.error) {
          setError(`Summarization failed: ${data.error}`);
        } else {
          setError('Summary generated but no content received');
        }
      } else {
        const errorData = await response.json().catch(() => ({}));
        setError(`Summarization failed: ${errorData.error || `HTTP ${response.status}`}`);
      }
    } catch (err) {
      setError('Network error: Unable to connect to AI service. Please check your connection.');
    } finally {
      setIsSummarizing(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #0f1419 0%, #1a2332 100%)', color: '#ffffff', padding: 'clamp(16px, 4vw, 32px) 0', fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif' }}>
      <div style={{ maxWidth: 'clamp(320px, 95vw, 1400px)', margin: '0 auto', padding: '0 clamp(8px, 3vw, 16px)', width: '100%' }}>
        <div style={{ background: 'transparent', borderRadius: '0', boxShadow: 'none', border: 'none', padding: '0', marginBottom: '0' }}>
          <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'clamp(24px, 6vw, 48px)', padding: 'clamp(16px, 3vw, 24px) 0', borderBottom: 'none', gap: 'clamp(16px, 3vw, 24px)', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'clamp(8px, 2vw, 12px)', flex: '1', minWidth: 'clamp(200px, 50vw, 400px)' }}>
              <h1 style={{ fontSize: 'clamp(24px, 6vw, 36px)', fontWeight: '800', color: '#a259ff', textTransform: 'uppercase', letterSpacing: '-1px', margin: '0', fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif', textShadow: '0 2px 8px rgba(162, 89, 255, 0.3)', lineHeight: '1.2', transform: 'translateY(-30px) translateX(-400px)' }}>
                Sonic AI
              </h1>
            </div>
          </div>
          <div style={{ display: 'grid', gap: 'clamp(16px, 4vw, 24px)', gridTemplateColumns: '1fr' }}>
            <div
              style={{ border: '3px dashed', borderColor: isDragOver ? '#a259ff' : '#4a5568', borderRadius: 'clamp(16px, 3vw, 20px)', padding: 'clamp(32px, 6vw, 64px) clamp(20px, 4vw, 48px)', textAlign: 'center', transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)', background: isDragOver ? 'rgba(162, 89, 255, 0.15)' : 'rgba(74, 85, 104, 0.08)', cursor: 'pointer', transform: isDragOver ? 'scale(1.02)' : 'none', boxShadow: isDragOver ? '0 12px 40px rgba(162, 89, 255, 0.25)' : '0 4px 20px rgba(74, 85, 104, 0.1)', position: 'relative', overflow: 'hidden', minHeight: 'clamp(200px, 40vw, 300px)', maxWidth: 'calc(100% - 50px)', margin: '0 auto' }}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current && fileInputRef.current.click()}
            >
              <div style={{ position: 'absolute', top: '0', left: '0', right: '0', bottom: '0', background: 'radial-gradient(circle at 20% 80%, rgba(162, 89, 255, 0.05) 0%, transparent 50%), radial-gradient(circle at 80% 20%, rgba(162, 89, 255, 0.05) 0%, transparent 50%)', pointerEvents: 'none' }}></div>
              <input ref={fileInputRef} type="file" accept="audio/*,video/*" onChange={handleFileChange} style={{ display: 'none' }} id="audio-file" />
              {isProcessing ? (
                <>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 'clamp(12px, 3vw, 16px)', marginBottom: 'clamp(16px, 3vw, 24px)', position: 'relative', zIndex: '2' }}>
                    <svg style={{ animation: 'spin 1.2s linear infinite', filter: 'drop-shadow(0 2px 4px rgba(162, 89, 255, 0.3))' }} width="48" height="48" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle style={{ opacity: '0.25' }} cx="12" cy="12" r="10" stroke="#a259ff" strokeWidth="4"></circle>
                      <path style={{ opacity: '0.75' }} fill="#a259ff" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <div style={{ fontSize: '24px', fontWeight: '700', color: '#a259ff', fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif', textAlign: 'center' }}>Processing File...</div>
                  </div>
                  <p style={{ fontSize: '18px', color: '#b0aecd', marginBottom: '20px', fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif', position: 'relative', zIndex: '2', textAlign: 'center', lineHeight: '1.4', maxWidth: '600px', marginInline: 'auto' }}>Transcribing your file. This may take a few moments...</p>
                </>
              ) : (
                <>
                  <p style={{ fontSize: '22px', color: '#ffffff', marginBottom: '12px', fontWeight: '700', fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif', position: 'relative', zIndex: '2', lineHeight: '1.3', maxWidth: '600px', marginInline: 'auto' }}>
                    {selectedFile ? selectedFile.name : 'Click to select or drag & drop audio/video file'}
                  </p>
                  <p style={{ fontSize: '16px', color: '#b0aecd', marginBottom: '24px', fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif', position: 'relative', zIndex: '2', maxWidth: '500px', marginInline: 'auto' }}>
                    Supports MP3, WAV, MP4, and other audio/video formats
                  </p>
                </>
              )}
              {!isProcessing && (
                <>
                  <button
                    style={{ padding: '12px 24px', background: 'linear-gradient(135deg, #a259ff 0%, #8f4fff 100%)', color: '#ffffff', border: 'none', borderRadius: '12px', fontSize: '16px', fontWeight: '700', cursor: 'pointer', transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)', boxShadow: '0 6px 25px rgba(162, 89, 255, 0.4)' }}
                    onMouseEnter={(e) => { e.target.style.background = 'linear-gradient(135deg, #8f4fff 0%, #7c3aed 100%)'; e.target.style.transform = 'translateY(-3px)'; }}
                    onMouseLeave={(e) => { e.target.style.background = 'linear-gradient(135deg, #a259ff 0%, #8f4fff 100%)'; e.target.style.transform = 'translateY(0)'; }}
                    onClick={() => fileInputRef.current && fileInputRef.current.click()}
                  >
                    Choose Files
                  </button>
                  <div style={{ marginTop: '16px', color: '#a259ff', fontWeight: '600', fontSize: '14px', fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif', position: 'relative', zIndex: '2' }}>
                    Drop your file here to upload
                  </div>
                </>
              )}
            </div>

            {error && (
              <div style={{ width: '100%', maxWidth: '900px', margin: '0 auto', background: 'rgba(239, 68, 68, 0.1)', border: '1.5px solid #ef4444', borderRadius: '16px', padding: '16px', color: '#ffffff', fontSize: '14px', fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif', boxShadow: '0 2px 12px rgba(239, 68, 68, 0.20)' }}>
                {error}
              </div>
            )}

            {transcript && (
              <div style={{ display: 'grid', gap: '24px' }}>
                <div style={{ width: '100%', maxWidth: '900px', margin: '0 auto', background: 'rgba(24,24,36,0.98)', borderRadius: '16px', boxShadow: '0 2px 12px rgba(162, 89, 255, 0.20)', padding: '24px', color: '#ffffff', fontSize: '16px', fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif', border: 'none', fontWeight: '400' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                    <div style={{ fontWeight: '700', fontSize: '18px', color: '#a259ff', fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      Transcript
                    </div>
                    <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', justifyContent: 'flex-end', alignItems: 'center' }}>
                      <select value={selectedLanguage} onChange={(e) => handleLanguageChange(e.target.value)} style={{ padding: '8px 16px', background: '#a259ff', color: '#ffffff', border: 'none', borderRadius: '8px', fontSize: '14px', fontWeight: '600', cursor: 'pointer', boxShadow: '0 2px 8px rgba(162, 89, 255, 0.3)', outline: 'none', minWidth: '120px' }}>
                        {languageOptions.map((option) => (
                          <option key={option.value} value={option.value}>
                            {isMobile ? option.text : `${option.emoji} ${option.text}`}
                          </option>
                        ))}
                      </select>
                      <button
                        onClick={() => {
                          navigator.clipboard.writeText(translatedTranscript || transcript).then(() => {
                            alert('Transcript copied to clipboard!');
                          }).catch(() => {
                            alert('Failed to copy to clipboard');
                          });
                        }}
                        style={{ background: 'rgba(74, 85, 104, 0.8)', color: '#fff', border: '1px solid rgba(74, 85, 104, 0.3)', borderRadius: '10px', padding: '10px 18px', fontSize: '14px', fontWeight: '600', cursor: 'pointer' }}
                      >
                        Copy
                      </button>
                      <button
                        className="download-pdf-button"
                        onClick={() => {
                          import('jspdf').then(({ jsPDF }) => {
                            const doc = new jsPDF();
                            doc.setFont('helvetica');
                            doc.setFontSize(16);
                            doc.setFont('helvetica', 'bold');
                            doc.text('Transcript', 20, 20);
                            doc.setFontSize(10);
                            doc.setFont('helvetica', 'normal');
                            doc.text(`Generated on: ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}`, 20, 30);
                            doc.setFontSize(12);
                            const lines = (translatedTranscript || transcript).split('\n');
                            let y = 45;
                            const h = 6;
                            const maxW = 170;
                            lines.forEach(line => {
                              const words = line.split(' ');
                              let current = '';
                              words.forEach(word => {
                                const test = current + word + ' ';
                                const width = doc.getTextWidth(test);
                                if (width > maxW && current !== '') {
                                  doc.text(current, 20, y);
                                  y += h;
                                  current = word + ' ';
                                } else {
                                  current = test;
                                }
                              });
                              if (current.trim()) {
                                doc.text(current, 20, y);
                                y += h;
                              }
                              if (y > 270) { doc.addPage(); y = 20; }
                            });
                            doc.save(`transcript_${new Date().toISOString().slice(0, 10)}.pdf`);
                          }).catch(() => alert('Failed to generate PDF. Please try again.'));
                        }}
                        style={{ background: 'linear-gradient(135deg, #a259ff 0%, #8f4fff 100%)', color: '#fff', border: 'none', borderRadius: '10px', padding: '10px 18px', fontSize: '14px', fontWeight: '600', cursor: 'pointer' }}
                      >
                        Download PDF
                      </button>
                    </div>
                  </div>
                  <div style={{ whiteSpace: 'pre-wrap', color: '#e5e7eb', lineHeight: 1.6 }}>{translatedTranscript || transcript}</div>
                </div>

                <div style={{ width: '100%', maxWidth: '900px', margin: '0 auto', background: 'rgba(24,24,36,0.98)', borderRadius: '16px', boxShadow: '0 2px 12px rgba(162, 89, 255, 0.20)', padding: '24px', color: '#ffffff' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                    <div style={{ fontWeight: 700, color: '#a259ff' }}>AI Summary</div>
                    <button onClick={handleAISummarize} disabled={isSummarizing} style={{ padding: '8px 14px', background: '#a259ff', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer' }}>
                      {isSummarizing ? 'Summarizing...' : 'Summarize'}
                    </button>
                  </div>
                  <div style={{ whiteSpace: 'pre-wrap', color: '#e5e7eb', minHeight: 40 }}>{summary || 'No summary yet'}</div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}


