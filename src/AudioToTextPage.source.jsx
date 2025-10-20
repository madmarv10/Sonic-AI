import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import './App.css';
import jsPDF from 'jspdf';
import { Scrollbars } from 'react-custom-scrollbars-2';
import VideoPlayer from './components/VideoPlayer.jsx';
import VideoTimelineEditor from './components/VideoTimelineEditor.jsx';

function extractYouTubeId(url) {
  if (!url) return '';
  
  // Clean the URL first
  const cleanUrl = url.trim();
  console.log('Extracting video ID from URL:', cleanUrl);
  
  // Multiple regex patterns to handle different YouTube URL formats
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/,  // Standard format
    /[?&]v=([a-zA-Z0-9_-]{11})/,  // Query parameter format
    /youtu\.be\/([a-zA-Z0-9_-]{11})/,  // Short URL format
    /youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/,  // Embed format
    /youtube\.com\/v\/([a-zA-Z0-9_-]{11})/,  // Old format
  ];
  
  for (const pattern of patterns) {
    const match = cleanUrl.match(pattern);
    if (match && match[1] && match[1].length === 11) {
      console.log('Found valid video ID:', match[1]);
      return match[1];
    }
  }
  
  // If no pattern matches, try to extract any 11-character alphanumeric string
  const fallbackMatch = cleanUrl.match(/([a-zA-Z0-9_-]{11})/);
  if (fallbackMatch && fallbackMatch[1]) {
    console.log('Found fallback video ID:', fallbackMatch[1]);
    return fallbackMatch[1];
  }
  
  console.log('No valid video ID found in URL');
  return '';
}

// Mock transcript generator for fallback when backend is unavailable
function generateMockTranscript(videoId) {
  const mockSegments = [
    { start: 0, end: 5, text: "Welcome to this demo video transcript." },
    { start: 5, end: 10, text: "This is a sample transcript generated when the backend is unavailable." },
    { start: 10, end: 15, text: "The video ID is: " + videoId },
    { start: 15, end: 20, text: "This demonstrates the transcript functionality." },
    { start: 20, end: 25, text: "You can click on any segment to navigate to that time." },
    { start: 25, end: 30, text: "The transcript will update as the video plays." },
    { start: 30, end: 35, text: "This is a fallback mode for demonstration purposes." },
    { start: 35, end: 40, text: "To get real transcripts, ensure the backend server is running." },
    { start: 40, end: 45, text: "Thank you for using the Script AI feature!" }
  ];
  
  return mockSegments;
}

// Format time in MM:SS format
function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = Math.floor(seconds % 60);
  return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
}

// Enhanced text cleaning function to fix word spacing issues
function cleanTranscriptText(text) {
  if (typeof text !== 'string') return text;
  
  let cleaned = text;
  
  // Step 1: Fix common word concatenation issues
  // Fix words that should be separated (e.g., "solet s" -> "so let's", "ofyou" -> "of you")
  cleaned = cleaned
    // Fix common contractions and word separations
    .replace(/\bsolet\s+s\b/g, "so let's")
    .replace(/\bofyou\b/g, "of you")
    .replace(/\bguyright\b/g, "guy right")
    .replace(/\binthe\b/g, "in the")
    .replace(/\bIfyou\b/g, "If you")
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
  
  // Step 2: Fix common word spacing issues
  // Add spaces before capital letters that should be separate words
  cleaned = cleaned
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    // Fix words that got concatenated with common words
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
  
  // Step 3: Fix random spaces within words
  // Remove spaces that appear in the middle of words (but preserve intentional spaces)
  cleaned = cleaned
    // Fix common patterns where spaces appear in the middle of words
    .replace(/\b(\w+)\s+(\w+)\b/g, (match, word1, word2) => {
      // If the second part starts with a capital letter, keep them separate
      if (word2.match(/^[A-Z]/)) {
        return word1 + ' ' + word2;
      }
      
      // Check if they should be joined based on common patterns
      const combined = word1 + word2;
      const combinedLower = combined.toLowerCase();
      
      // Common words that should be joined
      const commonWords = ['let\'s', 'don\'t', 'won\'t', 'can\'t', 'isn\'t', 'wasn\'t', 
                          'haven\'t', 'hasn\'t', 'hadn\'t', 'wouldn\'t', 'shouldn\'t', 
                          'couldn\'t', 'mightn\'t', 'mustn\'t', 'shan\'t', 'ain\'t',
                          'i\'m', 'you\'re', 'he\'s', 'she\'s', 'it\'s', 'we\'re', 'they\'re',
                          'i\'ll', 'you\'ll', 'he\'ll', 'she\'ll', 'it\'ll', 'we\'ll', 'they\'ll',
                          'i\'ve', 'you\'ve', 'we\'ve', 'they\'ve', 'i\'d', 'you\'d', 'he\'d', 
                          'she\'d', 'it\'d', 'we\'d', 'they\'d', 'youdon\'t'];
      
      if (commonWords.includes(combinedLower)) {
        return combined;
      }
      
      // If both parts are very short (1-2 characters) and could be one word, join them
      if (word1.length <= 2 && word2.length <= 2 && 
          !word1.match(/[A-Z]/) && !word2.match(/[A-Z]/)) {
        return word1 + word2;
      }
      
      // Otherwise, keep them separate
      return word1 + ' ' + word2;
    });
  
  // Step 4: Standard text normalization
  cleaned = cleaned
    // Remove quotation marks (both straight and curly quotes)
    .replace(/[""''`]/g, '')
    // Remove multiple consecutive spaces and replace with single space
    .replace(/\s+/g, ' ')
    // Remove spaces before punctuation
    .replace(/\s+([,.!?;:])/g, '$1')
    // Remove spaces after opening punctuation
    .replace(/([([{])/g, '$1')
    // Remove spaces before closing punctuation
    .replace(/\s+([)\]}]|[,.!?;:])/g, '$1')
    // Fix common punctuation spacing issues
    .replace(/\s*,\s*/g, ', ')
    .replace(/\s*\.\s*/g, '. ')
    .replace(/\s*!\s*/g, '! ')
    .replace(/\s*\?\s*/g, '? ')
    .replace(/\s*;\s*/g, '; ')
    .replace(/\s*:\s*/g, ': ')
    // Trim leading and trailing whitespace
    .trim();
  
  return cleaned;
}

// Get video duration from YouTube iframe
function getVideoDuration() {
  try {
    const iframe = document.querySelector('iframe[src*="youtube.com"]');
    if (iframe && iframe.contentWindow) {
      // This would require YouTube API integration
      // For now, we'll return null and handle it in the timestamp normalization
      return null;
    }
  } catch (error) {
    console.warn('Could not access video duration:', error);
  }
  return null;
}

// Normalize timestamps based on video duration
function normalizeTimestamps(transcriptData, videoDuration = null) {
  if (!transcriptData || transcriptData.length === 0) return transcriptData;
  
  const maxTimestamp = Math.max(...transcriptData.map(item => item.end));
  const minTimestamp = Math.min(...transcriptData.map(item => item.start));
  
  console.log(`Normalizing timestamps: min=${minTimestamp}, max=${maxTimestamp}, videoDuration=${videoDuration}`);
  
  // If we have video duration and timestamps exceed it significantly, scale them down
  if (videoDuration && videoDuration > 0 && maxTimestamp > videoDuration * 1.1) {
    console.warn('⚠️ Timestamps exceed video duration, scaling down');
    const scaleFactor = videoDuration / maxTimestamp;
    console.log(`Scaling factor: ${scaleFactor.toFixed(3)}`);
    
    const normalizedData = transcriptData.map(item => ({
      ...item,
      start: item.start * scaleFactor,
      end: item.end * scaleFactor
    }));
    
    const newMaxTimestamp = Math.max(...normalizedData.map(item => item.end));
    console.log(`After scaling: max timestamp = ${newMaxTimestamp.toFixed(2)}s (${formatTime(newMaxTimestamp)})`);
    
    return normalizedData;
  }
  
  // If no video duration but timestamps are suspiciously large, try to detect pattern
  if (!videoDuration && maxTimestamp > 3600) {
    console.warn('⚠️ Large timestamps detected, attempting to detect and fix pattern');
    
    // Try to detect if timestamps are in wrong units
    if (maxTimestamp > 86400) { // More than 24 hours - likely wrong units
      console.warn('⚠️ Timestamps appear to be in milliseconds, converting to seconds');
      const scaleFactor = 1 / 1000; // Assume milliseconds
      return transcriptData.map(item => ({
        ...item,
        start: item.start * scaleFactor,
        end: item.end * scaleFactor
      }));
    }
    
    // If timestamps are still very large (more than 2 hours), try to scale them down
    if (maxTimestamp > 7200) { // More than 2 hours
      console.warn('⚠️ Timestamps are very large, attempting to scale down to reasonable duration');
      // Assume the video should be around 10-15 minutes max, scale accordingly
      const targetDuration = 900; // 15 minutes
      const scaleFactor = targetDuration / maxTimestamp;
      console.log(`Scaling down by factor: ${scaleFactor.toFixed(3)}`);
      
      return transcriptData.map(item => ({
        ...item,
        start: item.start * scaleFactor,
        end: item.end * scaleFactor
      }));
    }
  }
  
  return transcriptData;
}

// PDF generation function for transcript download
function generatePDF(PDF, transcriptText) {
  try {
    const doc = new PDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 20;
    const maxWidth = pageWidth - (margin * 2);
    
    // Add title
    doc.setFontSize(16);
    doc.setFont(undefined, 'bold');
    
    // Add video title if available
    if (window.videoTitle) {
      doc.setFontSize(12);
      doc.setFont(undefined, 'normal');
      doc.text(`Video: ${window.videoTitle}`, margin, 45);
    }
    
    // Add channel name if available
    if (window.channelName) {
      doc.text(`Channel: ${window.channelName}`, margin, 55);
    }
    
    // Add timestamp
    doc.text(`Generated: ${new Date().toLocaleString()}`, margin, 65);
    
    // Add line separator
    doc.setLineWidth(0.5);
    doc.line(margin, 75, pageWidth - margin, 75);
    
    // Add transcript content
    doc.setFontSize(10);
    doc.setFont(undefined, 'normal');
    
    // Split text into lines that fit the page width
    const lines = doc.splitTextToSize(transcriptText, maxWidth);
    let yPosition = 85;
    
    lines.forEach((line) => {
      if (yPosition > pageHeight - margin) {
        doc.addPage();
        yPosition = margin;
      }
      doc.text(line, margin, yPosition);
      yPosition += 6;
    });
    
    // Save the PDF
    const fileName = `transcript-${window.videoTitle || 'video'}-${new Date().toISOString().split('T')[0]}.pdf`;
    doc.save(fileName);
    
    // Show success message
    if (window.setTranscriptStatus) {
      window.setTranscriptStatus('Transcript downloaded as PDF!');
      setTimeout(() => window.setTranscriptStatus(''), 2000);
    }
    
  } catch (err) {
    console.error('PDF generation error:', err);
    if (window.setTranscriptStatus) {
      window.setTranscriptStatus('Failed to generate PDF');
      setTimeout(() => window.setTranscriptStatus(''), 2000);
    }
  }
}

async function fetchYouTubeTitle(videoId) {
  try {
    const response = await fetch(`https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoId}&format=json`);
    if (!response.ok) throw new Error('Failed to fetch title');
    const data = await response.json();
    return { title: data.title, author: data.author_name };
  } catch {
    return { title: videoId, author: 'Unknown' };
  }
}

const API_URL = 'https://api.formatt77.com';

// Custom scrollbar styles and animations
const customScrollbarStyle = `
@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

@keyframes fadeInUp {
  0% {
    opacity: 0;
    transform: translateY(20px);
  }
  100% {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes slideInRight {
  0% {
    opacity: 0;
    transform: translateX(20px);
  }
  100% {
    opacity: 1;
    transform: translateX(0);
  }
}

@keyframes pulse {
  0%, 100% {
    opacity: 1;
    transform: scale(1);
  }
  50% {
    opacity: 0.7;
    transform: scale(1.1);
  }
}

@keyframes shimmer {
  0% {
    transform: translateX(-100%);
  }
  100% {
    transform: translateX(100%);
  }
}

@keyframes gradientMove {
  0% {
    background-position: 0% 50%;
  }
  50% {
    background-position: 100% 50%;
  }
  100% {
    background-position: 0% 50%;
  }
}

@keyframes cropHandlePulse {
  0%, 100% {
    opacity: 1;
    transform: translateX(-50%) scale(1);
  }
  50% {
    opacity: 0.8;
    transform: translateX(-50%) scale(1.05);
  }
}

.transcript-scrollbar {
  scrollbar-width: thin;
  scrollbar-color: #ff4757 transparent;
}
.transcript-scrollbar::-webkit-scrollbar {
  width: 10px;
  background: transparent;
  border-radius: 8px;
}
.transcript-scrollbar::-webkit-scrollbar-track {
  background: transparent;
}
.transcript-scrollbar::-webkit-scrollbar-thumb {
  background: #ff4757;
  border-radius: 8px;
  min-height: 40px;
  border: 2px solid transparent;
}
.transcript-scrollbar::-webkit-scrollbar-thumb:hover {
  background: #ff6b81;
}
.transcript-scrollbar::-webkit-scrollbar-button {
  display: none;
}
.history-scrollbar {
  scrollbar-width: thin;
  scrollbar-color: #ff4757 #23272f;
}
.history-scrollbar::-webkit-scrollbar {
  height: 10px;
  background: #23272f;
  border-radius: 8px;
}
.history-scrollbar::-webkit-scrollbar-thumb {
  background: #ff4757;
  border-radius: 8px;
  min-width: 40px;
  border: 2px solid #23272f;
}
.history-scrollbar::-webkit-scrollbar-thumb:hover {
  background: #ff6b81;
}
.history-scrollbar::-webkit-scrollbar:vertical {
  display: none;
}
.history-scrollbar::-webkit-scrollbar-track:vertical {
  display: none;
}
.history-scrollbar::-webkit-scrollbar-thumb:vertical {
  display: none;
}
.transcript-history-container {
  overflow-y: hidden !important;
}
.transcript-history-container::-webkit-scrollbar:vertical {
  display: none !important;
  width: 0 !important;
}
.transcript-history-container::-webkit-scrollbar-track:vertical {
  display: none !important;
}
.transcript-history-container::-webkit-scrollbar-thumb:vertical {
  display: none !important;
}
.transcript-history-scroll::-webkit-scrollbar {
  height: 8px;
}
.transcript-history-scroll::-webkit-scrollbar-track {
  background: rgba(0,0,0,0.1);
  border-radius: 4px;
}
.transcript-history-scroll::-webkit-scrollbar-thumb {
  background: rgba(239, 68, 68, 0.6);
  border-radius: 4px;
}
.transcript-history-scroll::-webkit-scrollbar-thumb:hover {
  background: rgba(239, 68, 68, 0.8);
}
.transcript-history-scroll.scrollable::-webkit-scrollbar {
  height: 10px;
  background: rgba(0,0,0,0.2);
  border-radius: 5px;
}
.transcript-history-scroll.scrollable::-webkit-scrollbar-track {
  background: rgba(0,0,0,0.2);
  border-radius: 5px;
}
.transcript-history-scroll.scrollable::-webkit-scrollbar-thumb {
  background: rgba(239, 68, 68, 0.7);
  border-radius: 5px;
  border: 1px solid rgba(0,0,0,0.1);
}
.transcript-history-scroll.scrollable::-webkit-scrollbar-thumb:hover {
  background: rgba(239, 68, 68, 0.9);
}
.transcript-history-scroll.no-scroll::-webkit-scrollbar {
  display: none;
}
.main-page-scrollbar {
  scrollbar-width: thin;
  scrollbar-color: #ff4757 #23272f;
}
.main-page-scrollbar::-webkit-scrollbar {
  width: 10px;
  background: #23272f;
  border-radius: 8px;
}
.main-page-scrollbar::-webkit-scrollbar-thumb {
  background: #ff4757;
  border-radius: 8px;
  min-height: 40px;
  border: 2px solid #23272f;
}
.main-page-scrollbar::-webkit-scrollbar-thumb:hover {
  background: #ff6b81;
}
html, body {
  scrollbar-width: thin;
  scrollbar-color: #ffffff #23272f;
}
html::-webkit-scrollbar, body::-webkit-scrollbar {
  width: 10px;
  background: #23272f;
  border-radius: 8px;
}
html::-webkit-scrollbar-thumb, body::-webkit-scrollbar-thumb {
  background: #ffffff;
  border-radius: 8px;
  min-height: 40px;
  border: 2px solid #23272f;
}
html::-webkit-scrollbar-thumb:hover, body::-webkit-scrollbar-thumb:hover {
  background: #e0e0e0;
}
.homepage-cards-scrollbar {
  scrollbar-width: thin;
  scrollbar-color: #ff4757 #23272f;
}
.homepage-cards-scrollbar::-webkit-scrollbar {
  height: 8px;
  background: #23272f;
  border-radius: 4px;
}
.homepage-cards-scrollbar::-webkit-scrollbar-thumb {
  background: #ff4757;
  border-radius: 4px;
  min-width: 40px;
}
.homepage-cards-scrollbar::-webkit-scrollbar-thumb:hover {
  background: #ff6b81;
}
.homepage-cards-scrollbar::-webkit-scrollbar-track {
  background: #23272f;
  border-radius: 4px;
}

/* Custom dropdown styling for language selector */
select {
  position: relative !important;
  z-index: 1 !important;
}

select option {
  background-color: #8b5cf6 !important;
  color: #ffffff !important;
  padding: 8px 12px;
  position: relative !important;
}

select option:hover {
  background-color: #7c3aed !important;
  color: #ffffff !important;
}

select option:checked {
  background-color: #6d28d9 !important;
  color: #ffffff !important;
}

/* Ensure dropdown opens downward */
select:focus {
  transform: none !important;
  outline: none !important;
}

select:hover {
  transform: none !important;
}

/* Force dropdown to open downward */
select option {
  direction: ltr !important;
  text-align: left !important;
}
`;

// Authentication Modal Component
function AuthModal({ isOpen, onClose, mode, onLogin, onRegister, loading, error }) {
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (mode === 'register') {
      if (password !== confirmPassword) {
        return;
      }
      onRegister(email, username, password);
    } else {
      onLogin(email, password);
    }
  };

  const switchMode = () => {
    setEmail('');
    setUsername('');
    setPassword('');
    setConfirmPassword('');
    onClose();
  };

  if (!isOpen) return null;

  return createPortal(
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      width: '100%',
      height: '100%',
      backgroundColor: 'rgba(0, 0, 0, 0.8)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 10000
    }}>
      <div style={{
        backgroundColor: '#1a1a1a',
        borderRadius: '16px',
        padding: '40px',
        width: '400px',
        maxWidth: '90vw',
        border: '1px solid #333'
      }}>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '30px'
        }}>
          <h2 style={{
            fontSize: '24px',
            fontWeight: '700',
            color: '#fff',
            margin: 0
          }}>
            {mode === 'login' ? 'Sign In' : 'Create Account'}
          </h2>
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              color: '#888',
              fontSize: '24px',
              cursor: 'pointer',
              padding: '0'
            }}
          >
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          {mode === 'register' && (
            <div style={{ marginBottom: '20px' }}>
              <label style={{
                display: 'block',
                fontSize: '14px',
                fontWeight: '500',
                color: '#b0b0b0',
                marginBottom: '8px'
              }}>
                Username
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                style={{
                  width: '100%',
                  padding: '12px 16px',
                  backgroundColor: '#2a2a2a',
                  border: '1px solid #404040',
                  borderRadius: '8px',
                  color: '#fff',
                  fontSize: '16px',
                  boxSizing: 'border-box'
                }}
                placeholder="Enter username"
              />
            </div>
          )}

          <div style={{ marginBottom: '20px' }}>
            <label style={{
              display: 'block',
              fontSize: '14px',
              fontWeight: '500',
              color: '#b0b0b0',
              marginBottom: '8px'
            }}>
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              style={{
                width: '100%',
                padding: '12px 16px',
                backgroundColor: '#2a2a2a',
                border: '1px solid #404040',
                borderRadius: '8px',
                color: '#fff',
                fontSize: '16px',
                boxSizing: 'border-box'
              }}
              placeholder="Enter email"
            />
          </div>

          <div style={{ marginBottom: '20px' }}>
            <label style={{
              display: 'block',
              fontSize: '14px',
              fontWeight: '500',
              color: '#b0b0b0',
              marginBottom: '8px'
            }}>
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              style={{
                width: '100%',
                padding: '12px 16px',
                backgroundColor: '#2a2a2a',
                border: '1px solid #404040',
                borderRadius: '8px',
                color: '#fff',
                fontSize: '16px',
                boxSizing: 'border-box'
              }}
              placeholder="Enter password"
            />
          </div>

          {mode === 'register' && (
            <div style={{ marginBottom: '20px' }}>
              <label style={{
                display: 'block',
                fontSize: '14px',
                fontWeight: '500',
                color: '#b0b0b0',
                marginBottom: '8px'
              }}>
                Confirm Password
              </label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                style={{
                  width: '100%',
                  padding: '12px 16px',
                  backgroundColor: '#2a2a2a',
                  border: '1px solid #404040',
                  borderRadius: '8px',
                  color: '#fff',
                  fontSize: '16px',
                  boxSizing: 'border-box'
                }}
                placeholder="Confirm password"
              />
              {password && confirmPassword && password !== confirmPassword && (
                <div style={{
                  color: '#ff6b35',
                  fontSize: '12px',
                  marginTop: '4px'
                }}>
                  Passwords don't match
                </div>
              )}
            </div>
          )}

          {error && (
            <div style={{
              backgroundColor: 'rgba(255, 107, 53, 0.1)',
              border: '1px solid #ff6b35',
              borderRadius: '8px',
              padding: '12px',
              color: '#ff6b35',
              fontSize: '14px',
              marginBottom: '20px'
            }}>
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading || (mode === 'register' && password !== confirmPassword)}
            style={{
              width: '100%',
              padding: '14px',
              backgroundColor: loading ? '#666' : '#ff6b35',
              color: '#fff',
              border: 'none',
              borderRadius: '8px',
              fontSize: '16px',
              fontWeight: '600',
              cursor: loading ? 'not-allowed' : 'pointer',
              marginBottom: '20px'
            }}
          >
            {loading ? 'Processing...' : (mode === 'login' ? 'Sign In' : 'Create Account')}
          </button>

          <div style={{
            textAlign: 'center',
            fontSize: '14px',
            color: '#888'
          }}>
            {mode === 'login' ? (
              <>
                Don't have an account?{' '}
                <button
                  type="button"
                  onClick={() => switchMode()}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#ff6b35',
                    cursor: 'pointer',
                    textDecoration: 'underline'
                  }}
                >
                  Sign up
                </button>
              </>
            ) : (
              <>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => switchMode()}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#ff6b35',
                    cursor: 'pointer',
                    textDecoration: 'underline'
                  }}
                >
                  Sign in
                </button>
              </>
            )}
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}

// Video Frame Thumbnail Component
function VideoFrameThumbnail({ videoRef, timestamp, width, height }) {
  const [thumbnailUrl, setThumbnailUrl] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(false);
  const canvasRef = useRef(null);
  const captureAttempts = useRef(0);

  const captureFrame = useCallback(async () => {
    if (!videoRef?.current || !canvasRef.current) {
      console.log('VideoFrameThumbnail: Missing video or canvas ref');
      return false;
    }
    
    const video = videoRef.current;
    const canvas = canvasRef.current;
    
    try {
      // Check if video is ready
      if (video.readyState < 2) {
        console.log(`VideoFrameThumbnail: Video not ready (readyState: ${video.readyState}), waiting...`);
        return false;
      }

      console.log(`VideoFrameThumbnail: Capturing frame at ${timestamp}s, video readyState: ${video.readyState}`);

      // Set canvas dimensions
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');

      // Store original video state
      const originalTime = video.currentTime;
      const originalPaused = video.paused;
      
      // Seek to timestamp
      video.currentTime = timestamp;
      
      // Wait for seek to complete
      await new Promise((resolve, reject) => {
        const timeout = setTimeout(() => reject(new Error('Seek timeout')), 2000);
        
        const handleSeeked = () => {
          clearTimeout(timeout);
          resolve();
        };
        
        video.addEventListener('seeked', handleSeeked, { once: true });
        video.addEventListener('error', reject, { once: true });
      });

      // Draw the current video frame to canvas
      ctx.drawImage(video, 0, 0, width, height);
      
      // Convert canvas to data URL
      const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
      setThumbnailUrl(dataUrl);
      setIsLoading(false);
      setError(false);
      
      console.log(`VideoFrameThumbnail: Successfully captured frame at ${timestamp}s`);
      
      // Restore original video state
      video.currentTime = originalTime;
      
      return true;
    } catch (error) {
      console.log(`VideoFrameThumbnail: Frame capture failed at ${timestamp}s:`, error);
      captureAttempts.current += 1;
      
      if (captureAttempts.current < 3) {
        // Retry after a short delay
        setTimeout(() => captureFrame(), 500);
        return false;
      } else {
        console.log(`VideoFrameThumbnail: Max retries reached for frame at ${timestamp}s`);
        setError(true);
        setIsLoading(false);
        return false;
      }
    }
  }, [videoRef, timestamp, width, height]);

  useEffect(() => {
    if (!videoRef?.current) {
      // Video ref not available yet, keep loading state
      setIsLoading(true);
      setError(false);
      return;
    }

    const video = videoRef.current;
    let mounted = true;

    const attemptCapture = async () => {
      if (!mounted || !videoRef?.current) return;
      
      // Wait for video to be ready
      if (video.readyState >= 2) {
        await captureFrame();
      } else {
        // Video not ready yet, wait for it
        const handleCanPlay = async () => {
          if (!mounted || !videoRef?.current) return;
          await captureFrame();
        };
        
        video.addEventListener('canplay', handleCanPlay, { once: true });
        
        // Also try when metadata is loaded
        const handleLoadedMetadata = async () => {
          if (!mounted || !videoRef?.current) return;
          await captureFrame();
        };
        
        video.addEventListener('loadedmetadata', handleLoadedMetadata, { once: true });
        
        // Try when video can play through
        const handleCanPlayThrough = async () => {
          if (!mounted || !videoRef?.current) return;
          await captureFrame();
        };
        
        video.addEventListener('canplaythrough', handleCanPlayThrough, { once: true });
      }
    };

    // Reset capture attempts for new video
    captureAttempts.current = 0;
    
    // Initial attempt
    attemptCapture();
    
    // Retry periodically if still loading
    const retryInterval = setInterval(() => {
      if (mounted && isLoading && !thumbnailUrl && videoRef?.current) {
        attemptCapture();
      }
    }, 1000);

    return () => {
      mounted = false;
      clearInterval(retryInterval);
    };
  }, [videoRef, timestamp, width, height, captureFrame, isLoading, thumbnailUrl]);

  if (isLoading) {
    return (
      <>
        <div style={{
          width: '100%',
          height: '100%',
          backgroundColor: '#1a1a1a',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '10px',
          color: '#666',
          position: 'relative'
        }}>
          <div style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            width: '16px',
            height: '16px',
            border: '2px solid #444',
            borderTop: '2px solid #ff6b35',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite'
          }}></div>
          <div style={{
            position: 'absolute',
            bottom: '2px',
            fontSize: '8px',
            color: '#888'
          }}>
            {Math.floor(timestamp)}s
          </div>
        </div>
        <canvas 
          ref={canvasRef}
          style={{ 
            position: 'absolute', 
            left: '-9999px', 
            top: '-9999px',
            visibility: 'hidden'
          }} 
        />
      </>
    );
  }

  if (error) {
    return (
      <>
        <div style={{
          width: '100%',
          height: '100%',
          backgroundColor: '#2a2a2a',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '10px',
          color: '#666',
          position: 'relative'
        }}>
          <div style={{ fontSize: '16px', marginBottom: '4px' }}>⚠️</div>
          <div style={{
            position: 'absolute',
            bottom: '2px',
            fontSize: '8px',
            color: '#888'
          }}>
            {Math.floor(timestamp)}s
          </div>
        </div>
        <canvas 
          ref={canvasRef}
          style={{ 
            position: 'absolute', 
            left: '-9999px', 
            top: '-9999px',
            visibility: 'hidden'
          }} 
        />
      </>
    );
  }

  if (thumbnailUrl) {
    return (
      <>
        <img 
          src={thumbnailUrl} 
          alt={`Frame at ${timestamp}s`}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            borderRadius: '2px'
          }}
          onError={() => setError(true)}
        />
        <canvas 
          ref={canvasRef}
          style={{ 
            position: 'absolute', 
            left: '-9999px', 
            top: '-9999px',
            visibility: 'hidden'
          }} 
        />
      </>
    );
  }

  return (
    <>
      <div style={{
        width: '100%',
        height: '100%',
        backgroundColor: '#1a1a1a',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: '10px',
        color: '#666',
        position: 'relative'
      }}>
        <div style={{ fontSize: '16px', marginBottom: '4px' }}>📷</div>
        <div style={{
          position: 'absolute',
          bottom: '2px',
          fontSize: '8px',
          color: '#888'
        }}>
          {Math.floor(timestamp)}s
        </div>
      </div>
      <canvas 
        ref={canvasRef}
        style={{ 
          position: 'absolute', 
          left: '-9999px', 
          top: '-9999px',
          visibility: 'hidden'
        }} 
      />
    </>
  );
}

// Video Editor Component
function VideoEditor({ onBack, clip, project }) {
  console.log('🎬 VideoEditor component initialized');
  console.log('🎬 Received clip:', clip);
  console.log('🎬 Received project:', project);
  console.log('🎬 onBack function:', onBack);
  console.log('🎬 Clip type:', typeof clip);
  console.log('🎬 Clip keys:', clip ? Object.keys(clip) : 'clip is null/undefined');
  
  // Create ref for VideoPlayer to control playback
  const videoPlayerRef = useRef(null);
  const canvasRef = useRef(null);
  
  // Track video ready state for frame thumbnails
  const [videoReady, setVideoReady] = useState(false);
  
  // Initialize time values based on actual clip data
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(() => {
    if (clip) {
      return (clip.end_time || 0) - (clip.start_time || 0);
    }
    return 45; // Fix: Use 45 seconds to match the actual video endTime
  });
  const [isPlaying, setIsPlaying] = useState(false);
  const [showTimeline, setShowTimeline] = useState(true);
  const [selectedText, setSelectedText] = useState('');
  const [showTransitions, setShowTransitions] = useState(false);
  const [splitPoints, setSplitPoints] = useState([]);
  const [showSplitManager, setShowSplitManager] = useState(false);
  const [draggedSplit, setDraggedSplit] = useState(null);
  const [dragOverIndex, setDragOverIndex] = useState(null);
  const [isDraggingChunks, setIsDraggingChunks] = useState(false);
  const [chunkOffset, setChunkOffset] = useState(0);
  const [chunkStartX, setChunkStartX] = useState(0);
  const [chunks, setChunks] = useState([]);
  const [showCaptions, setShowCaptions] = useState(false);
  const [showText, setShowText] = useState(false);
  const [showMusic, setShowMusic] = useState(false);
  const [showUploads, setShowUploads] = useState(false);
  const [showFaceTracking, setShowFaceTracking] = useState(false);
  const [captionText, setCaptionText] = useState('');
  const [captions, setCaptions] = useState([]);
  const [textContent, setTextContent] = useState('');
  const [textElements, setTextElements] = useState([]);
  
  // Caption tab state
  const [activeCaptionTab, setActiveCaptionTab] = useState('presets');
  
  // Font settings state
  const [fontFamily, setFontFamily] = useState('Montserrat');
  const [fontSize, setFontSize] = useState(40);
  const [fontColor, setFontColor] = useState('#ffffff');
  const [fontColorName, setFontColorName] = useState('White');
  const [isItalic, setIsItalic] = useState(false);
  const [isUnderlined, setIsUnderlined] = useState(false);
  const [isUppercase, setIsUppercase] = useState(false);
  const [fontStrokeColor, setFontStrokeColor] = useState('#000000');
  const [fontStrokeWidth, setFontStrokeWidth] = useState(8);
  
  // Uploads tab state
  const [activeUploadsTab, setActiveUploadsTab] = useState('all');
  
  // Color palette state
  const [showColorPalette, setShowColorPalette] = useState(false);
  
  const [musicFile, setMusicFile] = useState(null);
  const [musicTracks, setMusicTracks] = useState([]);
  const [musicVolume, setMusicVolume] = useState(50);
  const [uploadFile, setUploadFile] = useState(null);
  const [uploadedFiles, setUploadedFiles] = useState([]);
  const [videoDisplayMode, setVideoDisplayMode] = useState('shorts'); // 'shorts' or 'opusclip'
  const [gradientTheme, setGradientTheme] = useState('default'); // 'default', 'sunset', 'ocean', 'forest', 'neon'
  const [solidColor, setSolidColor] = useState('#37a9da'); // Default blue color
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [hue, setHue] = useState(198); // Default hue for the blue color
  const [saturation, setSaturation] = useState(75); // Default saturation
  const [brightness, setBrightness] = useState(85); // Default brightness
  
  // Face tracking state for shorts mode - simplified
  const [faceTrackingEnabled, setFaceTrackingEnabled] = useState(false); // Disabled by default
  
  // Scrubber interaction state
  const [isScrubbing, setIsScrubbing] = useState(false);
  const [scrubberTime, setScrubberTime] = useState(0);
  
  // Crop functionality state
  const [cropStartTime, setCropStartTime] = useState(null);
  const [cropEndTime, setCropEndTime] = useState(null);
  const [isCropping, setIsCropping] = useState(false);
  
  // Sync local state with VideoPlayer state
  useEffect(() => {
    if (videoPlayerRef.current) {
      const checkPlayerState = () => {
        if (videoPlayerRef.current) {
          setIsPlaying(videoPlayerRef.current.isPlaying);
          
          // Update current time for timeline
          if (videoPlayerRef.current.videoRef?.current) {
            const video = videoPlayerRef.current.videoRef.current;
            if (!isNaN(video.currentTime)) {
              setCurrentTime(video.currentTime);
            }
            if (!isNaN(video.duration) && video.duration > 0) {
              setDuration(video.duration);
            }
          }
          
          // Check if video is ready for frame capture
          if (videoPlayerRef.current.videoStatus === 'ready' && 
              videoPlayerRef.current.videoRef?.current) {
            if (!videoReady) {
              console.log('🎬 VideoEditor: Video is now ready for frame capture');
              setVideoReady(true);
            }
          } else {
            if (videoReady) {
              console.log('🎬 VideoEditor: Video is no longer ready for frame capture');
              setVideoReady(false);
            }
          }
        }
      };
      
      // Check state every 100ms to keep UI in sync
      const interval = setInterval(checkPlayerState, 100);
      return () => clearInterval(interval);
    }
  }, [videoPlayerRef.current, videoReady]);

  // Initialize timeline clips based on actual clip data or use defaults
  const [timelineClips, setTimelineClips] = useState(() => {
    console.log('🎬 Initializing timeline clips with clip data:', clip);
    
    if (clip && clip.start_time !== undefined && clip.end_time !== undefined) {
      // Create timeline clips based on the actual clip data
      const startTime = clip.start_time || 0;
      const endTime = clip.end_time || 45;
      const duration = endTime - startTime;
      
      console.log('🎬 Creating timeline clips with:', { startTime, endTime, duration });
      
      return [
        { 
          id: 1, 
          type: 'Fill', 
          start: startTime, 
          end: Math.min(startTime + duration / 3, endTime), 
          thumbnail: '🎬' 
        },
        { 
          id: 2, 
          type: 'Split', 
          start: Math.min(startTime + duration / 3, endTime), 
          end: Math.min(startTime + (duration * 2) / 3, endTime), 
          thumbnail: '🎬' 
        },
        { 
          id: 3, 
          type: 'Fit', 
          start: Math.min(startTime + (duration * 2) / 3, endTime), 
          end: endTime, 
          thumbnail: '🎬' 
        }
      ];
    }
    
    console.log('🎬 Using default timeline clips');
    // Default timeline clips
    return [
      { id: 1, type: 'Fill', start: 0, end: 15, thumbnail: '🎬' },
      { id: 2, type: 'Split', start: 15, end: 30, thumbnail: '🎬' },
      { id: 3, type: 'Fit', start: 30, end: 45, thumbnail: '🎬' }
    ];
  });

  // Check if we have clip data, if not show a message
  console.log('🎬 Checking clip data:', clip);
  console.log('🎬 Clip is falsy:', !clip);
  if (!clip) {
    console.log('🎬 No clip data, showing error message');
    return (
      <div style={{
        height: '100vh',
        backgroundColor: '#0a0a0a',
        color: '#ffffff',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
      }}>
        <div style={{
          textAlign: 'center',
          maxWidth: '500px',
          padding: '40px'
        }}>
          <div style={{ fontSize: '64px', marginBottom: '20px' }}>🎬</div>
          <h1 style={{ fontSize: '32px', fontWeight: '700', marginBottom: '20px' }}>
            No Clip Selected
          </h1>
          <p style={{ fontSize: '18px', color: '#888', marginBottom: '30px', lineHeight: '1.6' }}>
            Please go back to the video clips page and select a clip to edit.
          </p>
          <button
            onClick={onBack}
            style={{
              background: '#ff6b35',
              color: 'white',
              border: 'none',
              padding: '16px 32px',
              borderRadius: '8px',
              fontSize: '18px',
              fontWeight: '600',
              cursor: 'pointer',
              transition: 'all 0.3s'
            }}
            onMouseEnter={(e) => e.target.style.background = '#e55a2b'}
            onMouseLeave={(e) => e.target.style.background = '#ff6b35'}
          >
            ← Back to Clips
          </button>
        </div>
      </div>
    );
  }



  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = (seconds % 60).toFixed(2);
    return `${mins}:${secs.padStart(5, '0')}`;
  };

  const handleAddCaption = () => {
    if (captionText.trim()) {
      const newCaption = {
        id: Date.now(),
        text: captionText.trim(),
        startTime: currentTime,
        endTime: currentTime + 3, // Default 3 second duration
        position: 'bottom' // Default position
      };
      setCaptions([...captions, newCaption]);
      setCaptionText('');
    }
  };

  const handleDeleteCaption = (captionId) => {
    setCaptions(captions.filter(cap => cap.id !== captionId));
  };

  const handleAddText = () => {
    if (textContent.trim()) {
      const newTextElement = {
        id: Date.now(),
        text: textContent.trim(),
        startTime: currentTime,
        endTime: currentTime + 5, // Default 5 second duration
        position: 'center', // Default position
        fontSize: 24,
        color: '#ffffff',
        fontFamily: 'Arial'
      };
      setTextElements([...textElements, newTextElement]);
      setTextContent('');
    }
  };

  const handleDeleteText = (textId) => {
    setTextElements(textElements.filter(text => text.id !== textId));
  };

  // Simplified face tracking functions - now handled by VideoPlayer
  const handleFacePositionChange = (position) => {
    console.log('🎯 Face position received from VideoPlayer:', position);
    // Position is now handled entirely by VideoPlayer component
  };

  // Face tracking is now handled by VideoPlayer component
  const initFaceTracking = () => {
    if (faceTrackingEnabled && videoDisplayMode === 'shorts') {
      console.log('🎯 Face tracking enabled for shorts mode - VideoPlayer will handle tracking');
    }
  };



  // Face tracking is now handled by VideoPlayer component
  // These useEffect hooks are simplified since VideoPlayer handles the actual tracking
  useEffect(() => {
    if (faceTrackingEnabled && videoDisplayMode === 'shorts') {
      console.log('🎯 Face tracking enabled for shorts mode - VideoPlayer will handle tracking');
    }
  }, [faceTrackingEnabled, videoDisplayMode]);

  const toggleFaceTracking = () => {
    const newState = !faceTrackingEnabled;
    console.log('🎯 Toggling face tracking from', faceTrackingEnabled, 'to', newState);
    setFaceTrackingEnabled(newState);
    
    if (!newState) {
      console.log('🎯 Face tracking disabled');
    } else {
      console.log('🎯 Face tracking enabled - VideoPlayer will handle tracking');
    }
  };

  // Debug function to test face tracking manually
  const testFaceTracking = () => {
    console.log('🎯 Testing face tracking manually...');
    console.log('🎯 Current state:', {
      faceTrackingEnabled,
      videoDisplayMode,
      videoElement: !!(videoPlayerRef.current?.videoRef?.current)
    });
    
    if (videoPlayerRef.current?.videoRef?.current) {
      const videoElement = videoPlayerRef.current.videoRef.current;
      console.log('🎯 Video element info:', {
        videoWidth: videoElement.videoWidth,
        videoHeight: videoElement.videoHeight,
        readyState: videoElement.readyState,
        currentTime: videoElement.currentTime,
        duration: videoElement.duration
      });
    }
    
    console.log('🎯 Face tracking is now handled by VideoPlayer component');
  };

  const handleAddMusic = () => {
    if (musicFile) {
      const newMusicTrack = {
        id: Date.now(),
        name: musicFile.name,
        file: musicFile,
        startTime: currentTime,
        endTime: currentTime + 30, // Default 30 second duration
        volume: musicVolume,
        loop: false
      };
      setMusicTracks([...musicTracks, newMusicTrack]);
      setMusicFile(null);
    }
  };

  const handleDeleteMusic = (musicId) => {
    setMusicTracks(musicTracks.filter(track => track.id !== musicId));
  };

  const handleMusicFileChange = (e) => {
    const file = e.target.files[0];
    if (file && file.type.startsWith('audio/')) {
      setMusicFile(file);
    }
  };

  const handleAddUpload = () => {
    if (uploadFile) {
      const newUploadedFile = {
        id: Date.now(),
        name: uploadFile.name,
        file: uploadFile,
        type: uploadFile.type,
        size: uploadFile.size,
        startTime: currentTime,
        endTime: currentTime + 10, // Default 10 second duration
        position: 'center'
      };
      setUploadedFiles([...uploadedFiles, newUploadedFile]);
      setUploadFile(null);
    }
  };

  const handleDeleteUpload = (uploadId) => {
    setUploadedFiles(uploadedFiles.filter(file => file.id !== uploadId));
  };

  const handleUploadFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setUploadFile(file);
    }
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  // Scrubber interaction functions
  const handleTimelineClick = (event) => {
    const timeline = event.currentTarget;
    const rect = timeline.getBoundingClientRect();
    const clickX = event.clientX - rect.left;
    const clickPercent = clickX / rect.width;
    const newTime = clickPercent * duration;
    
    setScrubberTime(newTime);
    setCurrentTime(newTime);
    
    // Update video player time
    if (videoPlayerRef.current && videoPlayerRef.current.videoRef?.current) {
      const video = videoPlayerRef.current.videoRef.current;
      video.currentTime = newTime;
    }
  };
  
  const handleScrubberMouseDown = (event) => {
    event.preventDefault();
    setIsScrubbing(true);
    setScrubberTime(currentTime);
  };
  
  const handleScrubberMouseMove = (event) => {
      if (!isScrubbing) return;
      
      const timeline = event.currentTarget;
      const rect = timeline.getBoundingClientRect();
      const mouseX = event.clientX - rect.left;
      const mousePercent = Math.max(0, Math.min(1, mouseX / rect.width));
      const newTime = mousePercent * duration;
      
      setScrubberTime(newTime);
  };
  
  const handleScrubberMouseUp = () => {
    if (isScrubbing) {
      setIsScrubbing(false);
      setCurrentTime(scrubberTime);
      
      // Update video player time
      if (videoPlayerRef.current && videoPlayerRef.current.videoRef?.current) {
        const video = videoPlayerRef.current.videoRef.current;
        video.currentTime = scrubberTime;
      }
    }
  };
  
  // Global mouse event handlers for scrubber dragging - simplified and safe
  useEffect(() => {
    if (isScrubbing) {
      const handleGlobalMouseMove = (event) => {
        try {
          const timeline = document.querySelector('.timeline-container');
          if (!timeline) {
            console.warn('Timeline element not found, stopping scrubber');
            setIsScrubbing(false);
            return;
          }
          
          const rect = timeline.getBoundingClientRect();
          if (!rect || rect.width === 0) {
            console.warn('Timeline rect is invalid, stopping scrubber');
            setIsScrubbing(false);
            return;
          }
          
          const mouseX = event.clientX - rect.left;
          const mousePercent = Math.max(0, Math.min(1, mouseX / rect.width));
          const newTime = mousePercent * duration;
          setScrubberTime(newTime);
        } catch (error) {
          console.error('Error in mouse move:', error);
          setIsScrubbing(false);
        }
      };
      
      const handleGlobalMouseUp = () => {
        try {
          setIsScrubbing(false);
          setCurrentTime(scrubberTime);
          
          // Update video player time
          if (videoPlayerRef.current && videoPlayerRef.current.videoRef?.current) {
            const video = videoPlayerRef.current.videoRef.current;
            video.currentTime = scrubberTime;
          }
        } catch (error) {
          console.error('Error in mouse up:', error);
          setIsScrubbing(false);
        }
      };
      
      document.addEventListener('mousemove', handleGlobalMouseMove);
      document.addEventListener('mouseup', handleGlobalMouseUp);
      
      return () => {
        document.removeEventListener('mousemove', handleGlobalMouseMove);
        document.removeEventListener('mouseup', handleGlobalMouseUp);
      };
    }
  }, [isScrubbing, duration]); // Removed scrubberTime and currentTime from dependencies

  // Helper function to convert HSL to Hex
  const hslToHex = (h, s, l) => {
    s /= 100;
    l /= 100;
    const c = (1 - Math.abs(2 * l - 1)) * s;
    const x = c * (1 - Math.abs((h / 60) % 2 - 1));
    const m = l - c / 2;
    let r = 0, g = 0, b = 0;
    
    if (0 <= h && h < 60) {
      r = c; g = x; b = 0;
    } else if (60 <= h && h < 120) {
      r = x; g = c; b = 0;
    } else if (120 <= h && h < 180) {
      r = 0; g = c; b = x;
    } else if (180 <= h && h < 240) {
      r = 0; g = x; b = c;
    } else if (240 <= h && h < 300) {
      r = x; g = 0; b = c;
    } else if (300 <= h && h < 360) {
      r = c; g = 0; b = x;
    }
    
    const rHex = Math.round((r + m) * 255).toString(16).padStart(2, '0');
    const gHex = Math.round((g + m) * 255).toString(16).padStart(2, '0');
    const bHex = Math.round((b + m) * 255).toString(16).padStart(2, '0');
    
    return `#${rHex}${gHex}${bHex}`;
  };

  // Helper function to convert Hex to HSL
  const hexToHsl = (hex) => {
    const r = parseInt(hex.slice(1, 3), 16) / 255;
    const g = parseInt(hex.slice(3, 5), 16) / 255;
    const b = parseInt(hex.slice(5, 7), 16) / 255;
    
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    let h, s, l = (max + min) / 2;
    
    if (max === min) {
      h = s = 0;
    } else {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      switch (max) {
        case r: h = (g - b) / d + (g < b ? 6 : 0); break;
        case g: h = (b - r) / d + 2; break;
        case b: h = (r - g) / d + 4; break;
      }
      h /= 6;
    }
    
    return {
      h: Math.round(h * 360),
      s: Math.round(s * 100),
      l: Math.round(l * 100)
    };
  };

  // Function to get gradient colors based on selected theme
  const getGradientColors = (theme) => {
    switch (theme) {
      case 'sunset':
        return {
          top: 'linear-gradient(135deg, rgba(255, 107, 107, 0.8) 0%, rgba(255, 165, 0, 0.8) 50%, rgba(255, 69, 0, 0.8) 100%)',
          bottom: 'linear-gradient(135deg, rgba(255, 69, 0, 0.8) 0%, rgba(255, 165, 0, 0.8) 50%, rgba(255, 107, 107, 0.8) 100%)'
        };
      case 'ocean':
        return {
          top: 'linear-gradient(135deg, rgba(64, 224, 208, 0.8) 0%, rgba(0, 191, 255, 0.8) 50%, rgba(30, 144, 255, 0.8) 100%)',
          bottom: 'linear-gradient(135deg, rgba(30, 144, 255, 0.8) 0%, rgba(0, 191, 255, 0.8) 50%, rgba(64, 224, 208, 0.8) 100%)'
        };
      case 'forest':
        return {
          top: 'linear-gradient(135deg, rgba(34, 139, 34, 0.8) 0%, rgba(50, 205, 50, 0.8) 50%, rgba(144, 238, 144, 0.8) 100%)',
          bottom: 'linear-gradient(135deg, rgba(144, 238, 144, 0.8) 0%, rgba(50, 205, 50, 0.8) 50%, rgba(34, 139, 34, 0.8) 100%)'
        };
      case 'neon':
        return {
          top: 'linear-gradient(135deg, rgba(255, 20, 147, 0.8) 0%, rgba(0, 255, 255, 0.8) 50%, rgba(255, 0, 255, 0.8) 100%)',
          bottom: 'linear-gradient(135deg, rgba(255, 0, 255, 0.8) 0%, rgba(0, 255, 255, 0.8) 50%, rgba(255, 20, 147, 0.8) 100%)'
        };
      case 'solid':
        return {
          top: `${solidColor}`,
          bottom: `${solidColor}`
        };
      default:
        return {
          top: 'linear-gradient(135deg, rgba(255, 107, 107, 0.8) 0%, rgba(78, 205, 196, 0.8) 50%, rgba(162, 89, 255, 0.8) 100%)',
          bottom: 'linear-gradient(135deg, rgba(162, 89, 255, 0.8) 0%, rgba(78, 205, 196, 0.8) 50%, rgba(255, 107, 107, 0.8) 100%)'
        };
    }
  };

  // Crop functionality functions
  const startCrop = () => {
    setIsCropping(true);
    // Initialize crop range to full video duration
    setCropStartTime(0);
    setCropEndTime(duration);
    console.log('🎬 Crop mode activated - drag frame edges to crop');
  };

  const applyCrop = () => {
    if (cropStartTime !== null && cropEndTime !== null) {
      const newDuration = cropEndTime - cropStartTime;
      console.log('🎬 Applying crop:', cropStartTime, 'to', cropEndTime, 'duration:', newDuration);
      
      // Update the current clip with new start and end times
      if (clip) {
        const updatedClip = {
          ...clip,
          start_time: cropStartTime,
          end_time: cropEndTime
        };
        
        // Update the duration state
        setDuration(newDuration);
        
        // Show success message
        alert(`Video cropped successfully! New duration: ${newDuration.toFixed(1)}s`);
      }
      
      // Reset crop selection
      setCropStartTime(null);
      setCropEndTime(null);
      setIsCropping(false);
    }
  };

  const cancelCrop = () => {
    setIsCropping(false);
    setCropStartTime(null);
    setCropEndTime(null);
    console.log('🎬 Crop cancelled');
  };

  // Drag crop handlers
  const [isDraggingCropStart, setIsDraggingCropStart] = useState(false);
  const [isDraggingCropEnd, setIsDraggingCropEnd] = useState(false);

  const handleCropStartDrag = (e) => {
    e.preventDefault();
    setIsDraggingCropStart(true);
  };

  const handleCropEndDrag = (e) => {
    e.preventDefault();
    setIsDraggingCropEnd(true);
  };

  const handleCropDragMove = (e) => {
    if (!isDraggingCropStart && !isDraggingCropEnd) return;
    
    // Get the video frames container - use a more reliable selector
    const videoFramesContainer = document.querySelector('.video-frames-container') || 
                                 document.querySelector('[style*="backgroundColor: #2a2a2a"]') ||
                                 document.querySelector('[style*="display: flex"][style*="gap: 2px"]');
    
    if (!videoFramesContainer) {
      console.warn('Could not find video frames container for crop dragging');
      return;
    }
    
    const rect = videoFramesContainer.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    
    // Calculate time based on video frames timeline (928px width)
    // Account for the 60px left margin of the video frames
    const videoFramesLeft = 60; // Left margin of video frames
    const videoFramesWidth = 928; // Total width of video frames area
    
    // Adjust mouse position to video frames area
    const adjustedMouseX = mouseX - videoFramesLeft;
    
    // Only process if mouse is within video frames area
    if (adjustedMouseX >= 0 && adjustedMouseX <= videoFramesWidth) {
      const mousePercent = Math.max(0, Math.min(1, adjustedMouseX / videoFramesWidth));
      const newTime = mousePercent * duration;
      
      if (isDraggingCropStart) {
        const maxStartTime = cropEndTime ? cropEndTime - 1 : duration - 1;
        const clampedTime = Math.min(newTime, maxStartTime);
        setCropStartTime(clampedTime);
        console.log('🎬 Dragging START handle to:', clampedTime.toFixed(1), 's');
      } else if (isDraggingCropEnd) {
        const minEndTime = cropStartTime ? cropStartTime + 1 : 1;
        const clampedTime = Math.max(newTime, minEndTime);
        setCropEndTime(clampedTime);
        console.log('🎬 Dragging END handle to:', clampedTime.toFixed(1), 's');
      }
    }
  };

  const handleCropDragEnd = () => {
    setIsDraggingCropStart(false);
    setIsDraggingCropEnd(false);
  };

  // Global mouse event handlers for crop dragging
  useEffect(() => {
    if (isDraggingCropStart || isDraggingCropEnd) {
      const handleGlobalMouseMove = (e) => {
        handleCropDragMove(e);
      };
      
      const handleGlobalMouseUp = () => {
        handleCropDragEnd();
      };
      
      document.addEventListener('mousemove', handleGlobalMouseMove);
      document.addEventListener('mouseup', handleGlobalMouseUp);
      
      return () => {
        document.removeEventListener('mousemove', handleGlobalMouseMove);
        document.removeEventListener('mouseup', handleGlobalMouseUp);
      };
    }
  }, [isDraggingCropStart, isDraggingCropEnd, cropStartTime, cropEndTime, duration]);

  // Global mouse event handlers for chunk dragging
  useEffect(() => {
    if (isDraggingChunks) {
      const handleGlobalMouseMove = (e) => {
        handleChunkDragMove(e);
      };
      
      const handleGlobalMouseUp = () => {
        handleChunkDragEnd();
      };
      
      document.addEventListener('mousemove', handleGlobalMouseMove);
      document.addEventListener('mouseup', handleGlobalMouseUp);
      
      return () => {
        document.removeEventListener('mousemove', handleGlobalMouseMove);
        document.removeEventListener('mouseup', handleGlobalMouseUp);
      };
    }
  }, [isDraggingChunks, chunkStartX, duration]);

  // Drag and drop handlers for split chunks
  const handleSplitDragStart = (e, split) => {
    setDraggedSplit(split);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', split.id.toString());
  };

  const handleSplitDragOver = (e, targetIndex) => {
    e.preventDefault();
    setDragOverIndex(targetIndex);
  };

  const handleSplitDragLeave = () => {
    setDragOverIndex(null);
  };

  const handleSplitDrop = (e, targetIndex) => {
    e.preventDefault();
    if (!draggedSplit) return;

    const frameDuration = duration / 15;
    const newTime = targetIndex * frameDuration;
    
    // Update the split point with new time
    setSplitPoints(prev => prev.map(split => 
      split.id === draggedSplit.id 
        ? { ...split, time: newTime }
        : split
    ).sort((a, b) => a.time - b.time));

    setDraggedSplit(null);
    setDragOverIndex(null);
  };

  const handleSplitDragEnd = () => {
    setDraggedSplit(null);
    setDragOverIndex(null);
  };

  // Chunk dragging handlers for moving entire split chunks together
  const handleChunkDragStart = (e) => {
    if (splitPoints.length < 2) return; // Need at least 2 splits to form chunks
    
    setIsDraggingChunks(true);
    setChunkStartX(e.clientX);
    setChunkOffset(0);
    e.preventDefault();
  };

  const handleChunkDragMove = (e) => {
    if (!isDraggingChunks || splitPoints.length < 2) return;
    
    const deltaX = e.clientX - chunkStartX;
    const frameWidth = 60; // Width of each frame
    const frameDuration = duration / 15;
    
    // Calculate how many frames to move
    const frameOffset = Math.round(deltaX / frameWidth);
    const timeOffset = frameOffset * frameDuration;
    
    setChunkOffset(timeOffset);
  };

  const handleChunkDragEnd = () => {
    if (!isDraggingChunks || splitPoints.length < 2) return;
    
    // Apply the final offset to all split points
    setSplitPoints(prev => {
      const updatedSplits = prev.map(split => ({
        ...split,
        time: Math.max(0, Math.min(duration, split.time + chunkOffset))
      }));
      
      // Sort by time and ensure minimum spacing
      const sortedSplits = updatedSplits.sort((a, b) => a.time - b.time);
      
      // Ensure minimum spacing between splits (at least 1 frame apart)
      const minSpacing = duration / 15; // 1 frame duration
      const adjustedSplits = [];
      
      for (let i = 0; i < sortedSplits.length; i++) {
        if (i === 0) {
          adjustedSplits.push(sortedSplits[i]);
        } else {
          const prevSplit = adjustedSplits[adjustedSplits.length - 1];
          const currentSplit = sortedSplits[i];
          
          if (currentSplit.time - prevSplit.time >= minSpacing) {
            adjustedSplits.push(currentSplit);
          } else {
            // Adjust to maintain minimum spacing
            adjustedSplits.push({
              ...currentSplit,
              time: prevSplit.time + minSpacing
            });
          }
        }
      }
      
      return adjustedSplits;
    });
    
    setIsDraggingChunks(false);
    setChunkOffset(0);
  };

  // Generate chunks from split points
  const generateChunks = useCallback(() => {
    if (splitPoints.length === 0) {
      setChunks([]);
      return;
    }
    
    const newChunks = [];
    
    // Create first chunk: from start to first split (LEFT CHUNK)
    if (splitPoints.length > 0) {
      newChunks.push({
        id: 'chunk-left',
        startTime: 0,
        endTime: splitPoints[0].time,
        label: 'Left Chunk',
        color: '#4ade80',
        frameStart: 0,
        frameEnd: Math.floor((splitPoints[0].time / duration) * 15)
      });
    }
    
    // Create middle chunks: between splits
    for (let i = 0; i < splitPoints.length - 1; i++) {
      newChunks.push({
        id: `chunk-${i + 1}`,
        startTime: splitPoints[i].time,
        endTime: splitPoints[i + 1].time,
        label: `Chunk ${i + 1}`,
        color: '#ff6b35',
        frameStart: Math.floor((splitPoints[i].time / duration) * 15),
        frameEnd: Math.floor((splitPoints[i + 1].time / duration) * 15)
      });
    }
    
    // Create last chunk: from last split to end (RIGHT CHUNK)
    if (splitPoints.length > 0) {
      newChunks.push({
        id: 'chunk-right',
        startTime: splitPoints[splitPoints.length - 1].time,
        endTime: duration,
        label: 'Right Chunk',
        color: '#8b5cf6',
        frameStart: Math.floor((splitPoints[splitPoints.length - 1].time / duration) * 15),
        frameEnd: 15
      });
    }
    
    setChunks(newChunks);
  }, [splitPoints, duration]);

  // Update chunks whenever split points change
  useEffect(() => {
    generateChunks();
  }, [generateChunks]);

  return (
    <div style={{
      height: '100vh',
      backgroundColor: '#0a0a0a',
      color: '#ffffff',
      display: 'flex',
      flexDirection: 'column',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
    }}>
      {/* Top Bar */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '12px 20px',
        borderBottom: '1px solid #333',
        backgroundColor: '#1a1a1a'
      }}>
        <div>
          <div style={{ fontSize: '18px', fontWeight: '600', marginBottom: '4px' }}>
            {clip?.title || project?.title || "No Title Available"}
          </div>
        </div>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
          <button style={{ background: 'none', border: 'none', color: '#888', fontSize: '20px', cursor: 'pointer' }}>↶</button>
          <button style={{ background: 'none', border: 'none', color: '#888', fontSize: '20px', cursor: 'pointer' }}>↷</button>
          
          {/* Video Display Mode Toggle */}
          <button 
            onClick={() => setVideoDisplayMode(videoDisplayMode === 'shorts' ? 'opusclip' : 'shorts')}
            style={{
              background: videoDisplayMode === 'opusclip' ? '#6366f1' : '#374151',
              color: 'white',
              border: 'none',
              padding: '8px 16px',
              borderRadius: '6px',
              cursor: 'pointer',
              fontWeight: '600',
              fontSize: '12px',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              transition: 'all 0.2s'
            }}
          >
            <span style={{ fontSize: '14px' }}>
              {videoDisplayMode === 'shorts' ? '🎬' : '📹'}
            </span>
            {videoDisplayMode === 'shorts' ? 'Shorts' : 'OpusClip'}
          </button>
          

          
          <button style={{
            background: '#ff6b35',
            color: 'white',
            border: 'none',
            padding: '8px 16px',
            borderRadius: '6px',
            cursor: 'pointer',
            fontWeight: '600'
          }}>
            Save changes
          </button>
          <button style={{
            background: '#4ade80',
            color: 'white',
            border: 'none',
            padding: '8px 16px',
            borderRadius: '6px',
            cursor: 'pointer',
            fontWeight: '600'
          }}>
            Export
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        {/* Left Panel - Transcript or Captions */}
        <div style={{
          width: '300px',
          backgroundColor: '#1a1a1a',
          borderRight: '1px solid #333',
          padding: '20px',
          overflowY: 'auto'
        }}>
          {false ? (
            <div style={{
              width: '100%',
              height: '100%'
            }}>
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '20px'
              }}>
                <button
                  onClick={() => setShowFaceTracking(false)}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#888',
                    fontSize: '20px',
                    cursor: 'pointer',
                    padding: '0'
                  }}
                >
                  ×
                </button>
              </div>

              {/* Browser Compatibility Status */}
              <div style={{
                background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.1) 0%, rgba(59, 130, 246, 0.05) 100%)',
                border: '1px solid rgba(59, 130, 246, 0.3)',
                borderRadius: '12px',
                padding: '20px',
                marginBottom: '20px'
              }}>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  marginBottom: '16px'
                }}>
                  <span style={{
                    fontSize: '16px',
                    fontWeight: '600',
                    color: '#3b82f6'
                  }}>
                    🌐 Browser Compatibility
                  </span>
                </div>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}>
                    <span style={{ fontSize: '14px', color: '#888' }}>Compatibility Mode:</span>
                    <span style={{ 
                      fontSize: '14px', 
                      fontWeight: '600', 
                      color: videoPlayerRef.current?.compatibilityMode === 'full' ? '#10b981' : 
                             videoPlayerRef.current?.compatibilityMode === 'limited' ? '#f59e0b' : 
                             videoPlayerRef.current?.compatibilityMode === 'basic' ? '#f97316' : '#ef4444'
                    }}>
                      {videoPlayerRef.current?.compatibilityMode === 'full' ? '🚀 Full Support' : 
                       videoPlayerRef.current?.compatibilityMode === 'limited' ? '⚡ Limited Support' : 
                       videoPlayerRef.current?.compatibilityMode === 'basic' ? '🔧 Basic Support' : '⚠️ Fallback Mode'}
                    </span>
                  </div>
                  
                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}>
                    <span style={{ fontSize: '14px', color: '#888' }}>WebGL Support:</span>
                    <span style={{ 
                      fontSize: '14px', 
                      fontWeight: '600', 
                      color: videoPlayerRef.current?.browserCapabilities?.webgl2 ? '#10b981' : 
                             videoPlayerRef.current?.browserCapabilities?.webgl ? '#f59e0b' : '#ef4444'
                    }}>
                      {videoPlayerRef.current?.browserCapabilities?.webgl2 ? '✅ WebGL 2.0' : 
                       videoPlayerRef.current?.browserCapabilities?.webgl ? '⚠️ WebGL 1.0' : '❌ Not Supported'}
                    </span>
                  </div>
                  
                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}>
                    <span style={{ fontSize: '14px', color: '#888' }}>WebAssembly:</span>
                    <span style={{ 
                      fontSize: '14px', 
                      fontWeight: '600', 
                      color: videoPlayerRef.current?.browserCapabilities?.webAssembly ? '#10b981' : '#ef4444'
                    }}>
                      {videoPlayerRef.current?.browserCapabilities?.webAssembly ? '✅ Supported' : '❌ Not Supported'}
                    </span>
                  </div>
                  
                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}>
                    <span style={{ fontSize: '14px', color: '#888' }}>SIMD Support:</span>
                    <span style={{ 
                      fontSize: '14px', 
                      fontWeight: '600', 
                      color: videoPlayerRef.current?.browserCapabilities?.simd ? '#10b981' : '#f59e0b'
                    }}>
                      {videoPlayerRef.current?.browserCapabilities?.simd ? '✅ Available' : '⚠️ Limited'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Face Tracking Status */}
              <div style={{
                background: 'linear-gradient(135deg, rgba(74, 222, 128, 0.1) 0%, rgba(74, 222, 128, 0.05) 100%)',
                border: '1px solid rgba(74, 222, 128, 0.3)',
                borderRadius: '12px',
                padding: '20px',
                marginBottom: '20px'
              }}>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  marginBottom: '16px'
                }}>
                  <div style={{
                    width: '12px',
                    height: '12px',
                    borderRadius: '50%',
                    background: videoPlayerRef.current?.facePosition?.confidence > 0.1 ? '#4ade80' : '#888',
                    animation: videoPlayerRef.current?.facePosition?.confidence > 0.1 ? 'pulse 1s infinite' : 'none'
                  }}></div>
                  <span style={{
                    fontSize: '16px',
                    fontWeight: '600',
                    color: videoPlayerRef.current?.facePosition?.confidence > 0.1 ? '#4ade80' : '#888'
                  }}>
                    {videoPlayerRef.current?.facePosition?.confidence > 0.1 ? 'Active' : 'Inactive'}
                  </span>
                </div>
                
                {videoPlayerRef.current?.facePosition?.confidence > 0.5 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <div style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center'
                    }}>
                      <span style={{ fontSize: '14px', color: '#888' }}>Tracking Mode:</span>
                      <span style={{ 
                        fontSize: '14px', 
                        fontWeight: '600', 
                        color: videoPlayerRef.current?.trackingMode === 'mediapipe' ? '#6366f1' : 
                               videoPlayerRef.current?.trackingMode === 'canvas' ? '#8b5cf6' :
                               videoPlayerRef.current?.trackingMode === 'orientation' ? '#06b6d4' :
                               videoPlayerRef.current?.trackingMode === 'static' ? '#f59e0b' :
                               videoPlayerRef.current?.trackingMode === 'mouse' ? '#f59e0b' : '#888'
                      }}>
                        {videoPlayerRef.current?.trackingMode === 'mediapipe' ? '🎯 MediaPipe AI' : 
                         videoPlayerRef.current?.trackingMode === 'canvas' ? '🎨 Canvas Motion' :
                         videoPlayerRef.current?.trackingMode === 'orientation' ? '📱 Device Orientation' :
                         videoPlayerRef.current?.trackingMode === 'static' ? '📍 Static Position' :
                         videoPlayerRef.current?.trackingMode === 'mouse' ? '🖱️ Mouse Tracking' : '❓ Unknown'}
                      </span>
                    </div>
                    <div style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center'
                    }}>
                      <span style={{ fontSize: '14px', color: '#888' }}>X Position:</span>
                      <span style={{ fontSize: '14px', fontWeight: '600', color: '#4ade80' }}>
                        {Math.round((videoPlayerRef.current?.facePosition?.x || 0) * 100)}%
                      </span>
                    </div>
                    <div style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center'
                    }}>
                      <span style={{ fontSize: '14px', color: '#888' }}>Y Position:</span>
                      <span style={{ fontSize: '14px', fontWeight: '600', color: '#4ade80' }}>
                        {Math.round((videoPlayerRef.current?.facePosition?.y || 0) * 100)}%
                      </span>
                    </div>
                    <div style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center'
                    }}>
                      <span style={{ fontSize: '14px', color: '#888' }}>Confidence:</span>
                      <span style={{ fontSize: '14px', fontWeight: '600', color: '#4ade80' }}>
                        {Math.round((videoPlayerRef.current?.facePosition?.confidence || 0) * 100)}%
                      </span>
                    </div>
                  </div>
                ) : (
                  <div style={{
                    fontSize: '14px',
                    color: '#888',
                    textAlign: 'center',
                    padding: '20px 0'
                  }}>
                    {faceTrackingEnabled ? 'Waiting for face detection...' : 'Face tracking is disabled'}
                  </div>
                )}
              </div>

              {/* Face Tracking Controls */}
              <div style={{
                background: '#2a2a2a',
                border: '1px solid #404040',
                borderRadius: '12px',
                padding: '20px'
              }}>
                <h4 style={{
                  margin: '0 0 16px 0',
                  fontSize: '16px',
                  fontWeight: '600',
                  color: '#ffffff'
                }}>
                  Controls
                </h4>
                
                
                <div style={{
                  fontSize: '12px',
                  color: '#888',
                  lineHeight: '1.4',
                  marginBottom: '16px'
                }}>
                  Face tracking automatically follows faces in your short video. 
                  The green dot shows where faces are detected in real-time.
                </div>
                
                {/* Tracking Mode Information */}
                <div style={{
                  background: 'rgba(0, 0, 0, 0.2)',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  borderRadius: '8px',
                  padding: '12px',
                  fontSize: '11px',
                  color: '#aaa',
                  lineHeight: '1.4'
                }}>
                  <div style={{ fontWeight: '600', marginBottom: '8px', color: '#ccc' }}>
                    📋 Tracking Modes Explained:
                  </div>
                  <div style={{ marginBottom: '4px' }}>
                    <span style={{ color: '#6366f1' }}>🎯 MediaPipe AI:</span> Advanced AI face detection (best quality)
                  </div>
                  <div style={{ marginBottom: '4px' }}>
                    <span style={{ color: '#8b5cf6' }}>🎨 Canvas Motion:</span> Motion-based tracking (good fallback)
                  </div>
                  <div style={{ marginBottom: '4px' }}>
                    <span style={{ color: '#06b6d4' }}>📱 Device Orientation:</span> Mobile device sensors
                  </div>
                  <div style={{ marginBottom: '4px' }}>
                    <span style={{ color: '#f59e0b' }}>📍 Static Position:</span> Basic positioning (last resort)
                  </div>
                  <div style={{ marginBottom: '4px' }}>
                    <span style={{ color: '#f59e0b' }}>🖱️ Mouse Tracking:</span> Manual mouse control
                  </div>
                </div>
              </div>
            </div>
          ) : showCaptions ? (
            <div style={{
              width: '100%',
              height: '100%'
            }}>
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '20px'
              }}>
                <h3 style={{ margin: 0, fontSize: '18px', fontWeight: '600', color: '#ffffff' }}>Captions</h3>
                <button
                  onClick={() => setShowCaptions(false)}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#888',
                    fontSize: '20px',
                    cursor: 'pointer',
                    padding: '0'
                  }}
                >
                  ×
                </button>
              </div>

              {/* Tab Navigation */}
              <div style={{
                display: 'flex',
                borderBottom: '1px solid #404040',
                marginBottom: '20px'
              }}>
                <button
                  onClick={() => setActiveCaptionTab('presets')}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: activeCaptionTab === 'presets' ? '#ffffff' : '#888',
                    padding: '12px 20px',
                    fontSize: '14px',
                    fontWeight: '600',
                    cursor: 'pointer',
                    borderBottom: activeCaptionTab === 'presets' ? '2px solid #4ade80' : 'none'
                  }}
                >
                  Presets
                </button>
                <button
                  onClick={() => setActiveCaptionTab('font')}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: activeCaptionTab === 'font' ? '#ffffff' : '#888',
                    padding: '12px 20px',
                    fontSize: '14px',
                    fontWeight: '600',
                    cursor: 'pointer',
                    borderBottom: activeCaptionTab === 'font' ? '2px solid #4ade80' : 'none'
                  }}
                >
                  Font
                </button>
                <button
                  onClick={() => setActiveCaptionTab('position')}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: activeCaptionTab === 'position' ? '#ffffff' : '#888',
                    padding: '12px 20px',
                    fontSize: '14px',
                    fontWeight: '600',
                    cursor: 'pointer',
                    borderBottom: activeCaptionTab === 'position' ? '2px solid #4ade80' : 'none'
                  }}
                >
                  Position
                </button>
              </div>

              {/* Tab Content */}
              {activeCaptionTab === 'presets' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {/* TO GET STARTED */}
                  <div style={{
                    background: '#2a2a2a',
                    border: '1px solid #404040',
                    borderRadius: '8px',
                    padding: '16px',
                    cursor: 'pointer',
                    transition: 'all 0.2s'
                  }}
                  onMouseEnter={(e) => e.target.style.background = '#404040'}
                  onMouseLeave={(e) => e.target.style.background = '#2a2a2a'}
                  >
                    <div style={{
                      fontSize: '18px',
                      fontWeight: 'bold',
                      textAlign: 'center',
                      textShadow: '2px 2px 0px #000, -2px -2px 0px #000, 2px -2px 0px #000, -2px 2px 0px #000'
                    }}>
                      <span style={{ color: '#4ade80' }}>TO</span>
                      <span style={{ color: '#ffffff' }}> GET STARTED</span>
                    </div>
                  </div>

                  {/* Karaoke */}
                  <div style={{
                    background: '#2a2a2a',
                    border: '1px solid #404040',
                    borderRadius: '8px',
                    padding: '16px',
                    cursor: 'pointer',
                    transition: 'all 0.2s'
                  }}
                  onMouseEnter={(e) => e.target.style.background = '#404040'}
                  onMouseLeave={(e) => e.target.style.background = '#2a2a2a'}
                  >
                    <div style={{
                      fontSize: '18px',
                      fontWeight: '600',
                      textAlign: 'center',
                      color: '#ffffff'
                    }}>
                      Karaoke
                    </div>
                  </div>

                  {/* CHOOSE A STYLE */}
                  <div style={{
                    background: '#2a2a2a',
                    border: '1px solid #404040',
                    borderRadius: '8px',
                    padding: '16px',
                    cursor: 'pointer',
                    transition: 'all 0.2s'
                  }}
                  onMouseEnter={(e) => e.target.style.background = '#404040'}
                  onMouseLeave={(e) => e.target.style.background = '#2a2a2a'}
                  >
                    <div style={{
                      fontSize: '18px',
                      fontWeight: 'bold',
                      textAlign: 'center',
                      textShadow: '2px 2px 0px #000, -2px -2px 0px #000, 2px -2px 0px #000, -2px 2px 0px #000'
                    }}>
                      <span style={{ color: '#ffffff' }}>CHOOSE A</span>
                      <span style={{ color: '#4ade80' }}> STYLE</span>
                    </div>
                  </div>

                  {/* Beasty */}
                  <div style={{
                    background: '#2a2a2a',
                    border: '1px solid #404040',
                    borderRadius: '8px',
                    padding: '16px',
                    cursor: 'pointer',
                    transition: 'all 0.2s'
                  }}
                  onMouseEnter={(e) => e.target.style.background = '#404040'}
                  onMouseLeave={(e) => e.target.style.background = '#2a2a2a'}
                  >
                    <div style={{
                      fontSize: '18px',
                      fontWeight: '600',
                      textAlign: 'center',
                      color: '#ffffff'
                    }}>
                      Beasty
                    </div>
                  </div>

                  {/* to get started (disabled) */}
                  <div style={{
                    background: '#404040',
                    border: '1px solid #555',
                    borderRadius: '8px',
                    padding: '16px',
                    cursor: 'not-allowed',
                    opacity: '0.6'
                  }}>
                    <div style={{
                      fontSize: '18px',
                      fontWeight: 'bold',
                      textAlign: 'center',
                      textShadow: '1px 1px 0px #000, -1px -1px 0px #000, 1px -1px 0px #000, -1px 1px 0px #000'
                    }}>
                      <span style={{ color: '#888' }}>to get</span>
                      <span style={{ color: '#aaa' }}> started</span>
                    </div>
                  </div>

                  {/* Deep Diver */}
                  <div style={{
                    background: '#2a2a2a',
                    border: '1px solid #404040',
                    borderRadius: '8px',
                    padding: '16px',
                    cursor: 'pointer',
                    transition: 'all 0.2s'
                  }}
                  onMouseEnter={(e) => e.target.style.background = '#404040'}
                  onMouseLeave={(e) => e.target.style.background = '#2a2a2a'}
                  >
                    <div style={{
                      fontSize: '18px',
                      fontWeight: '600',
                      textAlign: 'center',
                      color: '#ffffff'
                    }}>
                      Deep Diver
                    </div>
                  </div>

                  {/* TO GET STARTED (variant) */}
                  <div style={{
                    background: '#2a2a2a',
                    border: '1px solid #404040',
                    borderRadius: '8px',
                    padding: '16px',
                    cursor: 'pointer',
                    transition: 'all 0.2s'
                  }}
                  onMouseEnter={(e) => e.target.style.background = '#404040'}
                  onMouseLeave={(e) => e.target.style.background = '#2a2a2a'}
                  >
                    <div style={{
                      fontSize: '18px',
                      fontWeight: 'bold',
                      textAlign: 'center',
                      textShadow: '2px 2px 0px #000, -2px -2px 0px #000, 2px -2px 0px #000, -2px 2px 0px #000'
                    }}>
                      <span style={{ color: '#4ade80' }}>TO</span>
                      <span style={{ color: '#555' }}> GET STARTED</span>
                    </div>
                  </div>
                </div>
              )}

              {activeCaptionTab === 'font' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                  {/* Font settings section */}
                  <div style={{
                    background: '#2a2a2a',
                    border: '1px solid #404040',
                    borderRadius: '8px',
                    padding: '20px'
                  }}>
                    <div style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: '20px'
                    }}>
                      <h4 style={{ margin: 0, fontSize: '16px', fontWeight: '600', color: '#ffffff' }}>Font settings</h4>
                      <span style={{ color: '#888', fontSize: '16px' }}>⌃</span>
                    </div>

                    {/* Font Family */}
                    <div style={{ marginBottom: '20px' }}>
                      <label style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: '#b0b0b0', marginBottom: '8px' }}>Font Family</label>
                      <select
                        value={fontFamily}
                        onChange={(e) => setFontFamily(e.target.value)}
                        style={{
                          width: '100%',
                          padding: '12px',
                          border: '1px solid #404040',
                          borderRadius: '8px',
                          fontSize: '14px',
                          backgroundColor: '#1a1a1a',
                          color: '#ffffff',
                          cursor: 'pointer'
                        }}
                      >
                        <option value="Montserrat">Montserrat</option>
                        <option value="Arial">Arial</option>
                        <option value="Helvetica">Helvetica</option>
                        <option value="Times New Roman">Times New Roman</option>
                        <option value="Georgia">Georgia</option>
                        <option value="Verdana">Verdana</option>
                        <option value="Roboto">Roboto</option>
                        <option value="Open Sans">Open Sans</option>
                      </select>
                    </div>

                    {/* Font Color and Size */}
                    <div style={{ marginBottom: '20px' }}>
                      <label style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: '#b0b0b0', marginBottom: '8px' }}>Font Color and Size</label>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div
                          style={{
                            width: '24px',
                            height: '24px',
                            borderRadius: '50%',
                            backgroundColor: fontColor,
                            border: '2px solid #404040',
                            cursor: 'pointer'
                          }}
                          onClick={() => {
                            const input = document.createElement('input');
                            input.type = 'color';
                            input.value = fontColor;
                            input.onchange = (e) => setFontColor(e.target.value);
                            input.click();
                          }}
                        />
                        <input
                          type="text"
                          value={`${fontSize} px`}
                          onChange={(e) => {
                            const value = parseInt(e.target.value.replace(' px', ''));
                            if (!isNaN(value) && value > 0) setFontSize(value);
                          }}
                          style={{
                            flex: 1,
                            padding: '8px 12px',
                            border: '1px solid #404040',
                            borderRadius: '6px',
                            backgroundColor: '#1a1a1a',
                            color: '#ffffff',
                            fontSize: '14px'
                          }}
                        />
                        <select
                          value={fontColorName}
                          onChange={(e) => {
                            setFontColorName(e.target.value);
                            const colorMap = {
                              'White': '#ffffff',
                              'Black': '#000000',
                              'Red': '#ff0000',
                              'Blue': '#0000ff',
                              'Green': '#00ff00',
                              'Yellow': '#ffff00'
                            };
                            setFontColor(colorMap[e.target.value] || '#ffffff');
                          }}
                          style={{
                            padding: '8px 12px',
                            border: '1px solid #404040',
                            borderRadius: '6px',
                            backgroundColor: '#1a1a1a',
                            color: '#ffffff',
                            fontSize: '14px',
                            cursor: 'pointer'
                          }}
                        >
                          <option value="White">White</option>
                          <option value="Black">Black</option>
                          <option value="Red">Red</option>
                          <option value="Blue">Blue</option>
                          <option value="Green">Green</option>
                          <option value="Yellow">Yellow</option>
                        </select>
                      </div>
                    </div>

                    {/* Decoration */}
                    <div style={{ marginBottom: '20px' }}>
                      <label style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: '#b0b0b0', marginBottom: '8px' }}>Decoration</label>
                      <div style={{ display: 'flex', gap: '12px' }}>
                        <button
                          onClick={() => setIsItalic(!isItalic)}
                          style={{
                            background: isItalic ? '#4ade80' : '#1a1a1a',
                            border: '1px solid #404040',
                            borderRadius: '6px',
                            padding: '8px 12px',
                            color: isItalic ? '#000000' : '#ffffff',
                            fontSize: '16px',
                            fontWeight: 'bold',
                            cursor: 'pointer',
                            transition: 'all 0.2s'
                          }}
                        >
                          I
                        </button>
                        <button
                          onClick={() => setIsUnderlined(!isUnderlined)}
                          style={{
                            background: isUnderlined ? '#4ade80' : '#1a1a1a',
                            border: '1px solid #404040',
                            borderRadius: '6px',
                            padding: '8px 12px',
                            color: isUnderlined ? '#000000' : '#ffffff',
                            fontSize: '16px',
                            fontWeight: 'bold',
                            cursor: 'pointer',
                            transition: 'all 0.2s'
                          }}
                        >
                          U
                        </button>
                      </div>
                    </div>

                    {/* Uppercase */}
                    <div style={{ marginBottom: '20px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <label style={{ fontSize: '14px', fontWeight: '500', color: '#b0b0b0' }}>Uppercase</label>
                        <button
                          onClick={() => setIsUppercase(!isUppercase)}
                          style={{
                            width: '40px',
                            height: '20px',
                            background: isUppercase ? '#4ade80' : '#404040',
                            border: 'none',
                            borderRadius: '10px',
                            cursor: 'pointer',
                            position: 'relative',
                            transition: 'all 0.2s'
                          }}
                        >
                          <div style={{
                            position: 'absolute',
                            top: '2px',
                            left: isUppercase ? '22px' : '2px',
                            width: '16px',
                            height: '16px',
                            backgroundColor: '#ffffff',
                            borderRadius: '50%',
                            transition: 'all 0.2s'
                          }} />
                        </button>
                      </div>
                    </div>

                    {/* Font stroke */}
                    <div>
                      <label style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: '#b0b0b0', marginBottom: '8px' }}>Font stroke</label>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div
                          style={{
                            width: '24px',
                            height: '24px',
                            borderRadius: '50%',
                            backgroundColor: fontStrokeColor,
                            border: '2px solid #404040',
                            cursor: 'pointer'
                          }}
                          onClick={() => {
                            const input = document.createElement('input');
                            input.type = 'color';
                            input.value = fontStrokeColor;
                            input.onchange = (e) => setFontStrokeColor(e.target.value);
                            input.click();
                          }}
                        />
                        <input
                          type="text"
                          value={`${fontStrokeWidth} px`}
                          onChange={(e) => {
                            const value = parseInt(e.target.value.replace(' px', ''));
                            if (!isNaN(value) && value >= 0) setFontStrokeWidth(value);
                          }}
                          style={{
                            flex: 1,
                            padding: '8px 12px',
                            border: '1px solid #404040',
                            borderRadius: '6px',
                            backgroundColor: '#1a1a1a',
                            color: '#ffffff',
                            fontSize: '14px'
                          }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeCaptionTab === 'position' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                  {/* Position settings section */}
                  <div style={{
                    background: '#2a2a2a',
                    border: '1px solid #404040',
                    borderRadius: '8px',
                    padding: '20px'
                  }}>
                    <div style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: '20px'
                    }}>
                      <h4 style={{ margin: 0, fontSize: '16px', fontWeight: '600', color: '#ffffff' }}>Position settings</h4>
                      <span style={{ color: '#888', fontSize: '16px' }}>⌃</span>
                    </div>

                    {/* Caption Position */}
                    <div style={{ marginBottom: '20px' }}>
                      <label style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: '#b0b0b0', marginBottom: '8px' }}>Caption Position</label>
                      <div style={{
                        display: 'flex',
                        gap: '8px',
                        justifyContent: 'space-between'
                      }}>
                        <button style={{
                          background: '#4ade80',
                          border: '1px solid #404040',
                          borderRadius: '6px',
                          padding: '8px 12px',
                          color: '#000000',
                          fontSize: '14px',
                          fontWeight: 'bold',
                          cursor: 'pointer',
                          flex: 1
                        }}>
                          Top
                        </button>
                        <button style={{
                          background: '#1a1a1a',
                          border: '1px solid #404040',
                          borderRadius: '6px',
                          padding: '8px 12px',
                          color: '#ffffff',
                          fontSize: '14px',
                          fontWeight: 'bold',
                          cursor: 'pointer',
                          flex: 1
                        }}>
                          Middle
                        </button>
                        <button style={{
                          background: '#1a1a1a',
                          border: '1px solid #404040',
                          borderRadius: '6px',
                          padding: '8px 12px',
                          color: '#ffffff',
                          fontSize: '14px',
                          fontWeight: 'bold',
                          cursor: 'pointer',
                          flex: 1
                        }}>
                          Bottom
                        </button>
                      </div>
                    </div>

                    {/* X Position */}
                    <div style={{ marginBottom: '20px' }}>
                      <label style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: '#b0b0b0', marginBottom: '8px' }}>X Position</label>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <input
                          type="range"
                          min="-100"
                          max="100"
                          defaultValue="0"
                          style={{
                            flex: 1,
                            height: '6px',
                            borderRadius: '3px',
                            background: '#404040',
                            outline: 'none',
                            cursor: 'pointer'
                          }}
                        />
                        <span style={{ color: '#ffffff', fontSize: '14px', minWidth: '40px', textAlign: 'center' }}>0</span>
                      </div>
                    </div>

                    {/* Y Position */}
                    <div style={{ marginBottom: '20px' }}>
                      <label style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: '#b0b0b0', marginBottom: '8px' }}>Y Position</label>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <input
                          type="range"
                          min="-100"
                          max="100"
                          defaultValue="0"
                          style={{
                            flex: 1,
                            height: '6px',
                            borderRadius: '3px',
                            background: '#404040',
                            outline: 'none',
                            cursor: 'pointer'
                          }}
                        />
                        <span style={{ color: '#ffffff', fontSize: '14px', minWidth: '40px', textAlign: 'center' }}>0</span>
                      </div>
                    </div>

                    {/* Margin */}
                    <div style={{ marginBottom: '20px' }}>
                      <label style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: '#b0b0b0', marginBottom: '8px' }}>Margin</label>
                      <input
                        type="text"
                        placeholder="20 px"
                        style={{
                          width: '100%',
                          padding: '8px 12px',
                          border: '1px solid #404040',
                          borderRadius: '6px',
                          backgroundColor: '#1a1a1a',
                          color: '#ffffff',
                          fontSize: '14px'
                        }}
                      />
                    </div>

                    {/* Alignment */}
                    <div>
                      <label style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: '#b0b0b0', marginBottom: '8px' }}>Text Alignment</label>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button style={{
                          background: '#4ade80',
                          border: '1px solid #404040',
                          borderRadius: '6px',
                          padding: '8px 12px',
                          color: '#000000',
                          fontSize: '14px',
                          fontWeight: 'bold',
                          cursor: 'pointer'
                        }}>
                          Left
                        </button>
                        <button style={{
                          background: '#1a1a1a',
                          border: '1px solid #404040',
                          borderRadius: '6px',
                          padding: '8px 12px',
                          color: '#ffffff',
                          fontSize: '14px',
                          fontWeight: 'bold',
                          cursor: 'pointer'
                        }}>
                          Center
                        </button>
                        <button style={{
                          background: '#1a1a1a',
                          border: '1px solid #404040',
                          borderRadius: '6px',
                          padding: '8px 12px',
                          color: '#ffffff',
                          fontSize: '14px',
                          fontWeight: 'bold',
                          cursor: 'pointer'
                        }}>
                          Right
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : showText ? (
            <div style={{
              width: '100%',
              height: '100%'
            }}>
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '20px'
              }}>
                <h3 style={{ margin: 0, fontSize: '18px', fontWeight: '600', color: '#ffffff' }}>Text Overlays</h3>
                <button
                  onClick={() => setShowText(false)}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#888',
                    fontSize: '20px',
                    cursor: 'pointer',
                    padding: '0'
                  }}
                >
                  ×
                </button>
              </div>
              
              {/* Add Text Input */}
              <div style={{ marginBottom: '20px' }}>
                <div style={{
                  display: 'flex',
                  gap: '8px',
                  marginBottom: '12px'
                }}>
                  <input
                    type="text"
                    value={textContent}
                    onChange={(e) => setTextContent(e.target.value)}
                    placeholder="Enter text overlay..."
                    style={{
                      flex: 1,
                      padding: '8px 12px',
                      backgroundColor: '#2a2a2a',
                      border: '1px solid #404040',
                      borderRadius: '6px',
                      color: '#ffffff',
                      fontSize: '14px'
                    }}
                    onKeyPress={(e) => e.key === 'Enter' && handleAddText()}
                  />
                <button
                    onClick={handleAddText}
                  style={{
                      background: '#4ade80',
                    color: '#ffffff',
                    border: 'none',
                      padding: '8px 12px',
                    borderRadius: '6px',
                    cursor: 'pointer',
                      fontSize: '14px',
                      fontWeight: '600'
                  }}
                >
                    Add
                </button>
                </div>
                <div style={{ fontSize: '12px', color: '#888' }}>
                  Current time: {formatTime(currentTime)}
                </div>
              </div>

              {/* Text Elements List */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {textElements.map((textElement) => (
                  <div key={textElement.id} style={{
                    background: '#2a2a2a',
                    border: '1px solid #404040',
                    borderRadius: '6px',
                    padding: '12px',
                    position: 'relative'
                  }}>
                    <div style={{ marginBottom: '8px' }}>
                      <span style={{ fontSize: '12px', color: '#888' }}>
                        {formatTime(textElement.startTime)} - {formatTime(textElement.endTime)}
                      </span>
                      <button
                        onClick={() => handleDeleteText(textElement.id)}
                        style={{
                          position: 'absolute',
                          top: '8px',
                          right: '8px',
                          background: '#ff4757',
                          color: '#ffffff',
                          border: 'none',
                          borderRadius: '4px',
                          width: '20px',
                          height: '20px',
                          cursor: 'pointer',
                          fontSize: '12px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}
                      >
                        ×
                      </button>
                      </div>
                    <div style={{ 
                      color: textElement.color,
                      fontFamily: textElement.fontFamily,
                      fontSize: `${textElement.fontSize}px`
                    }}>
                      {textElement.text}
                    </div>
                  </div>
                ))}
                {textElements.length === 0 && (
                  <div style={{
                    textAlign: 'center',
                    color: '#888',
                    fontSize: '14px',
                    padding: '20px'
                  }}>
                    No text overlays added yet. Add your first text above.
                  </div>
                )}
              </div>
            </div>
          ) : showMusic ? (
            <div style={{
              width: '100%',
              height: '100%'
            }}>
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '20px'
              }}>
                <h3 style={{ margin: 0, fontSize: '18px', fontWeight: '600', color: '#ffffff' }}>Music</h3>
                <button
                  onClick={() => setShowMusic(false)}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#888',
                    fontSize: '20px',
                    cursor: 'pointer',
                    padding: '0'
                  }}
                >
                  ×
                </button>
              </div>

              {/* Upload Music Section */}
              <div style={{
                background: '#2a2a2a',
                border: '1px solid #404040',
                borderRadius: '8px',
                padding: '20px',
                marginBottom: '20px'
              }}>
                <h4 style={{ margin: '0 0 16px 0', fontSize: '16px', fontWeight: '600', color: '#ffffff' }}>Upload Music</h4>
                
                {/* Upload Button */}
                <button
                  onClick={() => document.getElementById('music-file-input').click()}
                  style={{
                    width: '100%',
                    background: '#2a2a2a',
                    border: '1px solid #404040',
                    borderRadius: '8px',
                    padding: '16px',
                    color: '#ffffff',
                    fontSize: '14px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '12px',
                    transition: 'all 0.2s',
                    marginBottom: '16px'
                  }}
                  onMouseEnter={(e) => e.target.style.background = '#404040'}
                  onMouseLeave={(e) => e.target.style.background = '#2a2a2a'}
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M7 10l5 5 5-5M12 15V3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                  Upload
                </button>

                {/* Hidden file input */}
                <input
                  id="music-file-input"
                  type="file"
                  accept="audio/*"
                  onChange={handleMusicFileChange}
                  style={{ display: 'none' }}
                />

                {/* Selected file info */}
                {musicFile && (
                  <div style={{
                    background: '#1a1a1a',
                    border: '1px solid #404040',
                    borderRadius: '6px',
                    padding: '12px',
                    marginBottom: '16px'
                  }}>
                    <div style={{ fontSize: '14px', color: '#ffffff', marginBottom: '8px' }}>
                      Selected: {musicFile.name}
                    </div>
                    <button
                      onClick={handleAddMusic}
                      style={{
                        background: '#4ade80',
                        color: '#000000',
                        border: 'none',
                        borderRadius: '6px',
                        padding: '8px 16px',
                        fontSize: '14px',
                        fontWeight: '600',
                        cursor: 'pointer'
                      }}
                    >
                      Add to Timeline
                    </button>
                  </div>
                )}

                {/* Volume Control */}
                <div style={{ marginBottom: '16px' }}>
                  <label style={{ display: 'block', fontSize: '14px', color: '#b0b0b0', marginBottom: '8px' }}>
                    Volume: {musicVolume}%
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={musicVolume}
                    onChange={(e) => setMusicVolume(parseInt(e.target.value))}
                    style={{
                      width: '100%',
                      height: '6px',
                      borderRadius: '3px',
                      background: '#404040',
                      outline: 'none',
                      cursor: 'pointer'
                    }}
                  />
                </div>
              </div>

              {/* Music Tracks List */}
              <div style={{
                background: '#2a2a2a',
                border: '1px solid #404040',
                borderRadius: '8px',
                padding: '20px'
              }}>
                <h4 style={{ margin: '0 0 16px 0', fontSize: '16px', fontWeight: '600', color: '#ffffff' }}>Music Tracks</h4>
                
                {musicTracks.length === 0 ? (
                  <div style={{
                    textAlign: 'center',
                    color: '#888',
                    fontSize: '14px',
                    padding: '20px'
                  }}>
                    No music tracks added yet. Upload music above to get started.
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {musicTracks.map((track) => (
                      <div
                        key={track.id}
                        style={{
                          background: '#1a1a1a',
                          border: '1px solid #404040',
                          borderRadius: '6px',
                          padding: '12px',
                          position: 'relative'
                        }}
                      >
                        <div style={{ fontSize: '14px', color: '#ffffff', marginBottom: '8px' }}>
                          {track.name}
                        </div>
                        <div style={{ fontSize: '12px', color: '#888', marginBottom: '8px' }}>
                          {formatTime(track.startTime)} - {formatTime(track.endTime)}
                        </div>
                        <div style={{ fontSize: '12px', color: '#888', marginBottom: '8px' }}>
                          Volume: {track.volume}%
                        </div>
                        <button
                          onClick={() => handleDeleteMusic(track.id)}
                          style={{
                            position: 'absolute',
                            top: '8px',
                            right: '8px',
                            background: '#ff4757',
                            color: '#ffffff',
                            border: 'none',
                            borderRadius: '4px',
                            width: '20px',
                            height: '20px',
                            cursor: 'pointer',
                            fontSize: '12px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : showUploads ? (
            <div style={{
              width: '100%',
              height: '100%'
            }}>
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '20px'
              }}>
                <h3 style={{ margin: 0, fontSize: '18px', fontWeight: '600', color: '#ffffff' }}>Uploads</h3>
                <button
                  onClick={() => setShowUploads(false)}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#888',
                    fontSize: '20px',
                    cursor: 'pointer',
                    padding: '0'
                  }}
                >
                  ×
                </button>
              </div>

              {/* Drag & Drop Upload Area */}
              <div style={{
                background: '#2a2a2a',
                border: '2px dashed #404040',
                borderRadius: '8px',
                padding: '40px 20px',
                marginBottom: '20px',
                textAlign: 'center',
                cursor: 'pointer',
                transition: 'all 0.2s'
              }}
              onMouseEnter={(e) => e.target.style.borderColor = '#666'}
              onMouseLeave={(e) => e.target.style.borderColor = '#404040'}
              onClick={() => document.getElementById('uploads-file-input').click()}
              >
                {/* Cloud Upload Icon */}
                <svg 
                  width="48" 
                  height="48" 
                  viewBox="0 0 24 24" 
                  fill="none" 
                  xmlns="http://www.w3.org/2000/svg"
                  style={{ marginBottom: '16px' }}
                >
                  <path 
                    d="M7 10l5 5 5-5M12 15V3" 
                    stroke="currentColor" 
                    strokeWidth="2" 
                    strokeLinecap="round" 
                    strokeLinejoin="round"
                  />
                </svg>
                
                {/* Upload Text */}
                <div style={{
                  fontSize: '16px',
                  color: '#ffffff',
                  fontWeight: '500',
                  marginBottom: '8px'
                }}>
                  Drag files here or click to upload
                </div>
              </div>

              {/* Hidden file input */}
              <input
                id="uploads-file-input"
                type="file"
                multiple
                onChange={handleUploadFileChange}
                style={{ display: 'none' }}
              />

              {/* Tab Navigation */}
              <div style={{
                display: 'flex',
                borderBottom: '1px solid #404040',
                marginBottom: '20px'
              }}>
                <button
                  onClick={() => setActiveUploadsTab('all')}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: activeUploadsTab === 'all' ? '#ffffff' : '#888',
                    padding: '12px 20px',
                    fontSize: '14px',
                    fontWeight: '600',
                    cursor: 'pointer',
                    borderBottom: activeUploadsTab === 'all' ? '2px solid #ffffff' : 'none'
                  }}
                >
                  All
                </button>
                <button
                  onClick={() => setActiveUploadsTab('images')}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: activeUploadsTab === 'images' ? '#ffffff' : '#888',
                    padding: '12px 20px',
                    fontSize: '14px',
                    fontWeight: '600',
                    cursor: 'pointer',
                    borderBottom: activeUploadsTab === 'images' ? '2px solid #ffffff' : 'none'
                  }}
                >
                  Images
                </button>
                <button
                  onClick={() => setActiveUploadsTab('videos')}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: activeUploadsTab === 'videos' ? '#ffffff' : '#888',
                    padding: '12px 20px',
                    fontSize: '14px',
                    fontWeight: '600',
                    cursor: 'pointer',
                    borderBottom: activeUploadsTab === 'videos' ? '2px solid #ffffff' : 'none'
                  }}
                >
                  Videos
                </button>
                <button
                  onClick={() => setActiveUploadsTab('audio')}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: activeUploadsTab === 'audio' ? '#ffffff' : '#888',
                    padding: '12px 20px',
                    fontSize: '14px',
                    fontWeight: '600',
                    cursor: 'pointer',
                    borderBottom: activeUploadsTab === 'audio' ? '2px solid #ffffff' : 'none'
                  }}
                >
                  Audio
                </button>
              </div>

              {/* Uploaded Files List */}
              <div style={{
                background: '#2a2a2a',
                border: '1px solid #404040',
                borderRadius: '8px',
                padding: '20px'
              }}>
                <h4 style={{ margin: '0 0 16px 0', fontSize: '16px', fontWeight: '600', color: '#ffffff' }}>Uploaded Files</h4>
                
                {uploadedFiles.length === 0 ? (
                  <div style={{
                    textAlign: 'center',
                    color: '#888',
                    fontSize: '14px',
                    padding: '20px'
                  }}>
                    No files uploaded yet. Upload files above to get started.
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {uploadedFiles.map((file) => (
                      <div
                        key={file.id}
                        style={{
                          background: '#1a1a1a',
                          border: '1px solid #404040',
                          borderRadius: '6px',
                          padding: '12px',
                          position: 'relative'
                        }}
                      >
                        <div style={{ fontSize: '14px', color: '#ffffff', marginBottom: '8px' }}>
                          {file.name}
                        </div>
                        <div style={{ fontSize: '12px', color: '#888', marginBottom: '8px' }}>
                          {file.type} • {formatFileSize(file.size)}
                        </div>
                        <div style={{ fontSize: '12px', color: '#888', marginBottom: '8px' }}>
                          {formatTime(file.startTime)} - {formatTime(file.endTime)}
                        </div>
                        <button
                          onClick={() => handleDeleteUpload(file.id)}
                          style={{
                            position: 'absolute',
                            top: '8px',
                            right: '8px',
                            background: '#ff4757',
                            color: '#ffffff',
                            border: 'none',
                            borderRadius: '4px',
                            width: '20px',
                            height: '20px',
                            cursor: 'pointer',
                            fontSize: '12px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : showTransitions ? (
            <div style={{
              width: '100%',
              height: '100%'
            }}>
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '20px'
              }}>
                <h3 style={{ margin: 0, fontSize: '18px', fontWeight: '600', color: '#ffffff' }}>Transitions</h3>
                <button
                  onClick={() => setShowTransitions(false)}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#888',
                    fontSize: '20px',
                    cursor: 'pointer',
                    padding: '0'
                  }}
                >
                  ×
                </button>
              </div>
              
              <div style={{ display: 'grid', gap: '12px' }}>
                <button style={{
                  background: '#2a2a2a',
                  border: '1px solid #404040',
                  borderRadius: '8px',
                  padding: '12px',
                  color: '#ffffff',
                  fontSize: '14px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  transition: 'all 0.2s'
                }}
                onMouseEnter={(e) => e.target.style.background = '#404040'}
                onMouseLeave={(e) => e.target.style.background = '#2a2a2a'}
                >
                  <span style={{ fontSize: '18px' }}>➡️</span>
                  Fade
                </button>

                <button style={{
                  background: '#2a2a2a',
                  border: '1px solid #404040',
                  borderRadius: '8px',
                  padding: '12px',
                  color: '#ffffff',
                  fontSize: '14px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  transition: 'all 0.2s'
                }}
                onMouseEnter={(e) => e.target.style.background = '#404040'}
                onMouseLeave={(e) => e.target.style.background = '#2a2a2a'}
                >
                  <span style={{ fontSize: '18px' }}>↔️</span>
                  Slide
                </button>
                
                <button style={{
                  background: '#2a2a2a',
                  border: '1px solid #404040',
                  borderRadius: '8px',
                  padding: '12px',
                  color: '#ffffff',
                  fontSize: '14px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  transition: 'all 0.2s'
                }}
                onMouseEnter={(e) => e.target.style.background = '#404040'}
                onMouseLeave={(e) => e.target.style.background = '#2a2a2a'}
                >
                  <span style={{ fontSize: '18px' }}>💫</span>
                  Zoom
                </button>
                
                <button style={{
                  background: '#2a2a2a',
                  border: '1px solid #404040',
                  borderRadius: '8px',
                  padding: '12px',
                  color: '#ffffff',
                  fontSize: '14px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  transition: 'all 0.2s'
                }}
                onMouseEnter={(e) => e.target.style.background = '#404040'}
                onMouseLeave={(e) => e.target.style.background = '#2a2a2a'}
                >
                  <span style={{ fontSize: '18px' }}>🌀</span>
                  Spin
                </button>
                
                <button style={{
                  background: '#2a2a2a',
                  border: '1px solid #404040',
                  borderRadius: '8px',
                  padding: '12px',
                  color: '#ffffff',
                  fontSize: '14px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  transition: 'all 0.2s'
                }}
                onMouseEnter={(e) => e.target.style.background = '#404040'}
                onMouseLeave={(e) => e.target.style.background = '#2a2a2a'}
                >
                  <span style={{ fontSize: '18px' }}>✨</span>
                  Glow
                </button>
              </div>
            </div>
          ) : showColorPalette ? (
            <div style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '20px',
              gap: '20px',
              position: 'relative'
            }}>
              {/* Close Button */}
              <button
                onClick={() => setShowColorPalette(false)}
                style={{
                  position: 'absolute',
                  top: '0',
                  right: '0',
                  background: '#2a2a2a',
                  border: '2px solid #404040',
                  color: '#ffffff',
                  fontSize: '20px',
                  cursor: 'pointer',
                  padding: '0',
                  width: '28px',
                  height: '28px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: '50%',
                  transition: 'all 0.2s',
                  zIndex: 10
                }}
                onMouseEnter={(e) => {
                  e.target.style.background = '#404040';
                  e.target.style.borderColor = '#666';
                }}
                onMouseLeave={(e) => {
                  e.target.style.background = '#2a2a2a';
                  e.target.style.borderColor = '#404040';
                }}
              >
                ×
              </button>

              {/* Custom Color Maker */}
              <div style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '20px',
                width: '100%',
                maxWidth: '500px',
                alignItems: 'center'
              }}>
                {/* Main Color Selection Area */}
                <div style={{
                  position: 'relative',
                  width: '200px',
                  height: '200px',
                  borderRadius: '8px',
                  overflow: 'hidden',
                  cursor: 'crosshair'
                }}>
                  {/* Saturation/Brightness Gradient */}
                  <div
                    style={{
                      width: '100%',
                      height: '100%',
                      background: `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, hsl(${hue}, 100%, 50%))`,
                      position: 'relative'
                    }}
                    onMouseDown={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      const x = e.clientX - rect.left;
                      const y = e.clientY - rect.top;
                      
                      const saturation = Math.round((x / rect.width) * 100);
                      const brightness = Math.round(((rect.height - y) / rect.height) * 100);
                      
                      setSaturation(saturation);
                      setBrightness(brightness);
                      
                      // Update color immediately
                      const hex = hslToHex(hue, saturation, brightness);
                      setSolidColor(hex);
                    }}
                    onMouseMove={(e) => {
                      if (e.buttons === 1) { // Left mouse button pressed
                        const rect = e.currentTarget.getBoundingClientRect();
                        const x = e.clientX - rect.left;
                        const y = e.clientY - rect.top;
                        
                        const saturation = Math.round((x / rect.width) * 100);
                        const brightness = Math.round(((rect.height - y) / rect.height) * 100);
                        
                        setSaturation(saturation);
                        setBrightness(brightness);
                        
                        // Update color immediately
                        const hex = hslToHex(hue, saturation, brightness);
                        setSolidColor(hex);
                      }
                    }}
                  />
                  
                  {/* Color Selector */}
                  <div style={{
                    position: 'absolute',
                    left: `${(saturation / 100) * 100}%`,
                    top: `${100 - (brightness / 100) * 100}%`,
                    width: '12px',
                    height: '12px',
                    border: '2px solid #ffffff',
                    borderRadius: '50%',
                    transform: 'translate(-50%, -50%)',
                    pointerEvents: 'none',
                    boxShadow: '0 0 0 1px #000000'
                  }} />
                </div>

                {/* Controls Below Color Display */}
                <div style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '16px',
                  width: '100%',
                  maxWidth: '400px',
                  alignItems: 'center'
                }}>
                  {/* Hue Slider */}
                  <div style={{ width: '100%' }}>
                    <label style={{ display: 'block', fontSize: '14px', color: '#b0b0b0', marginBottom: '8px', textAlign: 'center' }}>
                      Hue
                    </label>
                    <div style={{
                      position: 'relative',
                      width: '100%',
                      height: '20px',
                      borderRadius: '10px',
                      background: 'linear-gradient(to right, #ff0000, #ffff00, #00ff00, #00ffff, #0000ff, #ff00ff, #ff0000)',
                      cursor: 'pointer'
                    }}
                    onMouseDown={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      const x = e.clientX - rect.left;
                      const newHue = Math.round((x / rect.width) * 360);
                      setHue(newHue);
                      
                      // Update color immediately
                      const hex = hslToHex(newHue, saturation, brightness);
                      setSolidColor(hex);
                    }}
                    onMouseMove={(e) => {
                      if (e.buttons === 1) { // Left mouse button pressed
                        const rect = e.currentTarget.getBoundingClientRect();
                        const x = e.clientX - rect.left;
                        const newHue = Math.round((x / rect.width) * 360);
                        setHue(newHue);
                        
                        // Update color immediately
                        const hex = hslToHex(newHue, saturation, brightness);
                        setSolidColor(hex);
                      }
                    }}>
                      {/* Hue Slider Handle */}
                      <div style={{
                        position: 'absolute',
                        left: `${(hue / 360) * 100}%`,
                        top: '50%',
                        width: '16px',
                        height: '16px',
                        background: '#ffffff',
                        borderRadius: '50%',
                        transform: 'translate(-50%, -50%)',
                        border: '2px solid #000000',
                        pointerEvents: 'none'
                      }} />
                    </div>
                  </div>

                  {/* Color Preview Swatches */}
                  <div style={{
                    display: 'flex',
                    gap: '12px',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}>
                    <div style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '4px'
                    }}>
                      <div style={{
                        width: '40px',
                        height: '40px',
                        background: solidColor,
                        border: '2px solid #ffffff',
                        borderRadius: '6px'
                      }} />
                      <span style={{ fontSize: '12px', color: '#b0b0b0' }}>New</span>
                    </div>
                    <div style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '4px'
                    }}>
                      <div style={{
                        width: '40px',
                        height: '40px',
                        background: solidColor,
                        border: '2px solid #ffffff',
                        borderRadius: '6px'
                      }} />
                      <span style={{ fontSize: '12px', color: '#b0b0b0' }}>Current</span>
                    </div>
                  </div>

                  {/* RGB Values Display */}
                  <div style={{
                    display: 'flex',
                    gap: '16px',
                    fontSize: '12px',
                    color: '#b0b0b0',
                    justifyContent: 'center'
                  }}>
                    <div>
                      <span>R: {parseInt(solidColor.slice(1, 3), 16)}</span>
                    </div>
                    <div>
                      <span>G: {parseInt(solidColor.slice(3, 5), 16)}</span>
                    </div>
                    <div>
                      <span>B: {parseInt(solidColor.slice(5, 7), 16)}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* HSL Color Controls */}
              <div style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '16px',
                width: '100%',
                maxWidth: '400px'
              }}>
                {/* Hue Control */}
                <div>
                  <label style={{ display: 'block', fontSize: '14px', color: '#b0b0b0', marginBottom: '8px' }}>
                    Hue: {hue}°
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="360"
                    value={hue}
                    onChange={(e) => {
                      const newHue = parseInt(e.target.value);
                      setHue(newHue);
                      // Convert HSL to hex and update solidColor immediately
                      const hex = hslToHex(newHue, saturation, brightness);
                      setSolidColor(hex);
                    }}
                    style={{
                      width: '100%',
                      height: '8px',
                      borderRadius: '4px',
                      background: 'linear-gradient(to right, #ff0000, #ffff00, #00ff00, #00ffff, #0000ff, #ff00ff, #ff0000)',
                      outline: 'none',
                      cursor: 'pointer'
                    }}
                  />
                </div>

                {/* Saturation Control */}
                <div>
                  <label style={{ display: 'block', fontSize: '14px', color: '#b0b0b0', marginBottom: '8px' }}>
                    Saturation: {saturation}%
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={saturation}
                    onChange={(e) => {
                      const newSaturation = parseInt(e.target.value);
                      setSaturation(newSaturation);
                      // Convert HSL to hex and update solidColor immediately
                      const hex = hslToHex(hue, newSaturation, brightness);
                      setSolidColor(hex);
                    }}
                    style={{
                      width: '100%',
                      height: '8px',
                      borderRadius: '4px',
                      background: 'linear-gradient(to right, #888, #ffffff)',
                      outline: 'none',
                      cursor: 'pointer'
                    }}
                  />
                </div>

                {/* Brightness Control */}
                <div>
                  <label style={{ display: 'block', fontSize: '14px', color: '#b0b0b0', marginBottom: '8px' }}>
                    Brightness: {brightness}%
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={brightness}
                    onChange={(e) => {
                      const newBrightness = parseInt(e.target.value);
                      setBrightness(newBrightness);
                      // Convert HSL to hex and update solidColor immediately
                      const hex = hslToHex(hue, saturation, newBrightness);
                      setSolidColor(hex);
                    }}
                    style={{
                      width: '100%',
                      height: '8px',
                      borderRadius: '4px',
                      background: 'linear-gradient(to right, #000000, #ffffff)',
                      outline: 'none',
                      cursor: 'pointer'
                    }}
                  />
                </div>
              </div>


            </div>
          ) : (
            <div style={{
              width: '100%',
              height: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#888',
              fontSize: '14px'
            }}>
              Select a tool from the right panel to get started
            </div>
          )}
        </div>

        {/* Middle Section - Video Preview */}
        <div style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          backgroundColor: '#0a0a0a'
        }}>
          <div style={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            position: 'relative'
          }}>
            {/* Video Player - Dynamic Display Mode */}
            <div style={{
              width: '100%',
              height: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              position: 'relative',
              padding: '20px',
              marginLeft: videoDisplayMode === 'opusclip' ? '0' : '-40px'
            }}>
              {videoDisplayMode === 'shorts' ? (
                /* YouTube Shorts Style Video Container - 9:16 Aspect Ratio */
              <div 
                className="shorts-video-container"
                style={{
                  width: '170px',
                  height: '310px',
                position: 'relative',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                  overflow: 'hidden',
                  borderRadius: '0px !important',
                  borderTopLeftRadius: '0px !important',
                  borderTopRightRadius: '0px !important',
                  borderBottomLeftRadius: '0px !important',
                  borderBottomRightRadius: '0px !important',
                  boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4)',
                  marginTop: '-15px'
                }}>
                  {/* Main Video Container - 9:16 Aspect Ratio */}
                  <div style={{
                    width: '170px',
                    height: '310px',
                    maxWidth: '170px',
                    maxHeight: '310px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    position: 'relative',
                    overflow: 'hidden',
                    borderRadius: '0px !important',
                    borderTopLeftRadius: '0px !important',
                    borderTopRightRadius: '0px !important',
                    borderBottomLeftRadius: '0px !important',
                    borderBottomRightRadius: '0px !important',
                    backgroundColor: '#000'
                  }}>
                    {clip && (clip.video_id || clip.youtube_id || clip.id) ? (
                      <div style={{
                        width: '170px',
                        height: '310px',
                        maxWidth: '170px',
                        maxHeight: '310px',
                        borderRadius: '0px !important',
                        borderTopLeftRadius: '0px !important',
                        borderTopRightRadius: '0px !important',
                        borderBottomLeftRadius: '0px !important',
                        borderBottomRightRadius: '0px !important',
                        overflow: 'hidden'
                      }}>
                        <VideoPlayer
                          ref={videoPlayerRef}
                          videoId={clip?.video_id || clip?.youtube_id || clip?.id}
                          startTime={clip?.start_time || 0}
                          endTime={clip?.end_time || (clip?.start_time || 0) + 45}
                          title={clip?.title || clip?.name || 'Video Clip'}
                          clipUrl={clip?.clip_url || clip?.url}
                          style={{
                            width: '170px',
                            height: '310px',
                            maxWidth: '170px',
                            maxHeight: '310px',
                            objectFit: 'cover',
                            borderRadius: '0px !important'
                          }}
                          isReady={true}
                          enableFaceTracking={faceTrackingEnabled && videoDisplayMode === 'shorts'}
                          onFacePositionChange={handleFacePositionChange}
                        />
                        
                        {/* Face Tracking Overlay - Removed for clean interface */}
                        {/* {faceTrackingEnabled && videoDisplayMode === 'shorts' && (
                          <>
                            Loading indicator for MediaPipe - Removed due to undefined variable
                          </>
                        )} */}
                      </div>
                    ) : (
                      <div style={{
                        width: '170px',
                        height: '310px',
                        backgroundColor: '#1a1a1a',
                        border: '2px dashed #404040',
                        borderRadius: '0px !important',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexDirection: 'column',
                        color: '#888'
                      }}>
                        <div style={{ fontSize: '24px', marginBottom: '8px' }}>🎬</div>
                        <div style={{ fontSize: '12px', fontWeight: '600', marginBottom: '4px', textAlign: 'center' }}>
                          No Video Available
                        </div>
                        <div style={{ fontSize: '8px', textAlign: 'center', maxWidth: '140px', lineHeight: '1.4' }}>
                          Please select a video clip to start editing
                        </div>
                      </div>
                    )}
                  </div>
                  

                  
                  {/* YouTube Shorts Style Overlay Elements */}
                <div style={{
                  position: 'absolute',
                  top: '0',
                  left: '0',
                  right: '0',
                  bottom: '0',
                    pointerEvents: 'none',
                    zIndex: 3,
                    borderRadius: '0px !important',
                    borderTopLeftRadius: '0px !important',
                    borderTopRightRadius: '0px !important',
                    borderBottomLeftRadius: '0px !important',
                    borderBottomRightRadius: '0px !important'
                  }}>
                    {/* Top Gradient Overlay */}
                    <div style={{
                      position: 'absolute',
                      top: '0',
                      left: '0',
                      right: '0',
                      height: '80px',
                      background: 'linear-gradient(to bottom, rgba(0,0,0,0.6) 0%, transparent 100%)',
                      borderRadius: '0px !important',
                      borderTopLeftRadius: '0px !important',
                      borderTopRightRadius: '0px !important',
                      borderBottomLeftRadius: '0px !important',
                      borderBottomRightRadius: '0px !important'
                    }}></div>
                    

                  </div>
                </div>
              ) : (
                                                  /* OpusClip Style Video Container - Blurred Background Video Layout (9:16 Aspect Ratio) */
                 <div style={{
                   width: '180px',
                   height: '320px',
                   position: 'relative',
                   display: 'flex',
                   alignItems: 'center',
                   justifyContent: 'center',
                  overflow: 'hidden',
                   borderRadius: '0px',
                   boxShadow: 'none',
                   border: 'none',
                   backgroundColor: '#000'
                }}>
                   {/* Background Blurred Video - Fills entire container */}
                {clip && (clip.video_id || clip.youtube_id || clip.id) ? (
                    <div style={{
                      position: 'absolute',
                       top: '0',
                       left: '0',
                       width: '100%',
                       height: '100%',
                       zIndex: 1
                    }}>
                                        <VideoPlayer
                      ref={videoPlayerRef}
                      videoId={clip?.video_id || clip?.youtube_id || clip?.id}
                      startTime={clip?.start_time || 0}
                      endTime={clip?.end_time || (clip?.start_time || 0) + 45}
                      title={clip?.title || clip?.name || 'Background Video'}
                      clipUrl={clip?.clip_url || clip?.url}
                      style={{
                          width: '100%',
                          height: '100%',
                           objectFit: 'cover',
                           filter: 'blur(15px) brightness(0.7)',
                           transform: 'scale(1.2)',
                           borderRadius: '0px'
                      }}
                      isReady={true}
                        muted={true}
                        loop={true}
                      />
                    </div>
                  ) : (
                    /* Fallback Background - Colorful Gradient */
                    <div style={{
                      position: 'absolute',
                       top: '0',
                       left: '0',
                       width: '100%',
                       height: '100%',
                      background: 'linear-gradient(135deg, #4a90e2 0%, #7b68ee 25%, #ff6b6b 50%, #4ecdc4 75%, #45b7d1 100%)',
                      filter: 'blur(15px)',
                      opacity: 0.6,
                       borderRadius: '0px'
                    }}></div>
                  )}
                  
                   {/* Main Video Container - Center 16:9 Aspect Ratio */}
                  <div style={{
                     width: '190px',
                     height: '111px', // 16:9 aspect ratio (190 * 9/16)
                     maxWidth: '190px',
                     maxHeight: '111px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                  position: 'relative',
                  overflow: 'hidden',
                     borderRadius: '0px',
                     backgroundColor: 'transparent',
                     zIndex: 2,
                     border: 'none',
                     outline: 'none',
                     boxShadow: 'none',
                     marginLeft: '-10px'
              }}>
                {clip && (clip.video_id || clip.youtube_id || clip.id) ? (
                    <VideoPlayer
                      ref={videoPlayerRef}
                      videoId={clip?.video_id || clip?.youtube_id || clip?.id}
                      startTime={clip?.start_time || 0}
                      endTime={clip?.end_time || (clip?.start_time || 0) + 45}
                      title={clip?.title || clip?.name || 'Video Clip'}
                      clipUrl={clip?.clip_url || clip?.url}
                          style={{
                           width: '190px',
                           height: '111px',
                           maxWidth: '190px',
                           maxHeight: '111px',
                           objectFit: 'cover',
                           borderRadius: '0px',
                           border: 'none',
                           outline: 'none',
                           boxShadow: 'none'
                      }}
                      isReady={true}
                    />
                ) : (
                <div style={{
                         width: '190px',
                         height: '111px',
                         backgroundColor: 'rgba(26, 26, 26, 0.8)',
                         border: 'none',
                         borderRadius: '0px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                    flexDirection: 'column',
                         color: '#fff'
                       }}>
                         <div style={{ fontSize: '20px', marginBottom: '6px' }}>📹</div>
                         <div style={{ fontSize: '10px', fontWeight: '600', marginBottom: '3px', textAlign: 'center' }}>
                           No Video
                </div>
              </div>
                )}
                </div>
                   
                   {/* Gradient Color Selector */}
                   <div style={{
                     position: 'absolute',
                     top: '12px',
                     right: '12px',
                     zIndex: 4,
                     display: 'flex',
                     gap: '8px'
                   }}>
                     <select
                       value={gradientTheme}
                       onChange={(e) => {
                         setGradientTheme(e.target.value);
                         if (e.target.value === 'solid') {
                           setShowColorPalette(true);
                         } else {
                           setShowColorPalette(false);
                         }
                       }}
                       style={{
                         padding: '6px 10px',
                         backgroundColor: 'rgba(0, 0, 0, 0.8)',
                         color: '#fff',
                         border: '1px solid rgba(255, 255, 255, 0.3)',
                         borderRadius: '6px',
                         fontSize: '11px',
                         cursor: 'pointer',
                         outline: 'none',
                         backdropFilter: 'blur(8px)'
                       }}
                     >
                       <option value="default">🎨 Default</option>
                       <option value="sunset">🌅 Sunset</option>
                       <option value="ocean">🌊 Ocean</option>
                       <option value="forest">🌲 Forest</option>
                       <option value="neon">✨ Neon</option>
                       <option value="solid">🎨 Solid Color</option>
                     </select>
                     

              </div>
                  
                                     {/* OpusClip Style Overlay Elements */}
                   <div style={{
                     position: 'absolute',
                     top: '0',
                     left: '0',
                     right: '0',
                     bottom: '0',
                     pointerEvents: 'none',
                     zIndex: 3
                   }}>
                     {/* Top Colorful Blurred Rectangle - Extended to meet video */}
                     <div style={{
                       position: 'absolute',
                       top: '0',
                       left: '0',
                       right: '0',
                       height: '105px', // Extended to overlap with video
                       background: getGradientColors(gradientTheme).top,
                       backgroundSize: gradientTheme === 'solid' ? 'auto' : '200% 200%',
                       backdropFilter: 'blur(12px)',
                       borderRadius: '8px 8px 0 0',
                       animation: gradientTheme === 'solid' ? 'none' : 'gradientMove 8s ease-in-out infinite'
                     }}></div>
                     
                     {/* Bottom Colorful Blurred Rectangle - Extended to meet video */}
                     <div style={{
                       position: 'absolute',
                       bottom: '0',
                       left: '0',
                       right: '0',
                       height: '105px', // Extended to overlap with video
                       background: getGradientColors(gradientTheme).bottom,
                       backgroundSize: gradientTheme === 'solid' ? 'auto' : '200% 200%',
                       backdropFilter: 'blur(12px)',
                       borderRadius: '0 0 8px 8px',
                       animation: gradientTheme === 'solid' ? 'none' : 'gradientMove 8s ease-in-out infinite reverse'
                     }}></div>
                     
                     {/* Top elements removed for cleaner video display */}
                     
                     {/* Center play button removed for cleaner video display */}
                     
                     {/* Bottom text removed for cleaner video display */}
            </div>
            
                   
                </div>
              )}
            </div>
            

          </div>
        </div>

        {/* Right Panel - Tools */}
        <div style={{
          width: '250px',
          backgroundColor: '#1a1a1a',
          borderLeft: '1px solid #333',
          padding: '20px',
          display: 'flex',
          flexDirection: 'column',
          gap: '15px'
        }}>
          
          <button 
            onClick={() => {
              setShowTransitions(!showTransitions);
              setShowCaptions(false); // Close captions when opening transitions
              setShowText(false); // Close text when opening transitions
              setShowMusic(false); // Close music when opening transitions
              setShowUploads(false); // Close uploads when opening transitions
            }}
            style={{
              background: showTransitions ? '#ff6b35' : '#2a2a2a',
            border: '1px solid #404040',
            borderRadius: '8px',
            padding: '12px',
            color: '#ffffff',
            fontSize: '14px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
              gap: '8px',
              transition: 'all 0.2s'
            }}
          >
            <span style={{ fontSize: '18px' }}>∞</span>
            transitions
          </button>
          

          
          <button 
            onClick={() => {
              setShowCaptions(!showCaptions);
              setShowTransitions(false); // Close transitions when opening captions
              setShowText(false); // Close text when opening captions
              setShowMusic(false); // Close music when opening captions
              setShowUploads(false); // Close uploads when opening captions
            }}
            style={{
              background: showCaptions ? '#ff6b35' : '#2a2a2a',
              border: '1px solid #404040',
              borderRadius: '8px',
              padding: '12px',
              color: '#ffffff',
              fontSize: '14px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              transition: 'all 0.2s'
            }}
          >
            <span style={{ fontSize: '18px' }}>cc</span>
            captions
          </button>
          
          <button 
            onClick={() => {
              setShowText(!showText);
              setShowTransitions(false); // Close transitions when opening text
              setShowCaptions(false); // Close captions when opening text
              setShowMusic(false); // Close music when opening text
              setShowUploads(false); // Close uploads when opening text
            }}
            style={{
              background: showText ? '#ff6b35' : '#2a2a2a',
            border: '1px solid #404040',
            borderRadius: '8px',
            padding: '12px',
            color: '#ffffff',
            fontSize: '14px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
              gap: '8px',
              transition: 'all 0.2s'
            }}
          >
            <span style={{ fontSize: '18px' }}>T</span>
            text
          </button>
          
          <button 
            onClick={() => {
              setShowMusic(!showMusic);
              setShowTransitions(false); // Close transitions when opening music
              setShowCaptions(false); // Close captions when opening music
              setShowText(false); // Close text when opening music
              setShowUploads(false); // Close uploads when opening music
            }}
            style={{
              background: showMusic ? '#ff6b35' : '#2a2a2a',
            border: '1px solid #404040',
            borderRadius: '8px',
            padding: '12px',
            color: '#ffffff',
            fontSize: '14px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
              gap: '8px',
              transition: 'all 0.2s'
            }}
          >
            <span style={{ fontSize: '18px' }}>🎵</span>
            music
          </button>
          
          <button 
            onClick={() => {
              setShowUploads(!showUploads);
              setShowTransitions(false); // Close transitions when opening uploads
              setShowCaptions(false); // Close captions when opening uploads
              setShowText(false); // Close text when opening uploads
              setShowMusic(false); // Close music when opening uploads
            }}
            style={{
              background: showUploads ? '#ff6b35' : '#2a2a2a',
            border: '1px solid #404040',
            borderRadius: '8px',
            padding: '12px',
            color: '#ffffff',
            fontSize: '14px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
              gap: '8px',
              transition: 'all 0.2s'
            }}
          >
            <span style={{ fontSize: '18px' }}>📁</span>
            uploads
          </button>
        </div>
      </div>



      {/* Bottom Section - Timeline */}
      {showTimeline && (
        <div style={{
          height: '200px',
          backgroundColor: '#1a1a1a',
          borderTop: '1px solid #333',
          padding: '20px'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>

              

              

              

            </div>
            
            <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
              <button 
                onClick={() => {
                  if (videoPlayerRef.current && videoPlayerRef.current.videoRef?.current) {
                    const video = videoPlayerRef.current.videoRef.current;
                    video.currentTime = Math.max(0, video.currentTime - 5);
                  }
                }}
                style={{ background: 'none', border: 'none', color: '#888', fontSize: '20px', cursor: 'pointer' }}
              >
                ⏮
              </button>
              <button 
                onClick={() => {
                  if (videoPlayerRef.current) {
                    if (videoPlayerRef.current.isPlaying) {
                      videoPlayerRef.current.pause();
                    } else {
                      videoPlayerRef.current.play();
                    }
                  }
                }}
                style={{ background: 'none', border: 'none', color: '#888', fontSize: '24px', cursor: 'pointer' }}
              >
                {videoPlayerRef.current?.isPlaying ? '⏸' : '▶'}
              </button>
              <button 
                onClick={() => {
                  if (videoPlayerRef.current && videoPlayerRef.current.videoRef?.current) {
                    const video = videoPlayerRef.current.videoRef.current;
                    video.currentTime = Math.min(video.duration, video.currentTime + 5);
                  }
                }}
                style={{ background: 'none', border: 'none', color: '#888', fontSize: '20px', cursor: 'pointer' }}
              >
                ⏭
              </button>
              <span style={{ fontSize: '14px', color: '#888' }}>
                {formatTime(currentTime)} / {formatTime(duration)}
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '14px', color: '#888' }}>🔊</span>
                <input
                  type="range"
                  min="0"
                  max="100"
                  defaultValue="100"
                  style={{
                    width: '80px',
                    height: '4px',
                    background: '#404040',
                    borderRadius: '2px',
                    outline: 'none',
                    cursor: 'pointer'
                  }}
                  onChange={(e) => {
                    const videoElement = document.querySelector('video');
                    if (videoElement) {
                      videoElement.volume = e.target.value / 100;
                    }
                  }}
                />
              </div>
            </div>
            
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <button style={{ background: 'none', border: 'none', color: '#888', fontSize: '16px', cursor: 'pointer' }}>-</button>
              <div style={{ width: '100px', height: '4px', backgroundColor: '#404040', borderRadius: '2px' }}></div>
              <button style={{ background: 'none', border: 'none', color: '#888', fontSize: '16px', cursor: 'pointer' }}>+</button>
            </div>
          </div>
          
          {/* Enhanced Video Timeline Editor */}
          <VideoTimelineEditor 
            currentTime={isScrubbing ? scrubberTime : currentTime}
            duration={duration}
            isPlaying={videoPlayerRef.current?.isPlaying || false}
            splitPoints={splitPoints}
            videoRef={videoPlayerRef.current?.videoRef}
            onTimeChange={(time) => {
              setCurrentTime(time);
              if (videoPlayerRef.current && videoPlayerRef.current.videoRef?.current) {
                const video = videoPlayerRef.current.videoRef.current;
                video.currentTime = time;
              }
            }}
            onPlayToggle={() => {
              if (videoPlayerRef.current) {
                if (videoPlayerRef.current.isPlaying) {
                  videoPlayerRef.current.pause();
                } else {
                  videoPlayerRef.current.play();
                }
              }
            }}
            onStop={() => {
              if (videoPlayerRef.current) {
                videoPlayerRef.current.pause();
                if (videoPlayerRef.current.videoRef?.current) {
                  videoPlayerRef.current.videoRef.current.currentTime = 0;
                }
                setCurrentTime(0);
              }
            }}
            onSplitAtTime={(time) => {
              if (time > 0 && time < duration) {
                const newSplitPoint = {
                  id: Date.now(),
                  time: time,
                  label: `Split ${splitPoints.length + 1}`
                };
                setSplitPoints(prev => [...prev, newSplitPoint].sort((a, b) => a.time - b.time));
              }
            }}
            onSplitDelete={(splitId) => {
              setSplitPoints(prev => prev.filter(s => s.id !== splitId));
            }}
            onSplitMove={(splitId, newTime) => {
              setSplitPoints(prev => prev.map(split => 
                split.id === splitId 
                  ? { ...split, time: newTime }
                  : split
              ).sort((a, b) => a.time - b.time));
            }}
            onCropStart={startCrop}
            isCropping={isCropping}
          />

          {/* Old timeline section - keeping for reference */}
          <div style={{ 
            backgroundColor: '#1a1a1a', 
            borderRadius: '8px', 
            padding: '20px',
            border: '1px solid #333',
            display: 'none'
          }}>
            {/* Timeline Header with Time Markers */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              marginBottom: '15px',
              position: 'relative',
              cursor: 'pointer',
              userSelect: 'none'
            }} 
            className="timeline-container" 
            onClick={handleTimelineClick}>
            
                        {/* Split Point Markers */}
            {splitPoints.length > 0 && (
              <div style={{
                position: 'absolute',
                top: '-25px',
                left: '60px',
                width: '928px',
                height: '20px',
                pointerEvents: 'none',
                zIndex: 15
              }}>
                {splitPoints.map((split) => {
                  const splitPosition = (split.time / duration) * 928;
                  return (
                    <div 
                      key={split.id} 
                      style={{
                        position: 'absolute',
                        left: `${splitPosition}px`,
                        top: '0px',
                        width: '2px',
                        height: '20px',
                        backgroundColor: '#ff6b35',
                        transform: 'translateX(-50%)',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        cursor: 'grab'
                      }}
                      draggable={true}
                      onDragStart={(e) => handleSplitDragStart(e, split)}
                      onDragEnd={handleSplitDragEnd}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.cursor = 'grabbing';
                        e.currentTarget.style.backgroundColor = '#ff5252';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.cursor = 'grab';
                        e.currentTarget.style.backgroundColor = '#ff6b35';
                      }}
                    >
                      <div style={{
                        fontSize: '10px',
                        color: '#ff6b35',
                        fontWeight: 'bold',
                        backgroundColor: 'rgba(0,0,0,0.9)',
                        padding: '2px 4px',
                        borderRadius: '3px',
                        whiteSpace: 'nowrap',
                        marginBottom: '2px'
                      }}>
                        🔪
                      </div>
                      <div style={{
                        fontSize: '8px',
                        color: '#ff6b35',
                        backgroundColor: 'rgba(0,0,0,0.9)',
                        padding: '1px 3px',
                        borderRadius: '2px',
                        whiteSpace: 'nowrap'
                      }}>
                        {formatTime(split.time)}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
            
            {/* Split Point Visual Indicator - Orange line with triangle */}
            {splitPoints.length > 0 && (
              <div style={{
                position: 'absolute',
                top: '0px',
                left: '60px',
                width: '928px',
                height: '50px',
                pointerEvents: 'none',
                zIndex: 25
              }}>
                {splitPoints.map((split) => {
                  const splitPosition = (split.time / duration) * 928;
                  return (
                    <div 
                      key={`split-indicator-${split.id}`}
                      style={{
                        position: 'absolute',
                        left: `${splitPosition}px`,
                        top: '0px',
                        width: '2px',
                        height: '50px',
                        backgroundColor: '#ff6b35',
                        transform: 'translateX(-50%)',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center'
                      }}
                    >
                      {/* Orange triangle pointing right */}
                      <div style={{
                        position: 'absolute',
                        bottom: '0px',
                        left: '50%',
                        transform: 'translateX(-50%)',
                        width: '0',
                        height: '0',
                        borderLeft: '6px solid #ff6b35',
                        borderTop: '4px solid transparent',
                        borderBottom: '4px solid transparent'
                      }} />
                    </div>
                  );
                })}
              </div>
            )}
          
                      {/* Chunk Dragging Area - allows dragging all chunks together */}
            {splitPoints.length >= 2 && (
              <div 
                style={{
                  position: 'absolute',
                  top: '-75px',
                  left: '60px',
                  width: '928px',
                  height: '30px',
                  cursor: isDraggingChunks ? 'grabbing' : 'grab',
                  zIndex: 25,
                  background: isDraggingChunks ? 'rgba(255, 107, 53, 0.1)' : 'transparent',
                  border: isDraggingChunks ? '2px dashed #ff6b35' : '1px dashed rgba(255, 107, 53, 0.3)',
                  borderRadius: '4px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'all 0.2s ease'
                }}
                onMouseDown={handleChunkDragStart}
                onMouseEnter={(e) => {
                  if (!isDraggingChunks) {
                    e.currentTarget.style.background = 'rgba(255, 107, 53, 0.05)';
                    e.currentTarget.style.border = '1px dashed rgba(255, 107, 53, 0.5)';
                  }
                }}
                onMouseLeave={(e) => {
                  if (!isDraggingChunks) {
                    e.currentTarget.style.background = 'transparent';
                    e.currentTarget.style.border = '1px dashed rgba(255, 107, 53, 0.3)';
                  }
                }}
              >
                {isDraggingChunks && (
                  <div style={{
                    fontSize: '12px',
                    color: '#ff6b35',
                    fontWeight: 'bold',
                    backgroundColor: 'rgba(0,0,0,0.8)',
                    padding: '4px 8px',
                    borderRadius: '4px'
                  }}>
                    🎯 Moving Chunks... {chunkOffset !== 0 && `(${chunkOffset > 0 ? '+' : ''}${Math.round(chunkOffset)}s)`}
                  </div>
                )}
              </div>
            )}
            
            {/* Chunk Preview - shows where chunks will land when dragging */}
            {isDraggingChunks && chunkOffset !== 0 && splitPoints.length >= 2 && (
              <div style={{
                position: 'absolute',
                top: '-65px',
                left: '60px',
                width: '928px',
                height: '20px',
                pointerEvents: 'none',
                zIndex: 30
              }}>
                {splitPoints.map((split) => {
                  const newTime = Math.max(0, Math.min(duration, split.time + chunkOffset));
                  const newPosition = (newTime / duration) * 928;
                  return (
                    <div 
                      key={`preview-${split.id}`}
                      style={{
                        position: 'absolute',
                        left: `${newPosition}px`,
                        top: '0px',
                        width: '2px',
                        height: '20px',
                        backgroundColor: '#4ade80',
                        transform: 'translateX(-50%)',
                        opacity: 0.7,
                        border: '1px solid #fff'
                      }}
                    />
                  );
                })}
              </div>
            )}
            
            {/* Chunk Boxes - precisely positioned to surround frames */}
            {chunks.length > 0 && (
              <div style={{
                position: 'absolute',
                top: '25px',
                left: '60px',
                width: '928px',
                height: '50px',
                pointerEvents: 'none',
                zIndex: 20
              }}>
                {chunks.map((chunk) => {
                  // Calculate exact pixel positions to align with frame boundaries
                  // Each frame is 60px wide with 2px gaps, starting at 60px left margin
                  let startPosition = Math.round((chunk.startTime / duration) * 928);
                  let endPosition = Math.round((chunk.endTime / duration) * 928);
                  
                  // Ensure first chunk starts at exactly 0px and last chunk ends at exactly 928px
                  if (chunk.id === 'chunk-left') {
                    startPosition = 0;
                  }
                  if (chunk.id === 'chunk-right') {
                    endPosition = 928;
                  }
                  
                  const chunkWidth = endPosition - startPosition;
                  
                  // Debug logging for chunk positioning
                  console.log(`🎬 Chunk ${chunk.label} positioning:`, {
                    chunkId: chunk.id,
                    startTime: chunk.startTime,
                    endTime: chunk.endTime,
                    startPosition,
                    endPosition,
                    chunkWidth,
                    duration
                  });
                  
                  return (
                    <div 
                      key={chunk.id}
                      style={{
                        position: 'absolute',
                        left: `${startPosition}px`,
                        top: '0px',
                        width: `${chunkWidth}px`,
                        height: '50px',
                        backgroundColor: `${chunk.color}05`,
                        border: `2px solid ${chunk.color}`,
                        borderRadius: '0px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '12px',
                        color: chunk.color,
                        fontWeight: 'bold',
                        textShadow: '0 0 8px rgba(0,0,0,0.9)',
                        transition: 'all 0.3s ease',
                        transform: isDraggingChunks ? 'scale(1.01)' : 'scale(1)',
                        boxShadow: isDraggingChunks ? `0 6px 20px ${chunk.color}30` : `0 4px 16px ${chunk.color}20`,
                        pointerEvents: 'none'
                      }}
                    >
                      <div style={{
                        position: 'absolute',
                        top: '-25px',
                        left: '50%',
                        transform: 'translateX(-50%)',
                        backgroundColor: chunk.color,
                        color: '#fff',
                        padding: '4px 8px',
                        borderRadius: '6px',
                        fontSize: '10px',
                        fontWeight: 'bold',
                        whiteSpace: 'nowrap',
                        boxShadow: '0 2px 8px rgba(0,0,0,0.5)'
                      }}>
                        {chunk.label}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
            
            {/* Split Counter */}
            {splitPoints.length > 0 && (
              <div style={{
                position: 'absolute',
                top: '-85px',
                right: '0px',
                background: 'rgba(255, 107, 53, 0.9)',
                color: '#fff',
                padding: '4px 8px',
                borderRadius: '6px',
                fontSize: '12px',
                fontWeight: 'bold',
                zIndex: 20
              }}>
                🔪 {splitPoints.length} Split{splitPoints.length !== 1 ? 's' : ''}
              </div>
            )}
            
            {/* Drag & Drop Instructions */}
            {splitPoints.length > 0 && (
              <div style={{
                position: 'absolute',
                top: '-85px',
                left: '60px',
                background: 'rgba(74, 222, 128, 0.9)',
                color: '#fff',
                padding: '4px 8px',
                borderRadius: '6px',
                fontSize: '11px',
                fontWeight: 'bold',
                zIndex: 20
              }}>
                🖱️ Drag splits to move them
              </div>
            )}
            
            {/* Chunk Dragging Instructions */}
            {splitPoints.length >= 2 && (
              <div style={{
                position: 'absolute',
                top: '-85px',
                left: '200px',
                background: 'rgba(255, 107, 53, 0.9)',
                color: '#fff',
                padding: '4px 8px',
                borderRadius: '6px',
                fontSize: '11px',
                fontWeight: 'bold',
                zIndex: 20
              }}>
                🎯 Drag chunks together
              </div>
            )}
              {/* Time markers */}
              <div style={{
                display: 'flex',
                alignItems: 'center',
                width: '100%',
                position: 'relative'
              }}>
                {[0, 5, 10, 15, 20, 25, 30, 35, Math.floor(duration)].map((time) => (
                  <div key={time} style={{
                    position: 'absolute',
                    left: `${(time / duration) * 100}%`,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    transform: 'translateX(-50%)'
                  }}>
                    <div style={{
                      fontSize: '12px',
                      color: '#888',
                      marginBottom: '4px'
                    }}>
                      {time}
                    </div>
                    <div style={{
                      width: '1px',
                      height: '8px',
                      backgroundColor: '#444'
                    }}></div>
                  </div>
                ))}
                
                {/* Current time indicator */}
                <div style={{
                  position: 'absolute',
                  left: `${Math.min(100, Math.max(0, ((isScrubbing ? scrubberTime : currentTime) / duration) * 100))}%`,
                  top: '-10px',
                  width: '2px',
                  height: '60px',
                  backgroundColor: '#fff',
                  borderRadius: '1px',
                  transform: 'translateX(-50%)',
                  zIndex: 10,
                  transition: isScrubbing ? 'none' : 'left 0.1s ease',
                  cursor: 'ew-resize'
                }}
                onMouseDown={(e) => {
                  try {
                    e.preventDefault();
                    setIsScrubbing(true);
                    setScrubberTime(currentTime);
                  } catch (error) {
                    console.error('Error in scrubber mouse down:', error);
                    setIsScrubbing(false);
                  }
                }}>
                  {/* Enhanced Scrubber Handle */}
                  <div style={{
                    position: 'absolute',
                    top: '-10px',
                    left: '50%',
                    transform: 'translateX(-50%)',
                    width: '14px',
                    height: '14px',
                    backgroundColor: '#fff',
                    borderRadius: '50%',
                    border: '2px solid #333',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.3)',
                    cursor: 'ew-resize'
                  }}></div>
                </div>
                

                

                

                

                
                {/* Debug info - show current time and clip info */}
                <div style={{
                  position: 'absolute',
                  top: '-30px',
                  right: '0px',
                  fontSize: '10px',
                  color: '#888',
                  backgroundColor: 'rgba(0,0,0,0.8)',
                  padding: '2px 6px',
                  borderRadius: '4px'
                }}>
                  {Math.floor(isScrubbing ? scrubberTime : currentTime)}s / {Math.floor(duration)}s
                  {isScrubbing && ' (scrubbing)'}
                  <br />
                  <span style={{ fontSize: '8px' }}>
                    Pos: {((isScrubbing ? scrubberTime : currentTime) / duration * 100).toFixed(1)}%
                  </span>
                </div>
              </div>
            </div>
            
            {/* Crop instruction message */}
            {isCropping && (
              <div style={{
                backgroundColor: 'rgba(255, 107, 107, 0.1)',
                border: '1px solid #ff6b6b',
                borderRadius: '8px',
                padding: '12px',
                marginBottom: '15px',
                textAlign: 'center'
              }}>
                <div style={{
                  color: '#ff6b6b',
                  fontSize: '14px',
                  fontWeight: '600',
                  marginBottom: '4px'
                }}>
                  ✂️ <strong>Crop Mode Active:</strong> Drag the red and green handles on the video frames to set your crop range, then click "Apply Crop"
                </div>
                <div style={{
                  color: '#ff6b6b',
                  fontSize: '12px',
                  opacity: 0.8
                }}>
                  {cropStartTime !== null && cropEndTime !== null
                    ? `Selection: ${cropStartTime.toFixed(1)}s → ${cropEndTime.toFixed(1)}s (${(cropEndTime - cropStartTime).toFixed(1)}s)`
                    : 'Drag the handles to set crop range'
                  }
                </div>
                <div style={{
                  color: '#ff6b6b',
                  fontSize: '11px',
                  opacity: 0.6,
                  marginTop: '4px'
                }}>
                  💡 Tip: The handles will snap to frame boundaries for precise cropping
                </div>
              </div>
            )}
            
            {/* Video Clips Track */}
            <div style={{
              backgroundColor: '#2a2a2a',
              borderRadius: '6px',
              padding: '15px',
              marginBottom: '15px',
              border: '1px solid #404040',
              position: 'relative',
              height: '80px'
            }}>
              {/* Add Media Button */}
              <button style={{
                position: 'absolute',
                left: '10px',
                top: '50%',
                transform: 'translateY(-50%)',
                width: '40px',
                height: '40px',
                backgroundColor: '#404040',
                border: 'none',
                borderRadius: '8px',
                color: '#fff',
                fontSize: '20px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                +
              </button>
              
              {/* Video Clips */}
              <div 
                className="video-frames-container"
                style={{
                  display: 'flex',
                  marginLeft: '60px',
                  gap: '2px',
                  height: '100%',
                  alignItems: 'center'
                }}>
                {/* Fill Clips */}
                <div style={{
                  display: 'flex',
                  gap: '2px',
                  alignItems: 'center'
                }}>
                  {Array.from({ length: 15 }, (_, index) => {
                    // Calculate timestamp for this clip (distribute across video duration)
                    // 15 frames, each 3 seconds apart
                    const clipDuration = duration / 15;
                    const clipStart = index * clipDuration;
                    const clipEnd = Math.min((index + 1) * clipDuration, duration);
                    
                    // Use the start time for positioning and display
                    const clipTimestamp = clipStart;
                    
                    // Force re-render when video becomes ready
                    const frameKey = `frame-${index}-${videoReady ? 'ready' : 'loading'}`;
                    
                    // Simple Fill clip detection - each clip covers duration/15 seconds
                    // Use scrubber time when scrubbing for real-time highlighting
                    // IMPORTANT: Use the same time calculation as the scrubber position
                    const scrubberPosition = isScrubbing ? scrubberTime : currentTime;
                    
                    // SIMPLIFIED AND ACCURATE: Calculate which frame the scrubber should highlight
                    // Each frame represents exactly 3 seconds: Frame 0 (0-3s), Frame 1 (3-6s), etc.
                    const frameDuration = duration / 15; // 3 seconds per frame
                    const expectedFrameIndex = Math.floor(scrubberPosition / frameDuration);
                    
                    // The scrubber should highlight the frame it's visually over
                    // Add a small buffer to handle edge cases
                    const buffer = 0.1; // 0.1 second buffer for edge cases
                    const frameStart = index * frameDuration;
                    const frameEnd = (index + 1) * frameDuration;
                    
                    // Check if scrubber is within this frame's range (with small buffer)
                    const isCurrentClip = scrubberPosition >= (frameStart - buffer) && scrubberPosition < (frameEnd + buffer);
                    
                    // Handle edge case for the last clip (include the exact end time)
                    const isLastClip = index === 14;
                    const isCurrentClipFinal = isLastClip && scrubberPosition >= (frameStart - buffer) && scrubberPosition <= frameEnd;
                    
                    const finalIsCurrentClip = isCurrentClip || isCurrentClipFinal;
                    
                    // Debug logging for frame highlighting
                    if (finalIsCurrentClip) {
                      console.log(`🎬 Frame ${index + 1} highlighted:`, {
                        frameIndex: index,
                        expectedFrameIndex,
                        frameStart: frameStart.toFixed(1),
                        frameEnd: frameEnd.toFixed(1),
                        frameDuration: frameDuration.toFixed(1),
                        buffer,
                        scrubberPosition: scrubberPosition.toFixed(1),
                        isScrubbing,
                        scrubberTime: scrubberTime.toFixed(1),
                        currentTime: currentTime.toFixed(1),
                        frameRange: `${frameStart.toFixed(1)}s - ${frameEnd.toFixed(1)}s`,
                        expectedFrame: `Frame ${expectedFrameIndex + 1}`
                      });
                    }
                    
                    return (
                      <div 
                        key={`fill-${index}`} 
                        style={{
                          width: '60px',
                          height: '50px',
                          backgroundColor: '#3a3a3a',
                          borderRadius: '4px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '12px',
                          color: '#ccc',
                          position: 'relative',
                          overflow: 'hidden',
                          cursor: 'pointer',
                          transition: 'all 0.2s ease',
                          boxShadow: finalIsCurrentClip ? '0 0 8px rgba(255, 107, 53, 0.5)' : 'none',
                          // Drag and drop visual feedback
                          border: dragOverIndex === index ? '2px dashed #4ade80' : 
                                  finalIsCurrentClip ? '2px solid #ff6b35' : '1px solid #555',
                          transform: dragOverIndex === index ? 'scale(1.1)' : 
                                   finalIsCurrentClip ? 'scale(1.05)' : 'scale(1)',
                          zIndex: dragOverIndex === index ? 20 : 1
                        }}
                        onMouseEnter={(e) => {
                          if (dragOverIndex !== index) {
                            e.currentTarget.style.transform = 'scale(1.05)';
                            e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.3)';
                          }
                        }}
                        onMouseLeave={(e) => {
                          if (dragOverIndex !== index) {
                            e.currentTarget.style.transform = 'scale(1)';
                            e.currentTarget.style.boxShadow = finalIsCurrentClip ? '0 0 8px rgba(255, 107, 53, 0.5)' : 'none';
                          }
                        }}
                        onClick={() => {
                          if (videoPlayerRef.current && videoPlayerRef.current.videoRef?.current) {
                            const video = videoPlayerRef.current.videoRef.current;
                            video.currentTime = clipTimestamp;
                          }
                        }}
                        // Drag and drop event handlers
                        onDragOver={(e) => handleSplitDragOver(e, index)}
                        onDragLeave={handleSplitDragLeave}
                        onDrop={(e) => handleSplitDrop(e, index)}
                        draggable={false}
                      >
                        {/* Video Frame Thumbnail */}
                        {videoReady && videoPlayerRef.current?.videoRef ? (
                          <VideoFrameThumbnail 
                            key={frameKey}
                            videoRef={videoPlayerRef.current?.videoRef}
                            timestamp={clipTimestamp}
                            width={60}
                            height={50}
                          />
                        ) : (
                          <div style={{
                            width: '100%',
                            height: '100%',
                            backgroundColor: '#2a2a2a',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '10px',
                            color: '#666',
                            position: 'relative'
                          }}>
                            <div style={{
                              width: '16px',
                              height: '16px',
                              border: '2px solid #444',
                              borderTop: '2px solid #ff6b35',
                              borderRadius: '50%',
                              animation: 'spin 1s linear infinite'
                            }}></div>
                            <div style={{
                              position: 'absolute',
                              bottom: '2px',
                              fontSize: '8px',
                              color: '#888'
                            }}>
                              {Math.floor(clipTimestamp)}s
                            </div>
                          </div>
                        )}
                        
                        {/* Play Icon Overlay for Current Clip */}
                        {finalIsCurrentClip && (
                          <div style={{
                            position: 'absolute',
                            top: '50%',
                            left: '50%',
                            transform: 'translate(-50%, -50%)',
                            width: '20px',
                            height: '20px',
                            backgroundColor: 'rgba(0,0,0,0.8)',
                            borderRadius: '50%',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: '#ff6b35',
                            fontSize: '12px',
                            fontWeight: 'bold'
                          }}>
                            ▶
                          </div>
                        )}
                        
                        {/* Debug: Show expected highlight frame */}
                        {(() => {
                          const currentScrubberTime = isScrubbing ? scrubberTime : currentTime;
                          const expectedHighlight = currentScrubberTime >= clipStart && currentScrubberTime < clipEnd;
                          return expectedHighlight && !finalIsCurrentClip ? (
                            <div style={{
                              position: 'absolute',
                              top: '2px',
                              right: '2px',
                              width: '8px',
                              height: '8px',
                              backgroundColor: 'red',
                              borderRadius: '50%'
                            }}></div>
                          ) : null;
                        })()}
                        
                        {/* Clip Label */}
                        <div style={{
                          position: 'absolute',
                          top: '2px',
                          left: '2px',
                          fontSize: '8px',
                          color: '#fff',
                          backgroundColor: 'rgba(0,0,0,0.8)',
                          padding: '1px 3px',
                          borderRadius: '2px',
                          fontWeight: '600'
                        }}>
                          Fill
                        </div>
                        
                        {/* Chunk Label */}
                        {chunks.length > 0 && (() => {
                          const chunk = chunks.find(chunk => 
                            index >= chunk.frameStart && index < chunk.frameEnd
                          );
                          
                          if (chunk) {
                            return (
                              <div style={{
                                position: 'absolute',
                                top: '2px',
                                right: '2px',
                                fontSize: '8px',
                                color: '#fff',
                                backgroundColor: chunk.color,
                                padding: '1px 3px',
                                borderRadius: '2px',
                                fontWeight: '600',
                                zIndex: 20
                              }}>
                                {chunk.label.replace('Chunk ', '').replace('Left ', 'L').replace('Right ', 'R')}
                              </div>
                            );
                          }
                          return null;
                        })()}
                        
                        {/* Timestamp Label */}
                        <div style={{
                          position: 'absolute',
                          bottom: '2px',
                          left: '2px',
                          fontSize: '8px',
                          color: '#fff',
                          backgroundColor: 'rgba(0,0,0,0.8)',
                          padding: '1px 3px',
                          borderRadius: '2px',
                          fontWeight: '600'
                        }}>
                          {Math.floor(clipTimestamp)}s
                        </div>
                        
                        {/* Split Point Indicators */}
                        {splitPoints.map((split) => {
                          const frameDuration = duration / 15;
                          const frameIndex = Math.floor(split.time / frameDuration);
                          if (frameIndex === index) {
                            return (
                              <div 
                                key={split.id} 
                                style={{
                                  position: 'absolute',
                                  top: '2px',
                                  right: '2px',
                                  width: '16px',
                                  height: '16px',
                                  backgroundColor: '#ff6b35',
                                  borderRadius: '50%',
                                  border: '2px solid #fff',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  fontSize: '10px',
                                  color: '#fff',
                                  fontWeight: 'bold',
                                  zIndex: 15,
                                  cursor: 'grab',
                                  transition: 'all 0.2s ease',
                                  boxShadow: '0 2px 8px rgba(255, 107, 53, 0.5)'
                                }}
                                draggable={true}
                                onDragStart={(e) => handleSplitDragStart(e, split)}
                                onDragEnd={handleSplitDragEnd}
                                onMouseEnter={(e) => {
                                  e.currentTarget.style.cursor = 'grabbing';
                                  e.currentTarget.style.transform = 'scale(1.2)';
                                  e.currentTarget.style.boxShadow = '0 4px 12px rgba(255, 107, 53, 0.8)';
                                }}
                                onMouseLeave={(e) => {
                                  e.currentTarget.style.cursor = 'grab';
                                  e.currentTarget.style.transform = 'scale(1)';
                                  e.currentTarget.style.boxShadow = '0 2px 8px rgba(255, 107, 53, 0.5)';
                                }}
                              >
                                🔪
                              </div>
                            );
                          }
                          return null;
                        })}
                        
                        {/* Drop Zone Indicator */}
                        {dragOverIndex === index && draggedSplit && (
                          <div style={{
                            position: 'absolute',
                            top: '0px',
                            left: '0px',
                            width: '100%',
                            height: '100%',
                            backgroundColor: 'rgba(74, 222, 128, 0.3)',
                            border: '2px dashed #4ade80',
                            borderRadius: '4px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            zIndex: 25,
                            pointerEvents: 'none'
                          }}>
                            <div style={{
                              fontSize: '16px',
                              color: '#4ade80',
                              fontWeight: 'bold',
                              textShadow: '0 0 8px rgba(74, 222, 128, 0.8)'
                            }}>
                              📍
                            </div>
                          </div>
                        )}
                        
                        {/* Chunk Highlighting - shows which frames are part of chunks */}
                        {chunks.length > 0 && (() => {
                          // Find which chunk this frame belongs to
                          const chunk = chunks.find(chunk => 
                            index >= chunk.frameStart && index < chunk.frameEnd
                          );
                          
                          if (chunk) {
                            return (
                              <div style={{
                                position: 'absolute',
                                top: '0px',
                                left: '0px',
                                width: '100%',
                                height: '100%',
                                backgroundColor: isDraggingChunks ? `${chunk.color}20` : `${chunk.color}15`,
                                border: isDraggingChunks ? `2px solid ${chunk.color}` : `1px solid ${chunk.color}40`,
                                borderRadius: '4px',
                                pointerEvents: 'none',
                                zIndex: 5,
                                transition: 'all 0.3s ease'
                              }} />
                            );
                          }
                          return null;
                        })()}
                        
                        {/* Clip Number */}
                        <div style={{
                          position: 'absolute',
                          bottom: '2px',
                          right: '2px',
                          fontSize: '8px',
                          color: '#fff',
                          backgroundColor: 'rgba(0,0,0,0.8)',
                          padding: '1px 3px',
                          borderRadius: '2px'
                        }}>
                          {index + 1}/15
                        </div>
                      </div>
                    );
                  })}
                </div>
                
                {/* Fit Clips - Removed to simplify timeline and prevent highlighting conflicts */}
              </div>
              
              {/* Crop Selection Overlay on Video Frames */}
              {isCropping && (
                <div style={{
                  position: 'absolute',
                  left: '60px', // Account for the + button
                  top: '0px',
                  width: '928px', // Exact width: 15 frames * 60px + 14 gaps * 2px
                  height: '100%',
                  pointerEvents: 'auto', // Allow pointer events for handles
                  zIndex: 10,
                  overflow: 'hidden' // Prevent overflow beyond video frames
                }}>
                  {/* Crop Start Handle */}
                  <div 
                    style={{
                      position: 'absolute',
                      left: `${((cropStartTime || 0) / duration) * 928}px`, // Use pixel positioning instead of percentage
                      top: '0px',
                      width: '12px', // Make handle wider for easier grabbing
                      height: '100%',
                      backgroundColor: '#ff6b6b',
                      borderRadius: '6px',
                      transform: 'translateX(-50%)',
                      border: '3px solid #fff',
                      boxShadow: '0 4px 12px rgba(0,0,0,0.7), 0 0 20px rgba(255, 107, 107, 0.3)',
                      cursor: 'ew-resize',
                      transition: 'all 0.2s ease',
                      zIndex: 20,
                      animation: 'cropHandlePulse 2s ease-in-out infinite'
                    }}
                    onMouseDown={handleCropStartDrag}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.width = '16px';
                      e.currentTarget.style.backgroundColor = '#ff5252';
                      e.currentTarget.style.boxShadow = '0 6px 16px rgba(255, 82, 82, 0.8), 0 0 30px rgba(255, 82, 82, 0.5)';
                      e.currentTarget.style.animation = 'none';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.width = '12px';
                      e.currentTarget.style.backgroundColor = '#ff6b6b';
                      e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.7), 0 0 20px rgba(255, 107, 107, 0.3)';
                      e.currentTarget.style.animation = 'cropHandlePulse 2s ease-in-out infinite';
                    }}
                    draggable={false}
                  >
                    <div style={{
                      position: 'absolute',
                      top: '-30px',
                      left: '50%',
                      transform: 'translateX(-50%)',
                      fontSize: '11px',
                      color: '#ff6b6b',
                      fontWeight: 'bold',
                      backgroundColor: 'rgba(0,0,0,0.95)',
                      padding: '4px 8px',
                      borderRadius: '6px',
                      whiteSpace: 'nowrap',
                      pointerEvents: 'none',
                      border: '1px solid #ff6b6b',
                      boxShadow: '0 2px 8px rgba(0,0,0,0.5)'
                    }}>
                      START
                    </div>
                  </div>
                  
                  {/* Crop End Handle */}
                  <div 
                    style={{
                      position: 'absolute',
                      left: `${((cropEndTime || duration) / duration) * 928}px`, // Use pixel positioning instead of percentage
                      top: '0px',
                      width: '12px', // Make handle wider for easier grabbing
                      height: '100%',
                      backgroundColor: '#4ade80',
                      borderRadius: '6px',
                      transform: 'translateX(-50%)',
                      border: '3px solid #fff',
                      boxShadow: '0 4px 12px rgba(0,0,0,0.7), 0 0 20px rgba(74, 222, 128, 0.3)',
                      cursor: 'ew-resize',
                      transition: 'all 0.2s ease',
                      zIndex: 20,
                      animation: 'cropHandlePulse 2s ease-in-out infinite'
                    }}
                    onMouseDown={handleCropEndDrag}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.width = '16px';
                      e.currentTarget.style.backgroundColor = '#22c55e';
                      e.currentTarget.style.boxShadow = '0 6px 16px rgba(34, 197, 94, 0.8), 0 0 30px rgba(34, 197, 94, 0.5)';
                      e.currentTarget.style.animation = 'none';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.width = '12px';
                      e.currentTarget.style.backgroundColor = '#4ade80';
                      e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.7), 0 0 20px rgba(74, 222, 128, 0.3)';
                      e.currentTarget.style.animation = 'cropHandlePulse 2s ease-in-out infinite';
                    }}
                    draggable={false}
                  >
                    <div style={{
                      position: 'absolute',
                      top: '-30px',
                      left: '50%',
                      transform: 'translateX(-50%)',
                      fontSize: '11px',
                      color: '#4ade80',
                      fontWeight: 'bold',
                      backgroundColor: 'rgba(0,0,0,0.95)',
                      padding: '4px 8px',
                      borderRadius: '6px',
                      whiteSpace: 'nowrap',
                      pointerEvents: 'none',
                      border: '1px solid #4ade80',
                      boxShadow: '0 2px 8px rgba(0,0,0,0.5)'
                    }}>
                      END
                    </div>
                  </div>
                  
                  {/* Crop Selection Area Highlight */}
                  <div style={{
                    position: 'absolute',
                    left: `${((cropStartTime || 0) / duration) * 928}px`, // Use pixel positioning instead of percentage
                    top: '0px',
                    width: `${(((cropEndTime || duration) - (cropStartTime || 0)) / duration) * 928}px`, // Use pixel positioning instead of percentage
                    height: '100%',
                    backgroundColor: 'rgba(255, 107, 107, 0.15)',
                    border: '2px dashed #ff6b6b',
                    borderRadius: '4px',
                    pointerEvents: 'none',
                    zIndex: 15
                  }}></div>
                  
                  {/* Crop Time Display */}
                  <div style={{
                    position: 'absolute',
                    top: '-45px',
                    left: '50%',
                    transform: 'translateX(-50%)',
                    fontSize: '10px',
                    color: '#ff6b6b',
                    fontWeight: '600',
                    backgroundColor: 'rgba(0,0,0,0.9)',
                    padding: '3px 6px',
                    borderRadius: '4px',
                    whiteSpace: 'nowrap',
                    pointerEvents: 'none',
                    border: '1px solid #ff6b6b',
                    zIndex: 25
                  }}>
                    {cropStartTime !== null && cropEndTime !== null
                      ? `${cropStartTime.toFixed(1)}s → ${cropEndTime.toFixed(1)}s`
                      : 'Set crop range'
                    }
                  </div>
                </div>
              )}
            </div>
            
            {/* Audio Waveform Track */}
            <div style={{
              backgroundColor: '#2a2a2a',
              borderRadius: '6px',
              padding: '15px',
              border: '1px solid #404040',
              height: '60px',
              position: 'relative'
            }}>
              <div style={{
                position: 'absolute',
                top: '10px',
                left: '15px',
                fontSize: '12px',
                color: '#888',
                fontWeight: '500'
              }}>
                Audio {(() => {
                  const isAnalyzing = videoPlayerRef.current?.isAudioAnalyzing || false;
                  const audioDataLength = videoPlayerRef.current?.audioData?.length || 0;
                  return isAnalyzing ? `(Live - ${audioDataLength} samples)` : '(Static)';
                })()}
              </div>
              
              {/* Waveform Visualization */}
              <div style={{
                display: 'flex',
                alignItems: 'flex-end',
                gap: '1px',
                height: '30px',
                marginTop: '20px',
                marginLeft: '60px'
              }}>
                {(() => {
                  // Get audio data from VideoPlayer if available
                  const audioData = videoPlayerRef.current?.audioData || [];
                  const isAnalyzing = videoPlayerRef.current?.isAudioAnalyzing || false;
                  
                  // If no audio data, show placeholder bars
                  if (audioData.length === 0) {
                    return Array.from({ length: 100 }, (_, index) => {
                      const height = Math.random() * 20 + 5;
                      const isActive = (index / 100) * 45 <= currentTime;
                      
                      return (
                        <div key={index} style={{
                          width: '2px',
                          height: `${height}px`,
                          backgroundColor: isActive ? '#ff6b35' : '#555',
                          borderRadius: '1px',
                          transition: 'background-color 0.2s ease'
                        }}></div>
                      );
                    });
                  }
                  
                  // Display actual audio data
                  return audioData.map((amplitude, index) => {
                    const height = Math.max(3, (amplitude / 255) * 25); // Scale amplitude to height
                    const isActive = (index / 100) * 45 <= currentTime;
                    const isPlaying = videoPlayerRef.current?.isPlaying || false;
                    
                    return (
                      <div key={index} style={{
                        width: '2px',
                        height: `${height}px`,
                        backgroundColor: isActive && isPlaying ? '#ff6b35' : 
                                       isActive ? '#ff8c42' : 
                                       isPlaying ? '#666' : '#555',
                        borderRadius: '1px',
                        transition: 'all 0.1s ease',
                        opacity: isPlaying ? 1 : 0.7
                      }}></div>
                    );
                  });
                })()}
              </div>
            </div>
          </div>
          

        </div>
      )}
      
      {/* Hidden canvas for frame capture */}
      <canvas 
        ref={canvasRef} 
        style={{ 
          position: 'absolute', 
          left: '-9999px', 
          top: '-9999px',
          visibility: 'hidden'
        }} 
      />
    </div>
  );

  // Main Video Editor UI
  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      height: '100vh',
      background: 'linear-gradient(135deg, #0f1419 0%, #1a2332 100%)',
      color: '#fff'
    }}>
      {/* Header */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '20px',
        borderBottom: '1px solid #333'
      }}>
        <h1 style={{ fontSize: '24px', fontWeight: '600' }}>🎬 Video Editor</h1>
        <button
          onClick={onBack}
          style={{
            background: '#ff6b35',
            color: 'white',
            border: 'none',
            padding: '12px 24px',
            borderRadius: '8px',
            fontSize: '16px',
            fontWeight: '600',
            cursor: 'pointer',
            transition: 'all 0.3s'
          }}
        >
          ← Back to Clips
        </button>
      </div>
      
      {/* Main Content */}
      <div style={{
        display: 'flex',
        flex: 1,
        overflow: 'hidden'
      }}>
        {/* Video Player Section */}
        <div style={{
          flex: 1,
          padding: '20px',
          display: 'flex',
          flexDirection: 'column'
        }}>
          <div style={{
            background: '#1a1a1a',
            borderRadius: '12px',
            padding: '20px',
            marginBottom: '20px'
          }}>
            <h3 style={{ marginBottom: '16px', fontSize: '18px' }}>Video Player</h3>
            <div style={{
              width: '100%',
              height: '400px',
              background: '#000',
              borderRadius: '8px',
              overflow: 'hidden',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <VideoPlayer
                ref={videoPlayerRef}
                videoId={clip?.id || clip?.video_id || clip?.youtube_id || 'default'}
                startTime={clip?.start_time || 0}
                endTime={clip?.end_time || (clip?.start_time || 0) + 45}
                title={clip?.title || 'Video Clip'}
                clipUrl={clip?.clip_url || clip?.url}
                style={{ width: '100%', height: '100%' }}
                isReady={true}
                enableFaceTracking={faceTrackingEnabled}
                onFacePositionChange={handleFacePositionChange}
              />
            </div>
          </div>
          
          {/* Timeline */}
          <div style={{
            background: '#1a1a1a',
            borderRadius: '12px',
            padding: '20px'
          }}>
            <h3 style={{ marginBottom: '16px', fontSize: '18px' }}>Timeline</h3>
            <div style={{
              display: 'flex',
              gap: '8px',
              marginBottom: '16px'
            }}>
              {timelineClips.map((timelineClip, index) => (
                <div key={index} style={{
                  background: '#333',
                  padding: '8px 16px',
                  borderRadius: '6px',
                  fontSize: '14px',
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}>
                  {timelineClip.type}
                </div>
              ))}
            </div>
            <div style={{
              background: '#333',
              height: '60px',
              borderRadius: '6px',
              display: 'flex',
              alignItems: 'center',
              padding: '0 16px',
              fontSize: '14px',
              color: '#888'
            }}>
              Current Time: {formatTime(currentTime)} / {formatTime(duration)}
            </div>
          </div>
        </div>
        
        {/* Split Manager */}
        {showSplitManager && splitPoints.length > 0 && (
          <div style={{
            backgroundColor: '#2a2a2a',
            borderTop: '1px solid #333',
            padding: '20px',
            marginBottom: '20px'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
              <h3 style={{ color: '#fff', margin: 0, fontSize: '16px' }}>📋 Split Manager</h3>
              <button 
                onClick={() => setShowSplitManager(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#888',
                  fontSize: '14px',
                  cursor: 'pointer'
                }}
              >
                ✕ Close
              </button>
            </div>
            
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginBottom: '15px' }}>
              {splitPoints.map((split, index) => (
                <div key={split.id} style={{
                  background: '#3a3a3a',
                  border: '1px solid #555',
                  borderRadius: '6px',
                  padding: '10px',
                  minWidth: '120px',
                  position: 'relative'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '5px' }}>
                    <span style={{ color: '#ff6b35', fontSize: '12px', fontWeight: 'bold' }}>
                      {split.label}
                    </span>
                    <button 
                      onClick={() => setSplitPoints(prev => prev.filter(s => s.id !== split.id))}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: '#ff4444',
                        fontSize: '12px',
                        cursor: 'pointer',
                        padding: '2px'
                      }}
                    >
                      ✕
                    </button>
                  </div>
                  <div style={{ color: '#ccc', fontSize: '12px' }}>
                    Time: {formatTime(split.time)}
                  </div>
                  <div style={{ color: '#888', fontSize: '10px' }}>
                    Duration: {index === 0 ? formatTime(split.time) : formatTime(split.time - splitPoints[index - 1].time)}
                  </div>
                  <div style={{ color: '#666', fontSize: '9px', fontStyle: 'italic' }}>
                    Frame: {Math.floor(split.time / (duration / 15)) + 1}/15
                  </div>
                  
                  {/* Chunk Information */}
                  {index < splitPoints.length - 1 && (
                    <div style={{ 
                      color: '#4ade80', 
                      fontSize: '9px', 
                      fontStyle: 'italic',
                      marginTop: '3px',
                      padding: '2px 4px',
                      backgroundColor: 'rgba(74, 222, 128, 0.1)',
                      borderRadius: '3px',
                      border: '1px solid rgba(74, 222, 128, 0.3)'
                    }}>
                      Chunk {index + 1}: {formatTime(splitPoints[index + 1].time - split.time)}
                    </div>
                  )}
                  <button 
                    onClick={() => {
                      if (videoPlayerRef.current?.videoRef?.current) {
                        videoPlayerRef.current.videoRef.current.currentTime = split.time;
                      }
                    }}
                    style={{
                      background: '#666',
                      border: '1px solid #666',
                      color: '#fff',
                      fontSize: '10px',
                      cursor: 'pointer',
                      padding: '4px 8px',
                      borderRadius: '4px',
                      marginTop: '5px',
                      width: '100%'
                    }}
                  >
                    Go to Split
                  </button>
                </div>
              ))}
            </div>
            
            <div style={{ display: 'flex', gap: '10px' }}>
              <button 
                onClick={() => setSplitPoints([])}
                style={{
                  background: '#ff4444',
                  border: '1px solid #ff4444',
                  color: '#fff',
                  fontSize: '12px',
                  cursor: 'pointer',
                  padding: '6px 12px',
                  borderRadius: '4px'
                }}
              >
                Clear All Splits
              </button>
              <button 
                onClick={() => {
                  // Export split points as JSON
                  const dataStr = JSON.stringify(splitPoints, null, 2);
                  const dataBlob = new Blob([dataStr], { type: 'application/json' });
                  const url = URL.createObjectURL(dataBlob);
                  const link = document.createElement('a');
                  link.href = url;
                  link.download = `video-splits-${new Date().toISOString().split('T')[0]}.json`;
                  link.click();
                  URL.revokeObjectURL(url);
                }}
                style={{
                  background: '#4ade80',
                  border: '1px solid #4ade80',
                  color: '#fff',
                  fontSize: '12px',
                  cursor: 'pointer',
                  padding: '6px 12px',
                  borderRadius: '4px'
                }}
              >
                📤 Export Splits
              </button>
            </div>
          </div>
        )}
        
        {/* Chunk Manager */}
        {chunks.length > 0 && (
          <div style={{
            backgroundColor: '#2a2a2a',
            borderTop: '1px solid #333',
            padding: '20px',
            marginBottom: '20px'
          }}>
            <h3 style={{ color: '#fff', margin: 0, fontSize: '16px', marginBottom: '15px' }}>🎬 Video Chunks</h3>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
              {chunks.map((chunk) => (
                <div key={chunk.id} style={{
                  background: '#3a3a3a',
                  border: `2px solid ${chunk.color}`,
                  borderRadius: '8px',
                  padding: '12px',
                  minWidth: '140px',
                  position: 'relative'
                }}>
                  <div style={{ 
                    color: chunk.color, 
                    fontSize: '12px', 
                    fontWeight: 'bold',
                    marginBottom: '8px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}>
                    <span style={{
                      width: '8px',
                      height: '8px',
                      backgroundColor: chunk.color,
                      borderRadius: '50%'
                    }}></span>
                    {chunk.label}
                  </div>
                  <div style={{ color: '#ccc', fontSize: '11px', marginBottom: '4px' }}>
                    Start: {formatTime(chunk.startTime)}
                  </div>
                  <div style={{ color: '#ccc', fontSize: '11px', marginBottom: '4px' }}>
                    End: {formatTime(chunk.endTime)}
                  </div>
                  <div style={{ color: '#ccc', fontSize: '11px', marginBottom: '4px' }}>
                    Frames: {chunk.frameStart + 1}-{chunk.frameEnd}
                  </div>
                  <div style={{ 
                    color: chunk.color, 
                    fontSize: '12px', 
                    fontWeight: 'bold',
                    backgroundColor: `${chunk.color}15`,
                    padding: '4px 8px',
                    borderRadius: '4px',
                    textAlign: 'center',
                    marginTop: '8px'
                  }}>
                    Duration: {formatTime(chunk.endTime - chunk.startTime)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
        
        {/* Controls Panel */}
        <div style={{
          width: '300px',
          background: '#1a1a1a',
          borderLeft: '1px solid #333',
          padding: '20px',
          overflowY: 'auto'
        }}>
          <h3 style={{ marginBottom: '20px', fontSize: '18px' }}>Controls</h3>
          
          
        </div>
      </div>
      
      {/* CSS Animations for Crop Handles */}
      <style>{`
        @keyframes cropHandlePulse {
          0%, 100% {
            opacity: 1;
            transform: translateX(-50%) scale(1);
          }
          50% {
            opacity: 0.8;
            transform: translateX(-50%) scale(1.05);
          }
        }
      `}</style>
    </div>
  );
}



// AudioToTextPage component
function AudioToTextPage({ onBack, setPage }) {
  const [selectedFile, setSelectedFile] = useState(null);
  const [transcript, setTranscript] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState('');
  const [summary, setSummary] = useState('');
  const [isSummarizing, setIsSummarizing] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState('en');
  const [savedTranscripts, setSavedTranscripts] = useState(() => {
    // Load saved transcripts from localStorage
    try {
      const saved = localStorage.getItem('audioTranscripts');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [showSavedTranscripts, setShowSavedTranscripts] = useState(true);
  const [translatedTranscript, setTranslatedTranscript] = useState('');
  const [isTranslating, setIsTranslating] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const fileInputRef = useRef(null);

  // Detect mobile screen size
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth <= 768);
    };
    
    checkMobile();
    window.addEventListener('resize', checkMobile);
    
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Language options with and without emojis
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
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          text: text,
          target_language: targetLanguage,
          source_language: 'en'
        })
      });

      if (response.ok) {
        const data = await response.json();
        if (data.translated_text) {
          setTranslatedTranscript(data.translated_text);
        } else {
          setError('Translation failed. Please try again.');
          setTranslatedTranscript(text);
        }
      } else {
        setError('Translation failed. Please try again.');
        setTranslatedTranscript(text);
      }
    } catch (error) {
      console.error('Translation error:', error);
      setError('Translation failed. Please try again.');
      setTranslatedTranscript(text);
    } finally {
      setIsTranslating(false);
    }
  };

  const handleLanguageChange = (newLanguage) => {
    setSelectedLanguage(newLanguage);
    if (transcript) {
      translateTranscript(transcript, newLanguage);
    }
  };

  const handleFileChange = async (e) => {
    const file = e.target.files[0];
    if (file) {
      setSelectedFile(file);
      setTranscript('');
      setSummary('');
      setError('');
      
      // Automatically start transcription
      await handleTranscribe(file);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragOver(false);
  };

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
        
        // Automatically start transcription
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
      const response = await fetch(`${API_URL}/api/upload_audio`, {
        method: 'POST',
        body: formData
      });
      
      if (response.ok) {
        const data = await response.json();
        if (data.transcript) {
          // Clean up transcript text using enhanced cleaning function
          const cleanedTranscript = typeof data.transcript === 'string' 
            ? cleanTranscriptText(data.transcript)
            : data.transcript;
          
          setTranscript(cleanedTranscript);
          
          // Set the transcript and translate if needed
          setTranslatedTranscript(cleanedTranscript);
          if (selectedLanguage !== 'en') {
            translateTranscript(data.transcript, selectedLanguage);
          }
          
          // Save transcript to localStorage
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
    } catch (error) {
      setError('Network error. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleAISummarize = async () => {
    if (!transcript) {
      setError('No transcript available to summarize');
      return;
    }
    
    setIsSummarizing(true);
    setError('');
    setSummary('');
    
    try {
      // Show progress feedback
      const progressSteps = [
        'Analyzing transcript content...',
        'Identifying key points...',
        'Generating concise summary...',
        'Finalizing summary...'
      ];
      
      let currentStep = 0;
      const progressInterval = setInterval(() => {
        if (currentStep < progressSteps.length - 1) {
          currentStep++;
        }
      }, 1000);
      
      const response = await fetch(`${API_URL}/api/summarize`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({ 
          text: transcript,
          language: selectedLanguage,
          max_length: 200,
          style: 'concise'
        })
      });
      
      clearInterval(progressInterval);
      
      if (response.ok) {
        const data = await response.json();
        if (data.summary) {
          setSummary(data.summary);
          // Clear any previous errors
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
    } catch (error) {
      console.error('AI Summarization error:', error);
      if (error.name === 'TypeError' && error.message.includes('fetch')) {
        setError('Network error: Unable to connect to AI service. Please check your connection.');
      } else {
        setError(`AI Summarization error: ${error.message || 'Unknown error occurred'}`);
      }
    } finally {
      setIsSummarizing(false);
    }
  };

  return (
    <div style={{ 
      minHeight: '100vh', 
      background: 'linear-gradient(135deg, #0f1419 0%, #1a2332 100%)', 
      color: '#ffffff',
      padding: 'clamp(16px, 4vw, 32px) 0',
      fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
    }}>
      <style>
        {`
          /* Custom scrollbar styling for history cards */
          .history-scroll::-webkit-scrollbar {
            height: 8px;
          }
          .history-scroll::-webkit-scrollbar-track {
            background: #2a2a2a;
            border-radius: 4px;
          }
          .history-scroll::-webkit-scrollbar-thumb {
            background: linear-gradient(135deg, #a259ff 0%, #8f4fff 100%);
            border-radius: 4px;
          }
          .history-scroll::-webkit-scrollbar-thumb:hover {
            background: linear-gradient(135deg, #8f4fff 0%, #7c3aed 100%);
          }
          /* Custom scrollbar styling for horizontal project cards */
          .horizontal-scroll::-webkit-scrollbar {
            height: 8px;
          }
          .horizontal-scroll::-webkit-scrollbar-track {
            background: #2a2a2a;
            border-radius: 4px;
          }
          .horizontal-scroll::-webkit-scrollbar-thumb {
            background: linear-gradient(135deg, #f39c12 0%, #f1c40f 100%);
            border-radius: 4px;
          }
          .horizontal-scroll::-webkit-scrollbar-thumb:hover {
            background: linear-gradient(135deg, #e67e22 0%, #f39c12 100%);
          }
          .voice-history-scroll::-webkit-scrollbar {
            height: 8px;
          }
          .voice-history-scroll::-webkit-scrollbar-track {
            background: #2a2a2a;
            border-radius: 4px;
          }
          .voice-history-scroll::-webkit-scrollbar-thumb {
            background: linear-gradient(135deg, #e67e22 0%, #d35400 100%);
            border-radius: 4px;
          }
          .voice-history-scroll::-webkit-scrollbar-thumb:hover {
            background: linear-gradient(135deg, #d35400 0%, #c0392b 100%);
          }
          
          /* Mobile responsive styles for transcript buttons */
          @media (max-width: 768px) {
            .transcript-buttons-container {
              flex-direction: row !important;
              flex-wrap: nowrap !important;
              justify-content: space-between !important;
              gap: 8px !important;
              width: 100% !important;
            }
            
            .transcript-buttons-container select,
            .transcript-buttons-container button {
              flex: 1 !important;
              min-width: 0 !important;
              font-size: 12px !important;
              padding: 8px 12px !important;
            }
            
            /* Hide transcript header text on mobile */
            .transcript-header-text {
              display: none !important;
            }
            
            /* Hide download icon and change text on mobile */
            .download-pdf-button .download-icon {
              display: none !important;
            }
            
            .download-pdf-button .download-text {
              display: none !important;
            }
            
            .download-pdf-button::after {
              content: "Download" !important;
            }
            
            /* Hide flag emojis in language selector on mobile */
            .language-selector {
              font-size: 12px !important;
            }
            
            /* Reduce history box width by half on mobile */
            .history-box {
              width: 130px !important;
            }
          }
        `}
      </style>
      <div style={{ 
        maxWidth: 'clamp(320px, 95vw, 1400px)', 
        margin: '0 auto', 
        padding: '0 clamp(8px, 3vw, 16px)',
        width: '100%'
      }}>
        <div style={{ 
          background: 'transparent', 
          borderRadius: '0', 
          boxShadow: 'none', 
          border: 'none',
          padding: '0',
          marginBottom: '0'
        }}>
          <div style={{ 
            display: 'flex', 
            flexDirection: 'column',
            justifyContent: 'space-between', 
            alignItems: 'center', 
            marginBottom: 'clamp(24px, 6vw, 48px)',
            padding: 'clamp(16px, 3vw, 24px) 0',
            borderBottom: 'none',
            gap: 'clamp(16px, 3vw, 24px)',
            flexWrap: 'wrap'
          }}>
            <div style={{ 
              display: 'flex', 
              flexDirection: 'column', 
              gap: 'clamp(8px, 2vw, 12px)',
              flex: '1',
              minWidth: 'clamp(200px, 50vw, 400px)'
            }}>
              <h1 
                onClick={() => setPage('home')}
                style={{ 
                  fontSize: 'clamp(24px, 6vw, 36px)', 
                  fontWeight: '800', 
                  color: '#a259ff',
                  textTransform: 'uppercase',
                  letterSpacing: '-1px',
                  margin: '0',
                  fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                  textShadow: '0 2px 8px rgba(162, 89, 255, 0.3)',
                  lineHeight: '1.2',
                  transform: 'translateY(-30px) translateX(-400px)',
                  cursor: 'pointer',
                  transition: 'color 0.2s ease'
                }}
                onMouseEnter={(e) => e.target.style.color = '#8f4fff'}
                onMouseLeave={(e) => e.target.style.color = '#a259ff'}
              >
                Sonic AI
              </h1>
            </div>
            <button
              onClick={onBack}
              style={{
                padding: 'clamp(10px, 2.5vw, 14px) clamp(20px, 5vw, 28px)',
                background: 'linear-gradient(135deg, #a259ff 0%, #8f4fff 100%)',
                color: '#ffffff',
                border: 'none',
                borderRadius: 'clamp(8px, 2vw, 12px)',
                fontSize: 'clamp(12px, 2.5vw, 16px)',
                fontWeight: '700',
                cursor: 'pointer',
                transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                boxShadow: '0 4px 15px rgba(0, 0, 0, 0.2)',
                fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                transform: 'translateY(-90px) translateX(490px)',
                filter: 'brightness(1)',
                whiteSpace: 'nowrap',
                minWidth: 'clamp(120px, 25vw, 160px)',
                height: 'clamp(40px, 8vw, 48px)'
              }}
              onMouseEnter={(e) => {
                e.target.style.transform = 'translateY(-90px) translateX(490px) scale(1.02)';
                e.target.style.boxShadow = '0 6px 20px rgba(0, 0, 0, 0.3)';
                e.target.style.filter = 'brightness(1.1)';
              }}
              onMouseLeave={(e) => {
                e.target.style.transform = 'translateY(-90px) translateX(490px)';
                e.target.style.boxShadow = '0 4px 15px rgba(0, 0, 0, 0.2)';
                e.target.style.filter = 'brightness(1)';
              }}
            >
              ← Back to Home
            </button>
          </div>

          <div style={{ 
            display: 'grid', 
            gap: 'clamp(16px, 4vw, 24px)',
            gridTemplateColumns: '1fr'
          }}>
            {/* Enhanced File Upload with Drag & Drop */}
            <div 
              style={{
                border: '3px dashed',
                borderColor: isDragOver ? '#a259ff' : '#4a5568',
                borderRadius: 'clamp(16px, 3vw, 20px)',
                padding: 'clamp(32px, 6vw, 64px) clamp(20px, 4vw, 48px)',
                textAlign: 'center',
                transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                background: isDragOver ? 'rgba(162, 89, 255, 0.15)' : 'rgba(74, 85, 104, 0.08)',
                cursor: 'pointer',
                transform: isDragOver ? 'scale(1.02) translateY(-120px)' : 'translateY(-120px)',
                boxShadow: isDragOver ? '0 12px 40px rgba(162, 89, 255, 0.25)' : '0 4px 20px rgba(74, 85, 104, 0.1)',
                position: 'relative',
                overflow: 'hidden',
                minHeight: 'clamp(200px, 40vw, 300px)',
                maxWidth: 'calc(100% - 50px)',
                margin: '0 auto'
              }}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current && fileInputRef.current.click()}
            >
              {/* Background Pattern */}
              <div style={{
                position: 'absolute',
                top: '0',
                left: '0',
                right: '0',
                bottom: '0',
                background: 'radial-gradient(circle at 20% 80%, rgba(162, 89, 255, 0.05) 0%, transparent 50%), radial-gradient(circle at 80% 20%, rgba(162, 89, 255, 0.05) 0%, transparent 50%)',
                pointerEvents: 'none'
              }}></div>
              
              <input
                ref={fileInputRef}
                type="file"
                accept="audio/*,video/*"
                onChange={handleFileChange}
                style={{ display: 'none' }}
                id="audio-file"
              />
              {isProcessing ? (
                <>
                  {/* Processing Spinner */}
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 'clamp(12px, 3vw, 16px)',
                    marginBottom: 'clamp(16px, 3vw, 24px)',
                    position: 'relative',
                    zIndex: '2'
                  }}>
                    <svg 
                      style={{ 
                        animation: 'spin 1.2s linear infinite',
                        filter: 'drop-shadow(0 2px 4px rgba(162, 89, 255, 0.3))'
                      }} 
                      width="clamp(32px, 6vw, 48px)" 
                      height="clamp(32px, 6vw, 48px)" 
                      xmlns="http://www.w3.org/2000/svg" 
                      fill="none" 
                      viewBox="0 0 24 24"
                    >
                      <circle 
                        style={{ opacity: '0.25' }} 
                        cx="12" 
                        cy="12" 
                        r="10" 
                        stroke="#a259ff" 
                        strokeWidth="4"
                      ></circle>
                      <path 
                        style={{ opacity: '0.75' }} 
                        fill="#a259ff" 
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      ></path>
                    </svg>
                    <div style={{
                      fontSize: 'clamp(18px, 4vw, 24px)',
                      fontWeight: '700',
                      color: '#a259ff',
                      fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                      textAlign: 'center'
                    }}>
                      Processing File...
                    </div>
                  </div>
                  
                  {/* Processing Description */}
                  <p style={{ 
                    fontSize: 'clamp(14px, 3vw, 18px)', 
                    color: '#b0aecd', 
                    marginBottom: 'clamp(16px, 3vw, 20px)',
                    fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                    position: 'relative',
                    zIndex: '2',
                    textAlign: 'center',
                    lineHeight: '1.4',
                    maxWidth: 'clamp(280px, 80vw, 600px)',
                    margin: '0 auto clamp(16px, 3vw, 20px) auto'
                  }}>
                    Transcribing your file. This may take a few moments...
                  </p>

                  {/* Progress Steps */}
                  <div style={{
                    display: 'flex',
                    gap: 'clamp(8px, 2vw, 12px)',
                    justifyContent: 'center',
                    flexWrap: 'wrap',
                    marginBottom: 'clamp(20px, 4vw, 32px)',
                    position: 'relative',
                    zIndex: '2'
                  }}>
                    {['Uploading', 'Converting', 'Transcribing', 'Finalizing'].map((step, index) => (
                      <div key={index} style={{
                        padding: 'clamp(6px, 1.5vw, 8px) clamp(12px, 3vw, 16px)',
                        background: index <= Math.floor(Date.now() / 1000) % 4 ? '#a259ff' : 'rgba(162, 89, 255, 0.2)',
                        color: index <= Math.floor(Date.now() / 1000) % 4 ? '#ffffff' : '#a259ff',
                        borderRadius: '20px',
                        fontSize: 'clamp(10px, 2vw, 12px)',
                        fontWeight: '600',
                        transition: 'all 0.5s cubic-bezier(0.4, 0, 0.2, 1)',
                        fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                        transform: index <= Math.floor(Date.now() / 1000) % 4 ? 'scale(1.05)' : 'scale(1)',
                        boxShadow: index <= Math.floor(Date.now() / 1000) % 4 ? '0 4px 15px rgba(162, 89, 255, 0.4)' : 'none'
                      }}>
                        {step}
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <>
                  <div style={{ 
                    fontSize: 'clamp(32px, 8vw, 64px)', 
                    marginBottom: 'clamp(16px, 3vw, 24px)',
                    filter: 'drop-shadow(0 4px 8px rgba(162, 89, 255, 0.3))',
                    position: 'relative',
                    zIndex: '2'
                  }}></div>
                  <p style={{ 
                    fontSize: 'clamp(14px, 3.5vw, 22px)', 
                    color: '#ffffff', 
                    marginBottom: 'clamp(8px, 2vw, 12px)', 
                    fontWeight: '700',
                    fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                    position: 'relative',
                    zIndex: '2',
                    lineHeight: '1.3',
                    maxWidth: 'clamp(280px, 80vw, 600px)',
                    margin: '0 auto clamp(8px, 2vw, 12px) auto'
                  }}>
                    {selectedFile ? selectedFile.name : 'Click to select or drag & drop audio/video file'}
                  </p>
                  <p style={{ 
                    fontSize: 'clamp(12px, 2.5vw, 16px)', 
                    color: '#b0aecd', 
                    marginBottom: 'clamp(20px, 4vw, 32px)',
                    fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                    position: 'relative',
                    zIndex: '2',
                    maxWidth: 'clamp(250px, 70vw, 500px)',
                    margin: '0 auto clamp(20px, 4vw, 32px) auto'
                  }}>
                    Supports MP3, WAV, MP4, and other audio/video formats
                  </p>
                </>
              )}
              
              {!isProcessing && (
                <>
                  <button
                    style={{
                      padding: 'clamp(12px, 3vw, 18px) clamp(24px, 6vw, 36px)',
                      background: 'linear-gradient(135deg, #a259ff 0%, #8f4fff 100%)',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: 'clamp(12px, 3vw, 16px)',
                      fontSize: 'clamp(14px, 3vw, 18px)',
                      fontWeight: '700',
                      cursor: 'pointer',
                      transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                      boxShadow: '0 6px 25px rgba(162, 89, 255, 0.4)',
                      fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                      transform: 'translateY(0) scale(1)',
                      filter: 'brightness(1)',
                      position: 'relative',
                      zIndex: '2',
                      minWidth: 'clamp(140px, 30vw, 200px)',
                      minHeight: 'clamp(44px, 8vw, 52px)'
                    }}
                    onMouseEnter={(e) => {
                      e.target.style.background = 'linear-gradient(135deg, #8f4fff 0%, #7c3aed 100%)';
                      e.target.style.transform = 'translateY(-3px) scale(1.05)';
                      e.target.style.boxShadow = '0 10px 35px rgba(162, 89, 255, 0.5)';
                      e.target.style.filter = 'brightness(1.1)';
                    }}
                    onMouseLeave={(e) => {
                      e.target.style.background = 'linear-gradient(135deg, #a259ff 0%, #8f4fff 100%)';
                      e.target.style.transform = 'translateY(0) scale(1)';
                      e.target.style.boxShadow = '0 6px 25px rgba(162, 89, 255, 0.4)';
                      e.target.style.filter = 'brightness(1)';
                    }}
                  >
                    Choose Files
                  </button>
                  
                  <div style={{ 
                    marginTop: 'clamp(16px, 3vw, 20px)', 
                    color: '#a259ff', 
                    fontWeight: '600', 
                    fontSize: 'clamp(12px, 2.5vw, 16px)',
                    fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                    animation: isDragOver ? 'bounce 0.6s ease-in-out' : 'none',
                    transform: isDragOver ? 'scale(1.05)' : 'scale(1)',
                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                    position: 'relative',
                    zIndex: '2'
                  }}>
                    Drop your file here to upload
                  </div>
                </>
              )}
            </div>


            {error && (
              <div style={{
                width: '100%',
                maxWidth: 'clamp(280px, 90vw, 900px)',
                margin: '0 auto',
                background: 'rgba(239, 68, 68, 0.1)',
                border: '1.5px solid #ef4444',
                borderRadius: 'clamp(12px, 2.5vw, 16px)',
                padding: 'clamp(16px, 3vw, 24px)',
                color: '#ffffff',
                fontSize: 'clamp(12px, 2.5vw, 16px)',
                fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                boxShadow: '0 2px 12px rgba(239, 68, 68, 0.20)',
                animation: 'shake 0.5s ease-in-out'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'clamp(8px, 2vw, 12px)', marginBottom: 'clamp(8px, 2vw, 12px)' }}>
                  <div style={{ 
                    width: 'clamp(20px, 4vw, 24px)', 
                    height: 'clamp(20px, 4vw, 24px)', 
                    background: '#ef4444', 
                    borderRadius: '50%', 
                    display: 'flex', 
                    alignItems: 'center', 
                    justifyContent: 'center',
                    fontSize: 'clamp(12px, 2.5vw, 14px)',
                    fontWeight: 'bold'
                  }}>
                    ⚠️
                  </div>
                  <div style={{ 
                    fontWeight: '700', 
                    fontSize: 'clamp(14px, 3vw, 18px)', 
                    color: '#ef4444',
                    fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
                  }}>
                    {error.includes('Network error') ? 'Connection Error' :
                     error.includes('Failed to fetch') ? 'Service Unavailable' :
                     error.includes('transcription failed') ? 'Transcription Failed' :
                     error.includes('summarization failed') ? 'AI Summarization Failed' :
                     error.includes('No transcript') ? 'No Content Available' :
                     'Error Occurred'}
                  </div>
                </div>
                
                <div style={{ 
                  color: '#fca5a5', 
                  lineHeight: '1.6', 
                  marginBottom: 'clamp(12px, 3vw, 16px)',
                  fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
                }}>
                {error}
                </div>
                
                <div style={{ 
                  display: 'flex', 
                  gap: 'clamp(8px, 2vw, 12px)', 
                  flexWrap: 'wrap',
                  justifyContent: 'flex-start'
                }}>
                  {error.includes('Network error') && (
                    <button
                      onClick={() => window.location.reload()}
                      style={{
                        padding: 'clamp(6px, 1.5vw, 8px) clamp(12px, 3vw, 16px)',
                        background: '#ef4444',
                        color: '#ffffff',
                        border: 'none',
                        borderRadius: 'clamp(6px, 1.5vw, 8px)',
                        fontSize: 'clamp(10px, 2vw, 14px)',
                        fontWeight: '600',
                        cursor: 'pointer',
                        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                        fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                        transform: 'translateY(0) scale(1)',
                        filter: 'brightness(1)',
                        minWidth: 'clamp(100px, 20vw, 140px)',
                        minHeight: 'clamp(32px, 6vw, 40px)'
                      }}
                      onMouseEnter={(e) => {
                        e.target.style.background = '#dc2626';
                        e.target.style.transform = 'translateY(-1px) scale(1.05)';
                        e.target.style.filter = 'brightness(1.1)';
                      }}
                      onMouseLeave={(e) => {
                        e.target.style.background = '#ef4444';
                        e.target.style.transform = 'translateY(0) scale(1)';
                        e.target.style.filter = 'brightness(1)';
                      }}
                    >
                      🔄 Refresh Page
                    </button>
                  )}
                  
                  {error.includes('transcription failed') && (
                    <button
                      onClick={() => setError('')}
                      style={{
                        padding: 'clamp(6px, 1.5vw, 8px) clamp(12px, 3vw, 16px)',
                        background: '#6b7280',
                        color: '#ffffff',
                        border: 'none',
                        borderRadius: 'clamp(6px, 1.5vw, 8px)',
                        fontSize: 'clamp(10px, 2vw, 14px)',
                        fontWeight: '600',
                        cursor: 'pointer',
                        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                        fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                        transform: 'translateY(0) scale(1)',
                        filter: 'brightness(1)',
                        minWidth: 'clamp(100px, 20vw, 140px)',
                        minHeight: 'clamp(32px, 6vw, 40px)'
                      }}
                      onMouseEnter={(e) => {
                        e.target.style.background = '#4b5563';
                        e.target.style.transform = 'translateY(-1px) scale(1.05)';
                        e.target.style.filter = 'brightness(1.1)';
                      }}
                      onMouseLeave={(e) => {
                        e.target.style.background = '#6b7280';
                        e.target.style.transform = 'translateY(0) scale(1)';
                        e.target.style.filter = 'brightness(1)';
                      }}
                    >
                      ✖️ Clear Error
                    </button>
                  )}
                  
                  {error.includes('No transcript') && (
                    <button
                      onClick={() => setError('')}
                      style={{
                        padding: 'clamp(6px, 1.5vw, 8px) clamp(12px, 3vw, 16px)',
                        background: '#6b7280',
                        color: '#ffffff',
                        border: 'none',
                        borderRadius: 'clamp(6px, 1.5vw, 8px)',
                        fontSize: 'clamp(10px, 2vw, 14px)',
                        fontWeight: '600',
                        cursor: 'pointer',
                        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                        fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                        transform: 'translateY(0) scale(1)',
                        filter: 'brightness(1)',
                        minWidth: 'clamp(100px, 20vw, 140px)',
                        minHeight: 'clamp(32px, 6vw, 40px)'
                      }}
                      onMouseEnter={(e) => {
                        e.target.style.background = '#4b5563';
                        e.target.style.transform = 'translateY(-1px) scale(1.05)';
                        e.target.style.filter = 'brightness(1.1)';
                      }}
                      onMouseLeave={(e) => {
                        e.target.style.background = '#6b7280';
                        e.target.style.transform = 'translateY(0) scale(1)';
                        e.target.style.filter = 'brightness(1)';
                      }}
                    >
                      ✖️ Clear Error
                    </button>
                  )}
                  
                  <button
                    onClick={() => setError('')}
                    style={{
                      padding: 'clamp(6px, 1.5vw, 8px) clamp(12px, 3vw, 16px)',
                      background: '#6b7280',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: 'clamp(6px, 1.5vw, 8px)',
                      fontSize: 'clamp(10px, 2vw, 14px)',
                      fontWeight: '600',
                      cursor: 'pointer',
                      transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                      fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                      transform: 'translateY(0) scale(1)',
                      filter: 'brightness(1)',
                      minWidth: 'clamp(100px, 20vw, 140px)',
                      minHeight: 'clamp(32px, 6vw, 40px)'
                    }}
                    onMouseEnter={(e) => {
                      e.target.style.background = '#4b5563';
                      e.target.style.transform = 'translateY(-1px) scale(1.05)';
                      e.target.style.filter = 'brightness(1.1)';
                    }}
                    onMouseLeave={(e) => {
                      e.target.style.background = '#6b7280';
                      e.target.style.transform = 'translateY(0) scale(1)';
                      e.target.style.filter = 'brightness(1)';
                    }}
                  >
                    ✖️ Dismiss
                  </button>
                </div>
                
                {/* Helpful Tips */}
                <div style={{ 
                  marginTop: 'clamp(12px, 3vw, 16px)', 
                  padding: 'clamp(12px, 2.5vw, 16px)', 
                  background: 'rgba(59, 130, 246, 0.1)', 
                  borderRadius: 'clamp(8px, 2vw, 12px)', 
                  border: '1px solid rgba(59, 130, 246, 0.3)' 
                }}>
                  <div style={{ 
                    fontSize: 'clamp(10px, 2vw, 14px)', 
                    color: '#3b82f6', 
                    fontWeight: '600', 
                    marginBottom: 'clamp(6px, 1.5vw, 8px)',
                    fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
                  }}>
                    💡 Troubleshooting Tips:
                  </div>
                  <ul style={{ 
                    color: '#93c5fd', 
                    fontSize: 'clamp(10px, 2vw, 14px)', 
                    lineHeight: '1.5',
                    margin: '0',
                    paddingLeft: 'clamp(16px, 3vw, 20px)',
                    fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
                  }}>
                    {error.includes('Network error') && (
                      <li>Check your internet connection and try again</li>
                    )}
                    {error.includes('transcription failed') && (
                      <>
                        <li>Ensure your audio/video file is not corrupted</li>
                        <li>Try with a different file format (MP3, WAV, MP4)</li>
                        <li>Check if the file size is within limits</li>
                      </>
                    )}
                    {error.includes('summarization failed') && (
                      <>
                        <li>Make sure you have a valid transcript</li>
                        <li>Try refreshing the page and summarizing again</li>
                        <li>Check if the AI service is available</li>
                      </>
                    )}
                    <li>If the problem persists, try refreshing the page</li>
                  </ul>
                </div>
              </div>
            )}

            {transcript && (
              <div style={{ display: 'grid', gap: '24px' }}>
                {/* Enhanced Transcript Display */}
                <div style={{
                  width: '100%',
                  maxWidth: '900px',
                  margin: '0 auto',
                  background: 'rgba(24,24,36,0.98)',
                  borderRadius: '16px',
                  boxShadow: '0 2px 12px rgba(162, 89, 255, 0.20)',
                  padding: 'clamp(24px, 4vw, 32px)',
                  color: '#ffffff',
                  fontSize: 'clamp(16px, 3vw, 18px)',
                  fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                  border: 'none',
                  fontWeight: '400',
                  animation: 'slideInUp 0.5s ease-out'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                    <div 
                      className="transcript-header-text"
                      style={{ 
                        fontWeight: '700', 
                        fontSize: 'clamp(18px, 3.5vw, 22px)', 
                        color: '#a259ff',
                        fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px'
                      }}>
                      <div style={{
                        width: '8px',
                        height: '8px',
                        background: '#a259ff',
                        borderRadius: '50%',
                        boxShadow: '0 0 8px rgba(162, 89, 255, 0.6)'
                      }}></div>
                      Transcript
                    </div>
                    <div style={{ 
                      display: 'flex', 
                      gap: '12px', 
                      flexWrap: 'wrap',
                      justifyContent: 'flex-end',
                      alignItems: 'center'
                    }}
                    className="transcript-buttons-container"
                    >
                      {/* Language Selector */}
                      <select
                        className="language-selector"
                        value={selectedLanguage}
                        onChange={(e) => handleLanguageChange(e.target.value)}
                        style={{
                          padding: '8px 16px',
                          background: '#a259ff',
                          color: '#ffffff',
                          border: 'none',
                          borderRadius: '8px',
                          fontSize: '14px',
                          fontWeight: '600',
                          cursor: 'pointer',
                          transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                          boxShadow: '0 2px 8px rgba(162, 89, 255, 0.3)',
                          outline: 'none',
                          fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                          transform: 'translateY(0) scale(1)',
                          filter: 'brightness(1)',
                          minWidth: '120px'
                        }}
                        onMouseEnter={(e) => {
                          e.target.style.background = '#8f4fff';
                          e.target.style.transform = 'translateY(-1px) scale(1.02)';
                          e.target.style.boxShadow = '0 4px 15px rgba(162, 89, 255, 0.4)';
                          e.target.style.filter = 'brightness(1.1)';
                        }}
                        onMouseLeave={(e) => {
                          e.target.style.background = '#a259ff';
                          e.target.style.transform = 'translateY(0) scale(1)';
                          e.target.style.boxShadow = '0 2px 8px rgba(162, 89, 255, 0.3)';
                          e.target.style.filter = 'brightness(1)';
                        }}
                      >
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
                        style={{ 
                          background: 'rgba(74, 85, 104, 0.8)', 
                          color: '#fff', 
                          border: '1px solid rgba(74, 85, 104, 0.3)', 
                          borderRadius: '10px', 
                          padding: '10px 18px', 
                          fontSize: 'clamp(12px, 2vw, 14px)', 
                          fontWeight: '600', 
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                          fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                          transform: 'translateY(0) scale(1)',
                          filter: 'brightness(1)',
                          backdropFilter: 'blur(10px)'
                        }}
                        onMouseEnter={(e) => {
                          e.target.style.background = 'rgba(113, 128, 150, 0.9)';
                          e.target.style.transform = 'translateY(-2px) scale(1.05)';
                          e.target.style.borderColor = 'rgba(113, 128, 150, 0.5)';
                          e.target.style.boxShadow = '0 4px 15px rgba(113, 128, 150, 0.3)';
                          e.target.style.filter = 'brightness(1.1)';
                        }}
                        onMouseLeave={(e) => {
                          e.target.style.background = 'rgba(74, 85, 104, 0.8)';
                          e.target.style.transform = 'translateY(0) scale(1)';
                          e.target.style.borderColor = 'rgba(74, 85, 104, 0.3)';
                          e.target.style.boxShadow = 'none';
                          e.target.style.filter = 'brightness(1)';
                        }}
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2M8 2h8v4H8V2z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                        Copy
                      </button>
                      <button 
                        className="download-pdf-button"
                        onClick={() => {
                          import('jspdf').then(({ jsPDF }) => {
                            const doc = new jsPDF();
                            doc.setFont('helvetica');
                            doc.setFontSize(12);
                            doc.setFontSize(16);
                            doc.setFont('helvetica', 'bold');
                            doc.text('Transcript', 20, 20);
                            doc.setFontSize(10);
                            doc.setFont('helvetica', 'normal');
                            doc.text(`Generated on: ${new Date().toLocaleDateString()} at ${new Date().toLocaleTimeString()}`, 20, 30);
                            doc.setFontSize(12);
                            doc.setFont('helvetica', 'normal');
                            const lines = (translatedTranscript || transcript).split('\n');
                            let yPosition = 45;
                            const lineHeight = 6;
                            const maxWidth = 170;
                            lines.forEach(line => {
                              if (line.trim() === '') {
                                yPosition += lineHeight;
                              } else {
                                const words = line.split(' ');
                                let currentLine = '';
                                words.forEach(word => {
                                  const testLine = currentLine + word + ' ';
                                  const testWidth = doc.getTextWidth(testLine);
                                  if (testWidth > maxWidth && currentLine !== '') {
                                    doc.text(currentLine, 20, yPosition);
                                    yPosition += lineHeight;
                                    currentLine = word + ' ';
                                  } else {
                                    currentLine = testLine;
                                  }
                                });
                                if (currentLine.trim()) {
                                  doc.text(currentLine, 20, yPosition);
                                  yPosition += lineHeight;
                                }
                              }
                              if (yPosition > 270) {
                                doc.addPage();
                                yPosition = 20;
                              }
                            });
                            doc.save(`transcript_${new Date().toISOString().slice(0, 10)}.pdf`);
                          }).catch(error => {
                            console.error('Error generating PDF:', error);
                            alert('Failed to generate PDF. Please try again.');
                          });
                        }}
                        style={{ 
                          background: 'linear-gradient(135deg, #a259ff 0%, #8f4fff 100%)', 
                          color: '#fff', 
                          border: 'none', 
                          borderRadius: '10px', 
                          padding: '10px 18px', 
                          fontSize: 'clamp(12px, 2vw, 14px)', 
                          fontWeight: '600', 
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                          fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                          transform: 'translateY(0) scale(1)',
                          filter: 'brightness(1)',
                          boxShadow: '0 2px 8px rgba(162, 89, 255, 0.3)'
                        }}
                        onMouseEnter={(e) => {
                          e.target.style.background = 'linear-gradient(135deg, #8f4fff 0%, #7c3aed 100%)';
                          e.target.style.transform = 'translateY(-2px) scale(1.05)';
                          e.target.style.boxShadow = '0 6px 20px rgba(162, 89, 255, 0.4)';
                          e.target.style.filter = 'brightness(1.1)';
                        }}
                        onMouseLeave={(e) => {
                          e.target.style.background = 'linear-gradient(135deg, #a259ff 0%, #8f4fff 100%)';
                          e.target.style.transform = 'translateY(0) scale(1)';
                          e.target.style.boxShadow = '0 2px 8px rgba(162, 89, 255, 0.3)';
                          e.target.style.filter = 'brightness(1)';
                        }}
                      >
                        <svg className="download-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                        <span className="download-text">Download PDF</span>
                      </button>
                    </div>
                  </div>
                  
                  <div 
                    style={{ 
                      fontSize: 'clamp(14px, 2.5vw, 16px)', 
                      lineHeight: '1.8',
                      userSelect: 'text',
                      cursor: 'text',
                      whiteSpace: 'pre-wrap',
                      maxHeight: '500px',
                      overflowY: 'auto',
                      scrollbarWidth: 'thin',
                      scrollbarColor: '#a259ff #4a5568',
                      fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                      padding: '20px',
                      background: 'rgba(15, 20, 25, 0.3)',
                      borderRadius: '12px',
                      border: '1px solid rgba(162, 89, 255, 0.1)',
                      position: 'relative'
                    }}
                  >
                    {isTranslating ? (
                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '12px',
                        padding: '40px',
                        color: '#a259ff',
                        fontSize: 'clamp(14px, 2.5vw, 16px)',
                        fontWeight: '500'
                      }}>
                        <svg 
                          style={{ 
                            animation: 'spin 1s linear infinite'
                          }} 
                          width="20" 
                          height="20" 
                          xmlns="http://www.w3.org/2000/svg" 
                          fill="none" 
                          viewBox="0 0 24 24"
                        >
                          <circle 
                            style={{ opacity: '0.25' }} 
                            cx="12" 
                            cy="12" 
                            r="10" 
                            stroke="currentColor" 
                            strokeWidth="4"
                          ></circle>
                          <path 
                            style={{ opacity: '0.75' }} 
                            fill="currentColor" 
                            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                          ></path>
                        </svg>
                        Translating to {selectedLanguage === 'es' ? 'Spanish' : selectedLanguage === 'fr' ? 'French' : selectedLanguage === 'de' ? 'German' : selectedLanguage === 'it' ? 'Italian' : selectedLanguage === 'pt' ? 'Portuguese' : selectedLanguage === 'ru' ? 'Russian' : selectedLanguage === 'ja' ? 'Japanese' : selectedLanguage === 'ko' ? 'Korean' : selectedLanguage === 'zh' ? 'Chinese' : selectedLanguage === 'ar' ? 'Arabic' : selectedLanguage === 'hi' ? 'Hindi' : 'English'}...
                      </div>
                    ) : (
                      (translatedTranscript || transcript).split('\n').map((line, index) => {
                        if (line.includes('**')) {
                          const parts = line.split(/(\*\*.*?\*\*)/g);
                          return (
                            <div key={index} style={{ 
                              marginBottom: '16px',
                              padding: '12px',
                              background: 'rgba(162, 89, 255, 0.05)',
                              borderRadius: '8px',
                              border: '1px solid rgba(162, 89, 255, 0.1)',
                              fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
                            }}>
                              {parts.map((part, partIndex) => {
                                if (part.startsWith('**') && part.endsWith('**')) {
                                  const text = part.slice(2, -2);
                                  const color = ['lessons', 'chaos', 'collapse', 'villain', 'testified', 'recollection'].includes(text) ? '#10b981' : '#ff6b35';
                                  return (
                                    <span key={partIndex} style={{ 
                                      color, 
                                      fontWeight: 'bold',
                                      fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                                      padding: '2px 6px',
                                      background: `${color}15`,
                                      borderRadius: '4px',
                                      border: `1px solid ${color}30`
                                    }}>
                                      {text}
                                    </span>
                                  );
                                }
                                return <span key={partIndex}>{part}</span>;
                              })}
                            </div>
                          );
                        }
                        return (
                          <div key={index} style={{ 
                            marginBottom: '12px',
                            padding: '8px 0',
                            borderBottom: line.trim() ? '1px solid rgba(162, 89, 255, 0.05)' : 'none',
                            fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                            color: line.trim() ? '#ffffff' : 'transparent'
                          }}>
                            {line || ' '}
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
                
              </div>
            )}

            {summary && (
              <div style={{
                width: '100%',
                maxWidth: 'clamp(280px, 90vw, 900px)',
                margin: '24px auto 0 auto',
                background: 'rgba(24,24,36,0.98)',
                borderRadius: 'clamp(12px, 2.5vw, 16px)',
                boxShadow: '0 2px 12px rgba(255, 107, 53, 0.20)',
                padding: 'clamp(24px, 4vw, 32px)',
                color: '#ffffff',
                fontSize: 'clamp(16px, 3vw, 18px)',
                fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                whiteSpace: 'pre-wrap',
                textAlign: 'left',
                border: 'none',
                fontWeight: '400',
                animation: 'slideInUp 0.6s ease-out'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                  <div style={{ 
                    fontWeight: '700', 
                    fontSize: 'clamp(18px, 3.5vw, 22px)', 
                    color: '#ff6b35',
                    fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
                  }}>
                    AI Summary
                  </div>
                  <div style={{ display: 'flex', gap: '12px' }}>
                    <button 
                      onClick={() => {
                        navigator.clipboard.writeText(summary).then(() => {
                          alert('Summary copied to clipboard!');
                        }).catch(() => {
                          alert('Failed to copy to clipboard');
                        });
                      }}
                      style={{ 
                        background: '#4a5568', 
                        color: '#fff', 
                        border: 'none', 
                        borderRadius: '8px', 
                        padding: '8px 16px', 
                        fontSize: 'clamp(12px, 2vw, 14px)', 
                        fontWeight: '600', 
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                        fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                        transform: 'translateY(0) scale(1)',
                        filter: 'brightness(1)'
                      }}
                      onMouseEnter={(e) => {
                        e.target.style.background = '#718096';
                        e.target.style.transform = 'translateY(-1px) scale(1.05)';
                        e.target.style.filter = 'brightness(1.1)';
                      }}
                      onMouseLeave={(e) => {
                        e.target.style.background = '#4a5568';
                        e.target.style.transform = 'translateY(0) scale(1)';
                        e.target.style.filter = 'brightness(1)';
                      }}
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2M8 2h8v4H8V2z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                      Copy
                    </button>
                  </div>
                </div>
                <div style={{ 
                  color: '#ffffff', 
                  lineHeight: '1.6',
                  fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
                }}>
                  {summary}
                </div>
              </div>
            )}

            {/* Saved Transcripts Section */}
            {savedTranscripts.length > 0 && (
              <div style={{ 
                width: '100%', 
                marginTop: 'clamp(40px, 8vw, 80px)', 
                display: 'flex', 
                flexDirection: 'column', 
                alignItems: 'center', 
                justifyContent: 'center',
                transform: transcript ? 'translateY(0px)' : isProcessing ? 'translateY(100px)' : 'translateY(-170px)',
                transition: 'transform 0.3s ease-in-out'
              }}>
                {showSavedTranscripts && (
                  <div style={{ 
                    color: '#b0b3bb', 
                    fontWeight: '700', 
                    fontSize: 'clamp(20px, 4vw, 28px)', 
                    marginBottom: 'clamp(16px, 3vw, 24px)', 
                    textAlign: 'center',
                    fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
                  }}>
                    Saved Transcripts
                  </div>
                )}
                <div 
                  className="history-scroll"
                  style={{ 
                    width: '100%', 
                    maxWidth: 'clamp(280px, 90vw, 1200px)', 
                    display: 'flex', 
                    gap: 'clamp(16px, 3vw, 24px)', 
                    padding: 'clamp(8px, 2vw, 12px) clamp(10px, 2vw, 20px)',
                    overflowX: 'auto',
                    overflowY: 'visible',
                    scrollbarWidth: 'thin',
                    scrollbarColor: '#a259ff #2a2a2a'
                  }}>
                  {savedTranscripts.map((item) => (
                    <div 
                      key={item.id} 
                      className="history-box"
                      style={{ 
                        background: 'linear-gradient(135deg, #18162a 0%, #181824 100%)', 
                        borderRadius: 'clamp(12px, 2.5vw, 16px)', 
                        boxShadow: '0 6px 32px 0 rgba(0,0,0,0.22)', 
                        padding: 'clamp(16px, 3vw, 24px)', 
                        border: '1.5px solid #a259ff',
                        cursor: 'pointer',
                        transition: 'transform 0.2s, box-shadow 0.2s',
                        position: 'relative',
                        height: '130px',
                        width: '260px',
                        flexShrink: '0',
                        display: 'flex',
                        flexDirection: 'column'
                      }} 
                    onMouseEnter={(e) => e.target.style.transform = 'translateY(-4px)'}
                    onMouseLeave={(e) => e.target.style.transform = 'translateY(0)'}
                    onClick={() => {
                      setTranscript(item.transcript);
                      setShowSavedTranscripts(false);
                      // Translate the saved transcript if language is not English
                      if (selectedLanguage !== 'en') {
                        translateTranscript(item.transcript, selectedLanguage);
                      } else {
                        setTranslatedTranscript(item.transcript);
                      }
                    }}>
                      {/* Video Title */}
                        <div style={{ 
                          fontWeight: '700', 
                          fontSize: 'clamp(14px, 2.5vw, 16px)', 
                          color: '#fff', 
                        marginBottom: '8px',
                          fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                          wordWrap: 'break-word',
                          overflowWrap: 'break-word',
                          hyphens: 'auto',
                          lineHeight: '1.3',
                        maxHeight: '40px',
                          overflow: 'hidden',
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical'
                        }}>
                        {item.videoTitle || item.filename || 'Untitled Video'}
                        </div>


                      {/* Delete Button - Top Right */}
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          setSavedTranscripts(prev => {
                            const updated = prev.filter(t => t.id !== item.id);
                            localStorage.setItem('audioTranscripts', JSON.stringify(updated));
                            return updated;
                          });
                        }}
                        style={{ 
                          position: 'absolute',
                          top: 'clamp(2px, 0.5vw, 4px)',
                          right: 'clamp(4px, 1vw, 8px)',
                          background: 'none', 
                          border: 'none', 
                          color: '#ff4757', 
                          cursor: 'pointer', 
                          fontSize: 'clamp(14px, 2.5vw, 18px)', 
                          padding: '4px',
                          borderRadius: '4px',
                          transition: 'color 0.2s',
                          width: '24px',
                          height: '24px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}
                        onMouseEnter={(e) => e.target.style.color = '#ff6b7a'}
                        onMouseLeave={(e) => e.target.style.color = '#ff4757'}
                      >
                        ×
                      </button>
                      <div style={{ 
                        position: 'absolute', 
                        bottom: 'clamp(8px, 2vw, 12px)', 
                        right: 'clamp(8px, 2vw, 12px)', 
                        background: '#a259ff', 
                        color: '#fff', 
                        fontSize: 'clamp(8px, 1.8vw, 10px)', 
                        padding: 'clamp(3px, 1vw, 4px) clamp(6px, 1.5vw, 8px)', 
                        borderRadius: 'clamp(6px, 1.5vw, 8px)', 
                        fontWeight: '600',
                        fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
                      }}>
                        Click to view
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Voice History Section */}

          </div>
        </div>
      </div>
    </div>
  );
}

// VoiceToTextPage component - Harmony AI
function VoiceToTextPage({ onBack, setPage }) {
  // Recording States: Track recording, transcription, and summarization status
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [isSummarizing, setIsSummarizing] = useState(false);
  
  // Audio Management: Handle media recorder, audio chunks, and recording timer
  const [mediaRecorder, setMediaRecorder] = useState(null);
  const [audioChunks, setAudioChunks] = useState([]);
  const [recordingTimer, setRecordingTimer] = useState(null);
  
  // Content Storage: Manage transcript, summary, and voice history
  const [transcript, setTranscript] = useState('');
  const [translatedTranscript, setTranslatedTranscript] = useState('');
  const [summary, setSummary] = useState('');
  const [isEditingTranscript, setIsEditingTranscript] = useState(false);
  const [originalTranscript, setOriginalTranscript] = useState('');
  const [voiceHistory, setVoiceHistory] = useState(() => {
    try {
      const saved = localStorage.getItem('voiceHistory');
      return saved ? JSON.parse(saved) : [];
    } catch (error) {
      console.error('Error loading voice history:', error);
      return [];
    }
  });
  
  // Time Tracking: Monitor recording duration in real-time
  const [recordingTime, setRecordingTime] = useState(0);
  
  // Language and Translation
  const [selectedLanguage, setSelectedLanguage] = useState('en');
  const [isTranslating, setIsTranslating] = useState(false);
  
  // Error handling
  const [error, setError] = useState('');
  
  // Enhanced Error Handling Utility
  const handleError = (error, context = '') => {
    console.error(`${context} error:`, error);
    
    let errorMessage = 'An error occurred';
    const prefix = context ? `❌ ${context}: ` : '❌ ';
    
    // Handle specific error types
    if (error.name === 'QuotaExceededError') {
      errorMessage = `${prefix}Storage quota exceeded. Please free up some space and try again.`;
    } else if (error.name === 'SecurityError') {
      errorMessage = `${prefix}Access denied. Please check your browser permissions and security settings.`;
    } else if (error.name === 'NotSupportedError') {
      errorMessage = `${prefix}This feature is not supported in your browser. Please try a different browser.`;
    } else if (error.name === 'AbortError') {
      errorMessage = `${prefix}Operation was cancelled. Please try again.`;
    } else if (error.name === 'NetworkError') {
      errorMessage = `${prefix}Network connection failed. Please check your internet connection.`;
    } else if (error.name === 'TimeoutError') {
      errorMessage = `${prefix}Operation timed out. Please try again.`;
    } else if (error.name === 'TypeError' && error.message.includes('fetch')) {
      errorMessage = `${prefix}Backend service not available. Please check if the server is running.`;
    } else if (error.name === 'SyntaxError') {
      errorMessage = `${prefix}Invalid data format. Please check your input and try again.`;
    } else {
      errorMessage = `${prefix}${error.message || 'Unknown error occurred'}`;
    }
    
    setError(errorMessage);
  };

  // Translation function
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
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          text: text,
          target_language: targetLanguage
        })
      });

      if (response.ok) {
        const data = await response.json();
        if (data.translated_text) {
          setTranslatedTranscript(data.translated_text);
        } else {
          setError('Translation failed. Please try again.');
          setTranslatedTranscript(text);
        }
      } else {
        setError('Translation failed. Please try again.');
        setTranslatedTranscript(text);
      }
    } catch (error) {
      console.error('Translation error:', error);
      setError('Translation failed. Please try again.');
      setTranslatedTranscript(text);
    } finally {
      setIsTranslating(false);
    }
  };

  const handleLanguageChange = (newLanguage) => {
    setSelectedLanguage(newLanguage);
    if (transcript) {
      translateTranscript(transcript, newLanguage);
    }
  };
  
  // History Management UI State
  const [selectedHistoryItems, setSelectedHistoryItems] = useState([]);
  const [historySearchQuery, setHistorySearchQuery] = useState('');
  const [historySortBy, setHistorySortBy] = useState('timestamp');
  const [historySortOrder, setHistorySortOrder] = useState('desc');
  const [showHistoryStats, setShowHistoryStats] = useState(false);
  const [isHistoryLoading, setIsHistoryLoading] = useState(false);

  // Local Storage Integration - Persistent History & Performance Optimization
  useEffect(() => {
    try {
      // Efficient storage with compression and error handling
      const compressedData = JSON.stringify(voiceHistory);
      
      // Check storage quota to prevent errors
      if (compressedData.length > 5 * 1024 * 1024) { // 5MB limit
        console.warn('Voice history approaching storage limit, cleaning old entries');
        // Keep only last 50 recordings to prevent storage overflow
        const trimmedHistory = voiceHistory.slice(-50);
        setVoiceHistory(trimmedHistory);
        localStorage.setItem('voiceHistory', JSON.stringify(trimmedHistory));
      } else {
        localStorage.setItem('voiceHistory', compressedData);
      }
    } catch (storageError) {
      console.error('Local storage error:', storageError);
      // Graceful fallback: try to save with reduced data
      try {
        const fallbackData = voiceHistory.slice(-20); // Keep only last 20
        localStorage.setItem('voiceHistory', JSON.stringify(fallbackData));
        setVoiceHistory(fallbackData);
      } catch (fallbackError) {
        console.error('Fallback storage also failed:', fallbackError);
        // Clear history if storage is completely unavailable
        setVoiceHistory([]);
      }
    }
  }, [voiceHistory]);

  // Enhanced History Management with Performance Optimization
  const handleDeleteHistory = (id) => {
    try {
      const itemToDelete = voiceHistory.find(item => item.id === id);
      if (!itemToDelete) {
        setError('❌ Recording not found. It may have already been deleted.');
        return;
      }
      
    setVoiceHistory(prev => {
      const updated = prev.filter(item => item.id !== id);
      // Optimize storage by removing associated audio data
      return updated.map(item => ({
        ...item,
        audioData: undefined, // Remove audio data to save space
        compressedAudio: item.compressedAudio // Keep compressed version if available
      }));
    });
      
      // Update localStorage
      try {
        const updatedHistory = voiceHistory.filter(item => item.id !== id);
        localStorage.setItem('voiceHistory', JSON.stringify(updatedHistory));
      } catch (storageError) {
        console.error('Failed to update localStorage after deletion:', storageError);
        setError('❌ Recording deleted but failed to save to storage. Please refresh the page.');
      }
      
      console.log(`Recording "${itemToDelete.title}" deleted successfully`);
    } catch (error) {
      console.error('Error deleting recording:', error);
      setError('❌ Failed to delete recording. Please try again.');
    }
  };

  // Bulk History Management for Performance
  const clearAllHistory = () => {
    try {
      if (voiceHistory.length === 0) {
        setError('❌ No recordings to clear. Your history is already empty.');
        return;
      }
      
      localStorage.removeItem('voiceHistory');
      setVoiceHistory([]);
      console.log('All voice history cleared successfully');
    } catch (error) {
      console.error('Error clearing history:', error);
      let errorMessage = 'Failed to clear history';
      
      if (error.name === 'QuotaExceededError') {
        errorMessage = '❌ Storage quota exceeded. Please free up some space and try again.';
      } else if (error.name === 'SecurityError') {
        errorMessage = '❌ Access denied to storage. Please check your browser permissions.';
      } else {
        errorMessage = `❌ Failed to clear history: ${error.message || 'Unknown error occurred'}`;
      }
      
      setError(errorMessage);
    }
  };

  // Export History for Backup
  const exportHistory = () => {
    try {
      if (voiceHistory.length === 0) {
        setError('❌ No recordings to export. Please record some audio first.');
        return;
      }
      
      const exportData = {
        version: '1.0',
        exportDate: new Date().toISOString(),
        recordings: voiceHistory.map(item => ({
          id: item.id,
          title: item.title,
          transcript: item.transcript,
          summary: item.summary,
          timestamp: item.timestamp,
          duration: item.duration
        }))
      };
      
      const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json; charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `harmony-ai-history-${new Date().toISOString().split('T')[0]}.json`;
      
      // Add to DOM, click, and remove
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      
      // Clean up the URL object
      URL.revokeObjectURL(url);
      
      console.log(`Exported ${voiceHistory.length} recordings successfully`);
    } catch (error) {
      console.error('Export failed:', error);
      let errorMessage = 'Failed to export history';
      
      if (error.name === 'QuotaExceededError') {
        errorMessage = '❌ Storage quota exceeded. Please free up some space and try again.';
      } else if (error.name === 'NotSupportedError') {
        errorMessage = '❌ Export not supported in this browser. Please try a different browser.';
      } else if (error.name === 'SecurityError') {
        errorMessage = '❌ Export blocked for security reasons. Please check your browser settings.';
      } else if (error.name === 'AbortError') {
        errorMessage = '❌ Export was cancelled. Please try again.';
      } else {
        errorMessage = `❌ Export failed: ${error.message || 'Unknown error occurred'}`;
      }
      
      setError(errorMessage);
    }
  };

  // Import History from Backup
  const importHistory = (event) => {
    const file = event.target.files[0];
    if (!file) {
      setError('❌ No file selected. Please choose a backup file to import.');
      return;
    }

    // Validate file type
    if (file.type !== 'application/json' && !file.name.endsWith('.json')) {
      setError('❌ Invalid file type. Please select a JSON backup file.');
      return;
    }

    // Validate file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      setError('❌ File too large. Please select a backup file smaller than 10MB.');
      return;
    }

    const reader = new FileReader();
    
    reader.onload = (e) => {
      try {
        const importedData = JSON.parse(e.target.result);
        
        // Validate backup file structure
        if (!importedData.version || !importedData.recordings || !Array.isArray(importedData.recordings)) {
          throw new Error('Invalid backup file structure');
        }
        
        if (importedData.recordings.length === 0) {
          setError('❌ Backup file contains no recordings to import.');
          return;
        }
        
        // Validate each recording
        const validRecordings = importedData.recordings.filter(recording => {
          return recording.transcript && recording.timestamp;
        });
        
        if (validRecordings.length === 0) {
          setError('❌ No valid recordings found in backup file.');
          return;
        }
        
        if (validRecordings.length < importedData.recordings.length) {
          console.warn(`Imported ${validRecordings.length}/${importedData.recordings.length} valid recordings`);
        }
        
        const newRecordings = validRecordings.map(recording => ({
            ...recording,
            id: Date.now() + Math.random(), // Generate new IDs
            importedAt: new Date().toISOString()
          }));
          
          setVoiceHistory(prev => [...prev, ...newRecordings]);
          setError(''); // Clear any previous errors
        
        console.log(`Successfully imported ${newRecordings.length} recordings from backup`);
      } catch (error) {
        console.error('Import failed:', error);
        let errorMessage = 'Import failed';
        
        if (error.name === 'SyntaxError') {
          errorMessage = '❌ Invalid JSON format. Please check if the backup file is corrupted.';
        } else if (error.message === 'Invalid backup file structure') {
          errorMessage = '❌ Invalid backup file format. Please use a backup file exported from Harmony AI.';
        } else if (error.name === 'QuotaExceededError') {
          errorMessage = '❌ Storage quota exceeded. Please free up some space before importing.';
        } else {
          errorMessage = `❌ Import failed: ${error.message || 'Unknown error occurred'}`;
        }
        
        setError(errorMessage);
      }
    };
    
    reader.onerror = () => {
      setError('❌ Failed to read backup file. Please try again or check if the file is accessible.');
    };
    
    reader.readAsText(file);
  };

  // Storage Utility Functions for Performance Optimization
  const getStorageUsage = () => {
    try {
      const data = localStorage.getItem('voiceHistory');
      if (data) {
        const sizeInBytes = new Blob([data]).size;
        const sizeInMB = (sizeInBytes / (1024 * 1024)).toFixed(2);
        return { used: sizeInMB, total: 5, percentage: (sizeInBytes / (5 * 1024 * 1024) * 100).toFixed(1) };
      }
      return { used: 0, total: 5, percentage: 0 };
    } catch (error) {
      console.error('Error calculating storage usage:', error);
      return { used: 0, total: 5, percentage: 0 };
    }
  };

  const optimizeStorage = () => {
    try {
      // Remove old recordings if storage is getting full
      const usage = getStorageUsage();
      if (parseFloat(usage.percentage) > 80) {
        const optimizedHistory = voiceHistory
          .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
          .slice(0, 30); // Keep only 30 most recent
        
        setVoiceHistory(optimizedHistory);
        return true;
      }
      return false;
    } catch (error) {
      console.error('Storage optimization failed:', error);
      return false;
    }
  };

  // Save transcript edits to localStorage
  const saveTranscriptEdit = (editedTranscript) => {
    try {
      // Find the current transcript in voice history and update it
      const updatedHistory = voiceHistory.map(item => {
        if (item.transcript === originalTranscript) {
          return {
            ...item,
            transcript: editedTranscript,
            lastModified: new Date().toISOString()
          };
        }
        return item;
      });
      
      setVoiceHistory(updatedHistory);
      localStorage.setItem('voiceHistory', JSON.stringify(updatedHistory));
      
      // Update the current transcript state to show the changes immediately
      setTranscript(editedTranscript);
      
      // If we were editing a translated version, update the translated transcript too
      if (translatedTranscript && translatedTranscript !== transcript) {
        setTranslatedTranscript(editedTranscript);
      } else {
        // Clear translated transcript since we're editing the original
        setTranslatedTranscript('');
      }
      
      console.log('Transcript edit saved to localStorage');
    } catch (error) {
      console.error('Failed to save transcript edit:', error);
    }
  };

  // Auto-optimization on component mount
  useEffect(() => {
    const usage = getStorageUsage();
    if (parseFloat(usage.percentage) > 70) {
      optimizeStorage();
    }
  }, []);

  // Cleanup effect to ensure proper initialization
  useEffect(() => {
    return () => {
      // Cleanup on component unmount
      if (mediaRecorder) {
        if (mediaRecorder.state === 'recording') {
          mediaRecorder.stop();
        }
        mediaRecorder.stream?.getTracks().forEach(track => track.stop());
      }
      if (recordingTimer) {
        clearInterval(recordingTimer);
      }
    };
  }, [mediaRecorder, recordingTimer]);

  // Cleanup effect for recording
  useEffect(() => {
    return () => {
      if (recordingTimer) {
        clearInterval(recordingTimer);
      }
      if (mediaRecorder && mediaRecorder.state === 'recording') {
        mediaRecorder.stop();
      }
    };
  }, [recordingTimer, mediaRecorder]);

  // History Search and Sort Functions
  const searchHistory = (query) => {
    if (!query.trim()) return voiceHistory;
    const searchTerm = query.toLowerCase();
    return voiceHistory.filter(item => 
      item.title?.toLowerCase().includes(searchTerm) ||
      item.transcript?.toLowerCase().includes(searchTerm) ||
      item.summary?.toLowerCase().includes(searchTerm)
    );
  };

  const sortHistory = (sortBy, sortOrder) => {
    const sorted = [...voiceHistory];
    sorted.sort((a, b) => {
      let aValue, bValue;
      
      switch (sortBy) {
        case 'timestamp':
          aValue = new Date(a.timestamp || 0);
          bValue = new Date(b.timestamp || 0);
          break;
        case 'title':
          aValue = a.title || '';
          bValue = b.title || '';
          break;
        case 'duration':
          aValue = a.duration || 0;
          bValue = b.duration || 0;
          break;
        default:
          aValue = new Date(a.timestamp || 0);
          bValue = new Date(b.timestamp || 0);
      }
      
      if (sortOrder === 'asc') {
        return aValue > bValue ? 1 : -1;
      } else {
        return aValue < bValue ? 1 : -1;
      }
    });
    
    return sorted;
  };

  // Computed History Values - Filtered and Sorted
  const filteredHistory = searchHistory(historySearchQuery);
  const sortedHistory = sortHistory(historySortBy, historySortOrder);
  const displayHistory = filteredHistory.length > 0 ? sortedHistory : [];

  // History Management Functions - User Control & State Management
  const deleteHistoryItem = (id) => {
    try {
      setVoiceHistory(prev => {
        const updated = prev.filter(item => item.id !== id);
        // Update localStorage immediately for consistency
        try {
          localStorage.setItem('voiceHistory', JSON.stringify(updated));
        } catch (storageError) {
          console.error('Failed to update localStorage after deletion:', storageError);
        }
        return updated;
      });
      
      // Clear any errors and show success feedback
      setError('');
      // You could add a success message here if desired
    } catch (error) {
      console.error('Error deleting history item:', error);
      setError('Failed to delete recording. Please try again.');
    }
  };

  const deleteMultipleItems = (ids) => {
    try {
      setVoiceHistory(prev => {
        const updated = prev.filter(item => !ids.includes(item.id));
        // Update localStorage immediately
        try {
          localStorage.setItem('voiceHistory', JSON.stringify(updated));
        } catch (storageError) {
          console.error('Failed to update localStorage after bulk deletion:', storageError);
        }
        return updated;
      });
      
      setError('');
    } catch (error) {
      console.error('Error deleting multiple items:', error);
      setError('Failed to delete selected recordings. Please try again.');
    }
  };

  const updateHistoryItem = (id, updates) => {
    try {
      setVoiceHistory(prev => {
        const updated = prev.map(item => 
          item.id === id ? { ...item, ...updates, lastModified: new Date().toISOString() } : item
        );
        
        // Update localStorage immediately
        try {
          localStorage.setItem('voiceHistory', JSON.stringify(updated));
        } catch (storageError) {
          console.error('Failed to update localStorage after item update:', storageError);
        }
        return updated;
      });
      
      setError('');
    } catch (error) {
      console.error('Error updating history item:', error);
      setError('Failed to update recording. Please try again.');
    }
  };

  const duplicateHistoryItem = (id) => {
    try {
      const originalItem = voiceHistory.find(item => item.id === id);
      if (originalItem) {
        const duplicatedItem = {
          ...originalItem,
          id: Date.now() + Math.random(),
          title: `${originalItem.title} (Copy)`,
          timestamp: new Date().toISOString(),
          duplicatedFrom: id,
          duplicatedAt: new Date().toISOString()
        };
        
        setVoiceHistory(prev => {
          const updated = [duplicatedItem, ...prev];
          // Update localStorage immediately
          try {
            localStorage.setItem('voiceHistory', JSON.stringify(updated));
          } catch (storageError) {
            console.error('Failed to update localStorage after duplication:', storageError);
          }
          return updated;
        });
        
        setError('');
      }
    } catch (error) {
      console.error('Error duplicating history item:', error);
      setError('Failed to duplicate recording. Please try again.');
    }
  };



  const getHistoryStats = () => {
    try {
      const total = voiceHistory.length;
      const totalDuration = voiceHistory.reduce((sum, item) => sum + (item.duration || 0), 0);
      const averageDuration = total > 0 ? totalDuration / total : 0;
      const oldestRecording = voiceHistory.length > 0 ? new Date(Math.min(...voiceHistory.map(item => new Date(item.timestamp || 0)))) : null;
      const newestRecording = voiceHistory.length > 0 ? new Date(Math.max(...voiceHistory.map(item => new Date(item.timestamp || 0)))) : null;
      
      return {
        total,
        totalDuration: Math.round(totalDuration),
        averageDuration: Math.round(averageDuration),
        oldestRecording,
        newestRecording,
        storageUsage: getStorageUsage()
      };
    } catch (error) {
      console.error('Error calculating history stats:', error);
      return {
        total: 0,
        totalDuration: 0,
        averageDuration: 0,
        oldestRecording: null,
        newestRecording: null,
        storageUsage: getStorageUsage()
      };
    }
  };

  // Selection Management Functions
  const toggleHistoryItemSelection = (id) => {
    setSelectedHistoryItems(prev => 
      prev.includes(id) 
        ? prev.filter(itemId => itemId !== id)
        : [...prev, id]
    );
  };

  const selectAllHistoryItems = () => {
    setSelectedHistoryItems(displayHistory.map(item => item.id));
  };

  const clearHistorySelection = () => {
    setSelectedHistoryItems([]);
  };

  const isHistoryItemSelected = (id) => selectedHistoryItems.includes(id);

  // Bulk Operations
  const deleteSelectedItems = () => {
    if (selectedHistoryItems.length > 0) {
      deleteMultipleItems(selectedHistoryItems);
      clearHistorySelection();
    }
  };

  const duplicateSelectedItems = () => {
    selectedHistoryItems.forEach(id => duplicateHistoryItem(id));
    clearHistorySelection();
  };

  const exportSelectedItems = () => {
    try {
      const selectedData = voiceHistory.filter(item => selectedHistoryItems.includes(item.id));
      const exportData = {
        version: '1.0',
        exportDate: new Date().toISOString(),
        recordings: selectedData.map(item => ({
          id: item.id,
          title: item.title,
          transcript: item.transcript,
          summary: item.summary,
          timestamp: item.timestamp,
          duration: item.duration
        }))
      };
      
      const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `harmony-ai-selected-${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
      
      clearHistorySelection();
    } catch (error) {
      console.error('Export selected items failed:', error);
      setError('Failed to export selected recordings. Please try again.');
    }
  };

  const startRecording = async () => {
    // Prevent multiple simultaneous recording attempts
    if (isRecording || isTranscribing) {
      return;
    }

    // Check if MediaRecorder is supported
    if (!window.MediaRecorder) {
      setError('❌ MediaRecorder is not supported in this browser. Please use Chrome, Firefox, Safari, or Edge.');
      return;
    }

    // Check if we're in a secure context (HTTPS or localhost)
    if (!window.isSecureContext) {
      setError('❌ Microphone access requires a secure connection (HTTPS). Please use HTTPS or localhost.');
      return;
    }

    try {
      // Clean up any existing media recorder
      if (mediaRecorder) {
        if (mediaRecorder.state === 'recording') {
          mediaRecorder.stop();
        }
        mediaRecorder.stream?.getTracks().forEach(track => track.stop());
      }

      // Clear any existing timer
      if (recordingTimer) {
        clearInterval(recordingTimer);
        setRecordingTimer(null);
      }

      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: false,  // Disable noise suppression to capture quiet sounds
          autoGainControl: false,   // Disable auto gain to capture all audio levels
          sampleRate: 44100,  // Higher sample rate for better quality
          channelCount: 1,
          latency: 0.01,  // Lower latency
          volume: 1.0
        } 
      });
      
      setIsRecording(true);
      setError('');
      setTranscript('');
      setSummary('');
      setRecordingTime(0);
      
      // Start recording timer immediately
      const timer = setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);
      setRecordingTimer(timer);
      
      // Show a brief helpful message
      setTimeout(() => {
        if (isRecording) {
          console.log('Recording started - you can speak anytime during the recording!');
        }
      }, 1000);
      
      // Try different audio formats for better compatibility
      let mimeType = 'audio/webm;codecs=opus';
      if (!MediaRecorder.isTypeSupported(mimeType)) {
        mimeType = 'audio/webm';
        if (!MediaRecorder.isTypeSupported(mimeType)) {
          mimeType = 'audio/mp4';
          if (!MediaRecorder.isTypeSupported(mimeType)) {
            mimeType = 'audio/wav';
          }
        }
      }
      
      const recorder = new MediaRecorder(stream, {
        mimeType: mimeType
      });
      console.log(`Using audio format: ${mimeType}`);
      const chunks = [];
      
      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          chunks.push(event.data);
          console.log(`Audio chunk received: ${event.data.size} bytes`);
        }
      };
      
      recorder.onerror = (event) => {
        console.error('MediaRecorder error:', event.error);
        setError(`⚠️ Recording issue: ${event.error.name || 'Unknown error'}. This might be due to browser compatibility or audio format issues. Please try again or use a different browser.`);
        setIsRecording(false);
        stream.getTracks().forEach(track => track.stop());
      };
      
      recorder.onstop = async () => {
        console.log(`Recording stopped. Total chunks: ${chunks.length}`);
        const audioBlob = new Blob(chunks, { type: 'audio/webm' });
        console.log(`Audio blob size: ${audioBlob.size} bytes`);
        setAudioChunks(chunks);
        setIsRecording(false);
        setIsTranscribing(true);
        
        // Check if audio blob is empty or too small - only use blob size for reliability
        if (audioBlob.size === 0 || audioBlob.size < 1000) {
          setError('⚠️ No audio detected. This might be due to very quiet speech, delayed speech, or microphone issues. Try speaking louder, closer to the microphone, or check your microphone settings.');
          setIsTranscribing(false);
          return;
        }
        
        try {
          // Send audio to backend for transcription
          const formData = new FormData();
          formData.append('file', audioBlob, 'recording.webm');
          
          const response = await fetch(`${API_URL}/api/upload_audio`, {
            method: 'POST',
            body: formData
          });
          
          if (response.ok) {
            const data = await response.json();
            if (data.transcript) {
              // Clean up transcript text using enhanced cleaning function
              const cleanedTranscript = typeof data.transcript === 'string' 
                ? cleanTranscriptText(data.transcript)
                : data.transcript;
              
              setTranscript(cleanedTranscript);
              
              // Set the transcript and translate if needed
              setTranslatedTranscript(cleanedTranscript);
              if (selectedLanguage !== 'en') {
                translateTranscript(data.transcript, selectedLanguage);
              }
              
              // Save to voice history with additional metadata
              const newRecording = {
                id: Date.now().toString(),
                title: `Voice Recording ${new Date().toLocaleString()}`,
                transcript: data.transcript,
                timestamp: new Date().toISOString(),
                duration: recordingTime,
                audioData: audioBlob,
                confidence: data.confidence || 0.8,
                wordCount: data.word_count || 0,
                processingTime: data.processing_time || 'real-time'
              };
              
              setVoiceHistory(prev => [newRecording, ...prev]);
              
              // Show confidence feedback to user
              if (data.confidence) {
                const confidencePercent = Math.round(data.confidence * 100);
                if (confidencePercent >= 80) {
                  console.log(`✅ High confidence transcription: ${confidencePercent}%`);
                } else if (confidencePercent >= 60) {
                  console.log(`⚠️ Medium confidence transcription: ${confidencePercent}%`);
                } else {
                  console.log(`⚠️ Low confidence transcription: ${confidencePercent}% - Consider speaking more clearly`);
                }
              }
            } else if (data.error) {
              setError(`❌ Transcription failed: ${data.error}`);
            } else {
              setError('❌ No transcript received from API. The audio may be too short or unclear.');
            }
          } else {
            const errorData = await response.json().catch(() => ({}));
            let errorMessage = 'Transcription failed';
            
            switch (response.status) {
              case 400:
                errorMessage = '❌ Invalid audio format. Please ensure the recording is clear and not too short.';
                break;
              case 401:
                errorMessage = '❌ Authentication required. Please log in again.';
                break;
              case 403:
                errorMessage = '❌ Access denied. You may have exceeded your transcription limit.';
                break;
              case 413:
                errorMessage = '❌ Audio file too large. Please record a shorter message.';
                break;
              case 429:
                errorMessage = '❌ Too many requests. Please wait a moment before trying again.';
                break;
              case 500:
                errorMessage = '❌ Server error. Our transcription service is temporarily unavailable.';
                break;
              case 503:
                errorMessage = '❌ Service unavailable. Please try again in a few minutes.';
                break;
              default:
                errorMessage = `❌ Transcription failed (HTTP ${response.status}): ${errorData.error || 'Unknown error'}`;
            }
            
            setError(errorMessage);
          }
        } catch (error) {
          console.error('Transcription error:', error);
          let errorMessage = 'Network error occurred';
          
          if (error.name === 'TypeError' && error.message.includes('fetch')) {
            errorMessage = '❌ Backend service not available. Please check if the server is running and your internet connection.';
          } else if (error.name === 'AbortError') {
            errorMessage = '❌ Request was cancelled. Please try again.';
          } else if (error.name === 'NetworkError') {
            errorMessage = '❌ Network connection failed. Please check your internet connection.';
          } else if (error.name === 'TimeoutError') {
            errorMessage = '❌ Request timed out. The server may be busy. Please try again.';
          } else {
            errorMessage = `❌ Unexpected error: ${error.message || 'Unknown error occurred'}`;
          }
          
          setError(errorMessage);
        } finally {
          setIsTranscribing(false);
        }
      };
      
      setMediaRecorder(recorder);
      
      // Small delay to ensure recorder is properly initialized
      setTimeout(() => {
        if (recorder && recorder.state === 'inactive') {
          recorder.start(100); // Collect data every 100ms for better capture
        }
      }, 100);
      
    } catch (err) {
      console.error('Microphone access error:', err);
      let errorMessage = 'Could not access microphone';
      
      switch (err.name) {
        case 'NotAllowedError':
          errorMessage = '❌ Microphone access denied. Please allow microphone permissions in your browser settings and refresh the page.';
          break;
        case 'NotFoundError':
          errorMessage = '❌ No microphone found. Please connect a microphone or check if it\'s properly connected.';
          break;
        case 'NotReadableError':
          errorMessage = '❌ Microphone is already in use by another application. Please close other apps using the microphone.';
          break;
        case 'OverconstrainedError':
          errorMessage = '❌ Microphone doesn\'t meet the required specifications. Please try a different microphone.';
          break;
        case 'SecurityError':
          errorMessage = '❌ Microphone access blocked for security reasons. Please check your browser\'s security settings.';
          break;
        case 'AbortError':
          errorMessage = '❌ Microphone access was cancelled. Please try again.';
          break;
        default:
          errorMessage = `❌ Microphone error: ${err.message || 'Unknown error occurred'}`;
      }
      
      setError(errorMessage);
    }
  };

  const stopRecording = () => {
    if (mediaRecorder && mediaRecorder.state === 'recording') {
      console.log('Stopping recording...');
      mediaRecorder.stop();
    }
    
    if (recordingTimer) {
      clearInterval(recordingTimer);
      setRecordingTimer(null);
    }
    
    // Stop all tracks in the stream after a brief delay to ensure all data is captured
    setTimeout(() => {
      if (mediaRecorder && mediaRecorder.stream) {
        mediaRecorder.stream.getTracks().forEach(track => track.stop());
      }
    }, 100);
  };

  const handleAISummarize = async () => {
    if (!transcript) {
      setError('❌ No transcript available to summarize. Please record and transcribe audio first.');
      return;
    }
    
    if (transcript.length < 10) {
      setError('❌ Transcript is too short to summarize. Please record a longer message.');
      return;
    }
    
    setIsSummarizing(true);
    setError('');
    
    try {
      const response = await fetch(`${API_URL}/api/summarize`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({ 
          text: transcript,
          max_length: 200,
          style: 'concise'
        })
      });
      
      if (response.ok) {
        const data = await response.json();
        if (data.summary) {
          setSummary(data.summary);
          setError('');
        } else if (data.error) {
          setError(`❌ Summarization failed: ${data.error}`);
        } else {
          setError('❌ Summary generated but no content received. Please try again.');
        }
      } else {
        const errorData = await response.json().catch(() => ({}));
        let errorMessage = 'Summarization failed';
        
        switch (response.status) {
          case 400:
            errorMessage = '❌ Invalid transcript format. The text may be too long or contain unsupported characters.';
            break;
          case 401:
            errorMessage = '❌ Authentication required. Please log in again to use AI summarization.';
            break;
          case 403:
            errorMessage = '❌ Access denied. You may have exceeded your AI summarization limit.';
            break;
          case 413:
            errorMessage = '❌ Transcript too long. Please record a shorter message for summarization.';
            break;
          case 429:
            errorMessage = '❌ Too many summarization requests. Please wait a moment before trying again.';
            break;
          case 500:
            errorMessage = '❌ AI service error. Our summarization service is temporarily unavailable.';
            break;
          case 503:
            errorMessage = '❌ AI service unavailable. Please try again in a few minutes.';
            break;
          default:
            errorMessage = `❌ Summarization failed (HTTP ${response.status}): ${errorData.error || 'Unknown error'}`;
        }
        
        setError(errorMessage);
      }
    } catch (error) {
      console.error('AI Summarization error:', error);
      let errorMessage = 'AI Summarization error occurred';
      
      if (error.name === 'TypeError' && error.message.includes('fetch')) {
        errorMessage = '❌ Backend service not available. Please check if the server is running and your internet connection.';
      } else if (error.name === 'AbortError') {
        errorMessage = '❌ Summarization request was cancelled. Please try again.';
      } else if (error.name === 'NetworkError') {
        errorMessage = '❌ Network connection failed during summarization. Please check your internet connection.';
      } else if (error.name === 'TimeoutError') {
        errorMessage = '❌ Summarization request timed out. The AI service may be busy. Please try again.';
      } else if (error.name === 'SyntaxError') {
        errorMessage = '❌ Invalid response from AI service. Please try again.';
      } else {
        errorMessage = `❌ Unexpected AI error: ${error.message || 'Unknown error occurred'}`;
      }
      
      setError(errorMessage);
    } finally {
      setIsSummarizing(false);
    }
  };

  const handleDownloadTranscript = () => {
    if (!transcript) {
      setError('❌ No transcript available to download. Please record and transcribe audio first.');
      return;
    }
    
    if (transcript.trim().length === 0) {
      setError('❌ Transcript is empty. Please record a message with actual content.');
      return;
    }
    
    try {
      // Create new PDF document
      const doc = new jsPDF();
      
      // Set font and add title
      doc.setFontSize(20);
      doc.setFont('helvetica', 'bold');
      doc.text('Harmony AI Transcript', 20, 30);
      
      // Add date
      doc.setFontSize(12);
      doc.setFont('helvetica', 'normal');
      doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 20, 45);
      
      // Add transcript content
      doc.setFontSize(11);
      doc.setFont('helvetica', 'normal');
      
      // Split transcript into lines that fit the page width
      const pageWidth = doc.internal.pageSize.getWidth();
      const margin = 20;
      const maxWidth = pageWidth - (margin * 2);
      
      const lines = doc.splitTextToSize(translatedTranscript || transcript, maxWidth);
      
      let yPosition = 60;
      const lineHeight = 7;
      const pageHeight = doc.internal.pageSize.getHeight();
      
      lines.forEach((line) => {
        if (yPosition > pageHeight - margin) {
          doc.addPage();
          yPosition = margin;
        }
        doc.text(line, margin, yPosition);
        yPosition += lineHeight;
      });
      
      // Save the PDF
      doc.save(`harmony-ai-transcript-${new Date().toISOString().split('T')[0]}.pdf`);
      
      // Show success message
      console.log('Transcript downloaded as PDF successfully');
    } catch (error) {
      console.error('PDF download failed:', error);
      let errorMessage = 'Failed to download transcript as PDF';
      
      if (error.name === 'QuotaExceededError') {
        errorMessage = '❌ Storage quota exceeded. Please free up some space and try again.';
      } else if (error.name === 'NotSupportedError') {
        errorMessage = '❌ PDF download not supported in this browser. Please try a different browser.';
      } else if (error.name === 'SecurityError') {
        errorMessage = '❌ PDF download blocked for security reasons. Please check your browser settings.';
      } else if (error.name === 'AbortError') {
        errorMessage = '❌ PDF download was cancelled. Please try again.';
      } else {
        errorMessage = `❌ PDF download failed: ${error.message || 'Unknown error occurred'}`;
      }
      
      setError(errorMessage);
    }
  };

  return (
    <div style={{ 
      minHeight: '100vh', 
      background: 'linear-gradient(135deg, #0f1419 0%, #1a2332 100%)', 
      color: '#fff', 
      padding: '32px 0' 
    }}>
      <div style={{ maxWidth: '896px', margin: '0 auto', padding: '0 16px' }}>
        <div style={{ 
          padding: '24px'
        }}>
          <div style={{ 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'space-between', 
            marginBottom: '24px',
            transform: 'translateY(-30px)'
          }}>
            <h1 
              onClick={() => setPage('home')}
              style={{ 
                fontSize: '32px', 
                fontWeight: '700', 
                color: '#fff',
                background: 'linear-gradient(45deg, #e67e22, #f39c12)',
                backgroundClip: 'text',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                fontFamily: 'Arial Black, Arial, sans-serif',
                textTransform: 'uppercase',
                transform: 'translateX(-200px) translateY(-10px)',
                cursor: 'pointer',
                transition: 'all 0.3s ease'
              }}
              onMouseEnter={(e) => {
                e.target.style.transform = 'translateX(-200px) translateY(-10px) scale(1.05)';
                e.target.style.opacity = '0.8';
              }}
              onMouseLeave={(e) => {
                e.target.style.transform = 'translateX(-200px) translateY(-10px) scale(1)';
                e.target.style.opacity = '1';
              }}
            >
              Harmony AI
            </h1>
            <button
              onClick={onBack}
              style={{
                padding: '8px 16px',
                background: 'linear-gradient(45deg, #e67e22, #f39c12)',
                color: '#fff',
                border: 'none',
                borderRadius: '8px',
                cursor: 'pointer',
                fontSize: '14px',
                fontWeight: '500',
                transition: 'all 0.3s ease',
                boxShadow: '0 4px 15px rgba(230, 126, 34, 0.3)',
                transform: 'translateX(200px)'
              }}
              onMouseEnter={(e) => {
                e.target.style.transform = 'translateX(200px) translateY(-2px)';
                e.target.style.boxShadow = '0 6px 20px rgba(230, 126, 34, 0.4)';
              }}
              onMouseLeave={(e) => {
                e.target.style.transform = 'translateX(200px) translateY(0)';
                e.target.style.boxShadow = '0 4px 15px rgba(230, 126, 34, 0.3)';
              }}
            >
              ← Back to Home
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ marginBottom: '16px' }}>
                {!isRecording && !isTranscribing && !isSummarizing && (
                  <button
                    onClick={startRecording}
                    style={{
                      padding: '16px 32px',
                      background: 'linear-gradient(45deg, #e67e22, #f39c12)',
                      color: '#fff',
                      border: 'none',
                      borderRadius: '50px',
                      fontSize: '18px',
                      fontWeight: '600',
                      cursor: 'pointer',
                      transition: 'all 0.3s ease',
                      boxShadow: '0 4px 15px rgba(230, 126, 34, 0.3)',
                      transform: 'translateY(clamp(-5px, -2.5vw, 0px))'
                    }}
                    onMouseEnter={(e) => {
                      e.target.style.transform = 'translateY(clamp(-7px, -4.5vw, -2px))';
                      e.target.style.boxShadow = '0 6px 20px rgba(230, 126, 34, 0.4)';
                    }}
                    onMouseLeave={(e) => {
                      e.target.style.transform = 'translateY(clamp(-5px, -2.5vw, 0px))';
                      e.target.style.boxShadow = '0 4px 15px rgba(230, 126, 34, 0.3)';
                    }}
                  >
                    Start Recording
                  </button>
                )}
                
                {isRecording && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    <div style={{ 
                      color: '#e67e22', 
                      fontSize: '20px', 
                      fontWeight: '600',
                      textShadow: '0 0 10px rgba(230, 126, 34, 0.5)',
                      animation: 'pulse 1.5s ease-in-out infinite'
                    }}>
                      Recording... Speak anytime!
                    </div>
                    <div style={{ 
                      fontSize: '18px', 
                      fontFamily: 'monospace', 
                      color: '#e67e22',
                      background: 'rgba(230, 126, 34, 0.1)',
                      padding: '8px 16px',
                      borderRadius: '8px',
                      border: '1px solid rgba(230, 126, 34, 0.3)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px'
                    }}>
                      <div style={{
                        width: '8px',
                        height: '8px',
                        borderRadius: '50%',
                        background: '#e67e22',
                        animation: 'pulse 1s ease-in-out infinite'
                      }}></div>
                      {Math.floor(recordingTime / 60)}:{(recordingTime % 60).toString().padStart(2, '0')}
                    </div>
                    <button
                      onClick={stopRecording}
                      style={{
                        padding: '12px 24px',
                        background: '#e67e22',
                        color: '#fff',
                        border: 'none',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        fontSize: '16px',
                        fontWeight: '500',
                        transition: 'all 0.2s ease'
                      }}
                      onMouseEnter={(e) => {
                        e.target.style.background = '#d35400';
                        e.target.style.transform = 'scale(1.05)';
                      }}
                      onMouseLeave={(e) => {
                        e.target.style.background = '#e67e22';
                        e.target.style.transform = 'scale(1)';
                      }}
                    >
                      Stop Recording
                    </button>
                  </div>
                )}
                
                {isTranscribing && (
                  <div style={{
                    color: '#e67e22', 
                    fontSize: '20px', 
                    fontWeight: '600',
                    textShadow: '0 0 10px rgba(230, 126, 34, 0.5)'
                  }}>
                    Transcribing audio...
                  </div>
                )}

                {isSummarizing && (
                  <div style={{ 
                    color: '#a29bfe', 
                    fontSize: '20px', 
                    fontWeight: '600',
                    textShadow: '0 0 10px rgba(162, 155, 254, 0.5)'
                  }}>
                    🤖 AI is summarizing...
                  </div>
                )}
              </div>
              
              {error && (
                <div style={{ 
                  color: '#ff6b6b', 
                  background: 'rgba(255, 107, 107, 0.1)', 
                  padding: '12px', 
                  borderRadius: '8px',
                  border: '1px solid rgba(255, 107, 107, 0.3)',
                  marginTop: '16px'
                }}>
                  {error}
                </div>
              )}
            </div>

            {(transcript || isEditingTranscript) && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div style={{ 
                  background: 'rgba(255, 255, 255, 0.05)', 
                  padding: '16px', 
                  borderRadius: '8px',
                  border: '1px solid rgba(255, 255, 255, 0.1)'
                }}>
                  <div style={{ 
                    display: 'flex', 
                    justifyContent: 'flex-end', 
                    alignItems: 'center', 
                    marginBottom: '8px',
                    gap: 'clamp(3px, 1.5vw, 6px)'
                  }}>
                    {/* Language Selector */}
                    <select
                      value={selectedLanguage}
                      onChange={(e) => handleLanguageChange(e.target.value)}
                      style={{
                        padding: 'clamp(2.25px, 1.125vw, 4.5px) clamp(4.5px, 2.25vw, 9px)',
                        background: 'linear-gradient(45deg, #8b5cf6, #7c3aed)',
                        color: '#ffffff',
                        border: 'none',
                        borderRadius: 'clamp(2.25px, 1.125vw, 4.5px)',
                        fontSize: 'clamp(4.5px, 2.25vw, 9px)',
                        fontWeight: '600',
                        cursor: 'pointer',
                        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                        boxShadow: '0 2px 8px rgba(139, 92, 246, 0.3)',
                        outline: 'none',
                        fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                        transform: 'translateY(0) scale(1)',
                        filter: 'brightness(1)',
                        minWidth: 'clamp(37.5px, 18.75vw, 75px)',
                        appearance: 'none',
                        WebkitAppearance: 'none',
                        MozAppearance: 'none',
                        position: 'relative',
                        zIndex: 'auto'
                      }}
                      onMouseEnter={(e) => {
                        e.target.style.background = 'linear-gradient(45deg, #6d28d9, #8b5cf6)';
                        e.target.style.transform = 'translateY(-1px) scale(1.02)';
                        e.target.style.boxShadow = '0 4px 15px rgba(139, 92, 246, 0.4)';
                        e.target.style.filter = 'brightness(1.1)';
                      }}
                      onMouseLeave={(e) => {
                        e.target.style.background = 'linear-gradient(45deg, #8b5cf6, #7c3aed)';
                        e.target.style.transform = 'translateY(0) scale(1)';
                        e.target.style.boxShadow = '0 2px 8px rgba(139, 92, 246, 0.3)';
                        e.target.style.filter = 'brightness(1)';
                      }}
                    >
                      <option value="en">🇬🇧 English</option>
                      <option value="es">🇪🇸 Spanish</option>
                      <option value="fr">🇫🇷 French</option>
                      <option value="de">🇩🇪 German</option>
                      <option value="it">🇮🇹 Italian</option>
                      <option value="pt">🇵🇹 Portuguese</option>
                      <option value="ru">🇷🇺 Russian</option>
                      <option value="ja">🇯🇵 Japanese</option>
                      <option value="ko">🇰🇷 Korean</option>
                      <option value="zh">🇨🇳 Chinese</option>
                      <option value="ar">🇸🇦 Arabic</option>
                      <option value="hi">🇮🇳 Hindi</option>
                    </select>
                    <button
                      onClick={() => {
                        if (isEditingTranscript) {
                          // Save the edited transcript and close edit mode
                          saveTranscriptEdit(transcript);
                          setIsEditingTranscript(false);
                        } else {
                          // Clear the transcript if not in edit mode
                          setTranscript('');
                        }
                      }}
                      style={{
                        padding: 'clamp(2.25px, 1.125vw, 4.5px) clamp(4.5px, 2.25vw, 9px)',
                        background: 'linear-gradient(135deg, #ff6b6b, #ee5a52)',
                        color: '#fff',
                        border: 'none',
                        borderRadius: 'clamp(2.25px, 1.125vw, 4.5px)',
                        cursor: 'pointer',
                        fontSize: 'clamp(4.5px, 2.25vw, 9px)',
                        fontWeight: '500',
                        transition: 'all 0.2s ease'
                      }}
                      onMouseEnter={(e) => {
                        e.target.style.transform = 'translateY(-1px)';
                        e.target.style.boxShadow = '0 2px 8px rgba(255, 107, 107, 0.3)';
                      }}
                      onMouseLeave={(e) => {
                        e.target.style.transform = 'translateY(0)';
                        e.target.style.boxShadow = 'none';
                      }}
                    >
                      Close
                    </button>
                    <button
                      onClick={() => {
                        if (isEditingTranscript) {
                          // Save the edited transcript (even if empty)
                          saveTranscriptEdit(transcript);
                          // Close edit mode after saving
                          setIsEditingTranscript(false);
                        } else {
                          // Start editing - store the currently displayed text (could be translated)
                          const currentDisplayText = translatedTranscript || transcript;
                          setOriginalTranscript(currentDisplayText);
                          setTranscript(currentDisplayText);
                          setIsEditingTranscript(true);
                        }
                      }}
                      style={{
                        padding: 'clamp(2.25px, 1.125vw, 4.5px) clamp(4.5px, 2.25vw, 9px)',
                        background: isEditingTranscript ? 'linear-gradient(135deg, #27ae60, #2ecc71)' : 'linear-gradient(135deg, #f39c12, #e67e22)',
                        color: '#fff',
                        border: 'none',
                        borderRadius: 'clamp(2.25px, 1.125vw, 4.5px)',
                        cursor: 'pointer',
                        fontSize: 'clamp(4.5px, 2.25vw, 9px)',
                        fontWeight: '500',
                        transition: 'all 0.2s ease'
                      }}
                      onMouseEnter={(e) => {
                        e.target.style.transform = 'translateY(-1px)';
                        e.target.style.boxShadow = isEditingTranscript ? '0 2px 8px rgba(39, 174, 96, 0.3)' : '0 2px 8px rgba(243, 156, 18, 0.3)';
                      }}
                      onMouseLeave={(e) => {
                        e.target.style.transform = 'translateY(0)';
                        e.target.style.boxShadow = 'none';
                      }}
                    >
                      {isEditingTranscript ? 'Save' : 'Edit'}
                    </button>
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(translatedTranscript || transcript);
                        alert('Transcript copied to clipboard!');
                      }}
                      style={{
                        padding: 'clamp(2.25px, 1.125vw, 4.5px) clamp(4.5px, 2.25vw, 9px)',
                        background: 'linear-gradient(135deg, #74b9ff, #0984e3)',
                        color: '#fff',
                        border: 'none',
                        borderRadius: 'clamp(2.25px, 1.125vw, 4.5px)',
                        cursor: 'pointer',
                        fontSize: 'clamp(4.5px, 2.25vw, 9px)',
                        fontWeight: '500',
                        transition: 'all 0.2s ease'
                      }}
                      onMouseEnter={(e) => {
                        e.target.style.transform = 'translateY(-1px)';
                        e.target.style.boxShadow = '0 2px 8px rgba(116, 185, 255, 0.3)';
                      }}
                      onMouseLeave={(e) => {
                        e.target.style.transform = 'translateY(0)';
                        e.target.style.boxShadow = 'none';
                      }}
                    >
                      Copy
                    </button>
                    <button
                      onClick={handleDownloadTranscript}
                      style={{
                        padding: 'clamp(2.25px, 1.125vw, 4.5px) clamp(4.5px, 2.25vw, 9px)',
                        background: 'linear-gradient(135deg, #ff4757, #ff6b81)',
                        color: '#fff',
                        border: 'none',
                        borderRadius: 'clamp(2.25px, 1.125vw, 4.5px)',
                        cursor: 'pointer',
                        fontSize: 'clamp(4.5px, 2.25vw, 9px)',
                        fontWeight: '500',
                        transition: 'all 0.2s ease'
                      }}
                      onMouseEnter={(e) => {
                        e.target.style.transform = 'translateY(-1px)';
                        e.target.style.boxShadow = '0 2px 8px rgba(255, 71, 87, 0.3)';
                      }}
                      onMouseLeave={(e) => {
                        e.target.style.transform = 'translateY(0)';
                        e.target.style.boxShadow = 'none';
                      }}
                    >
                      Download
                    </button>
                  </div>
                  <div style={{ 
                    display: 'flex', 
                    justifyContent: 'space-between', 
                    alignItems: 'center', 
                    marginBottom: '8px' 
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <h3 style={{ 
                        fontWeight: '600', 
                        color: '#fff',
                        fontSize: '16px',
                        margin: 0
                      }}>
                        Transcript:
                      </h3>
                    </div>
                  </div>
                  {isEditingTranscript ? (
                    <textarea
                      value={transcript}
                      onChange={(e) => setTranscript(e.target.value)}
                      style={{
                        width: '100%',
                        minHeight: '200px',
                        maxHeight: '400px',
                        padding: '12px',
                        background: 'rgba(255, 255, 255, 0.05)',
                        border: '1px solid rgba(255, 255, 255, 0.2)',
                        borderRadius: '8px',
                        color: '#e0e0e0',
                        fontSize: '14px',
                        lineHeight: '1.6',
                        fontFamily: 'inherit',
                        resize: 'vertical',
                        outline: 'none',
                        overflowY: 'auto',
                        overflowX: 'hidden',
                        boxSizing: 'border-box',
                        wordWrap: 'break-word',
                        whiteSpace: 'pre-wrap'
                      }}
                      placeholder="Edit your transcript here..."
                    />
                  ) : (
                    <div style={{
                      maxHeight: '400px',
                      overflowY: 'auto',
                      overflowX: 'hidden',
                      padding: '8px',
                      background: 'rgba(255, 255, 255, 0.02)',
                      borderRadius: '6px',
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      wordWrap: 'break-word'
                    }}>
                      {isTranslating ? (
                        <div style={{ 
                          display: 'flex', 
                          alignItems: 'center', 
                          justifyContent: 'center', 
                          padding: '20px',
                          color: '#e67e22',
                          fontSize: '14px',
                          fontWeight: '500'
                        }}>
                          <div style={{
                            width: '16px',
                            height: '16px',
                            border: '2px solid #e67e22',
                            borderTop: '2px solid transparent',
                            borderRadius: '50%',
                            animation: 'spin 1s linear infinite',
                            marginRight: '8px'
                          }}></div>
                          Translating to {selectedLanguage === 'es' ? 'Spanish' : selectedLanguage === 'fr' ? 'French' : selectedLanguage === 'de' ? 'German' : selectedLanguage === 'it' ? 'Italian' : selectedLanguage === 'pt' ? 'Portuguese' : selectedLanguage === 'ru' ? 'Russian' : selectedLanguage === 'ja' ? 'Japanese' : selectedLanguage === 'ko' ? 'Korean' : selectedLanguage === 'zh' ? 'Chinese' : selectedLanguage === 'ar' ? 'Arabic' : selectedLanguage === 'hi' ? 'Hindi' : 'English'}...
                        </div>
                      ) : (
                        <p style={{ 
                          color: '#e0e0e0', 
                          whiteSpace: 'pre-wrap',
                          lineHeight: '1.6',
                          fontSize: '14px',
                          margin: 0
                        }}>
                          {translatedTranscript || transcript}
                        </p>
                      )}
                    </div>
                  )}
                </div>
                

                {summary && (
                  <div style={{ 
                    background: 'rgba(162, 155, 254, 0.1)', 
                    padding: '16px', 
                    borderRadius: '8px', 
                    border: '1px solid rgba(162, 155, 254, 0.3)'
                  }}>
                    <h4 style={{ 
                      fontWeight: '600', 
                      color: '#a29bfe', 
                      marginBottom: '8px',
                      fontSize: '16px'
                    }}>
                      AI Summary:
                    </h4>
                    <p style={{ 
                      color: '#e0e0e0',
                      lineHeight: '1.6',
                      fontSize: '14px'
                    }}>
                      {summary}
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Voice to Text History */}
            <div style={{ 
              width: '100vw', 
              marginLeft: 'calc(-50vw + 50%)',
              marginTop: '40px', 
              display: 'flex', 
              flexDirection: 'column', 
              alignItems: 'center', 
              justifyContent: 'center' 
            }}>
              <div style={{ 
                color: '#e67e22', 
                fontWeight: '700', 
                fontSize: '28px', 
                marginBottom: '24px', 
                textAlign: 'center' 
              }}>
                Voice to Text History
          </div>
              
              {voiceHistory.length === 0 ? (
                <div style={{
                  textAlign: 'center',
                  padding: '40px 20px',
                  color: '#a0aec0',
                  fontSize: '16px',
                  background: 'rgba(255, 255, 255, 0.05)',
                  borderRadius: '16px',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  backdropFilter: 'blur(10px)'
                }}>
                  No voice recordings yet. Start recording to see your history here!
        </div>
              ) : (
                <div 
                  className="voice-history-scroll"
                  style={{ 
                    width: '100%', 
                    maxWidth: '1600px', 
                    display: 'flex', 
                    gap: '20px', 
                    padding: '12px 40px',
                    overflowX: 'auto',
                    overflowY: 'visible',
                    scrollbarWidth: 'thin',
                    scrollbarColor: '#e67e22 #2a2a2a'
                  }}>
                  {voiceHistory.map((item) => (
                    <div key={item.id} style={{ 
                      background: 'linear-gradient(135deg, #18162a 0%, #181824 100%)', 
                      borderRadius: 'clamp(8px, 2vw, 16px)', 
                      boxShadow: '0 6px 32px 0 rgba(0,0,0,0.22)', 
                      padding: 'clamp(8px, 2vw, 16px)', 
                      border: '1.5px solid #e67e22',
                      cursor: 'pointer',
                      transition: 'transform 0.2s, box-shadow 0.2s',
                      position: 'relative',
                      height: 'clamp(130px, 25vw, 260px)',
                      width: 'clamp(130px, 25vw, 260px)',
                      flexShrink: '0',
                      display: 'flex',
                      flexDirection: 'column'
                    }} 
                    onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-4px)'}
                    onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0)'}
                    onClick={() => {
                      setTranscript(item.transcript);
                      setOriginalTranscript(item.transcript);
                      setIsEditingTranscript(false);
                      // Translate the saved transcript if language is not English
                      if (selectedLanguage !== 'en') {
                        translateTranscript(item.transcript, selectedLanguage);
                      } else {
                        setTranslatedTranscript(item.transcript);
                      }
                    }}>
                      {/* X Button - Top Right */}
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteHistory(item.id);
                        }}
                        style={{ 
                          position: 'absolute',
                          top: 'clamp(4px, 1vw, 8px)',
                          right: 'clamp(4px, 1vw, 8px)',
                          background: 'rgba(255, 71, 87, 0.8)', 
                          border: 'none', 
                          color: '#fff', 
                          cursor: 'pointer', 
                          fontSize: 'clamp(7px, 1.5vw, 14px)', 
                          padding: 'clamp(2px, 0.5vw, 4px) clamp(3px, 0.75vw, 6px)',
                          borderRadius: '50%',
                          transition: 'all 0.2s ease',
                          width: 'clamp(12px, 3vw, 24px)',
                          height: 'clamp(12px, 3vw, 24px)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          zIndex: 10
                        }}
                        onMouseEnter={(e) => e.target.style.transform = 'scale(1.2)'}
                        onMouseLeave={(e) => e.target.style.transform = 'scale(1)'}
                      >
                        ×
                      </button>

                      {/* Video Title - Under X Button */}
                      <div style={{ 
                        fontWeight: '700', 
                        fontSize: 'clamp(7px, 1.25vw, 16px)', 
                        color: '#fff', 
                        marginTop: 'clamp(20px, 5vw, 40px)',
                        marginBottom: 'clamp(4px, 1vw, 8px)',
                        fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                        wordWrap: 'break-word',
                        overflowWrap: 'break-word',
                        hyphens: 'auto',
                        lineHeight: '1.3',
                        maxHeight: 'clamp(20px, 5vw, 40px)',
                        overflow: 'hidden',
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical'
                      }}>
                        {item.videoTitle || item.title || 'Voice Recording'}
                      </div>

                      {/* Channel Name */}
                      <div style={{ 
                        fontSize: 'clamp(6px, 1vw, 14px)', 
                        color: '#a0aec0', 
                        marginBottom: 'clamp(4px, 1vw, 12px)',
                        fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                        wordWrap: 'break-word',
                        overflowWrap: 'break-word',
                        hyphens: 'auto',
                        lineHeight: '1.2',
                        maxHeight: 'clamp(15px, 2.5vw, 30px)',
                        overflow: 'hidden',
                        display: '-webkit-box',
                        WebkitLineClamp: 1,
                        WebkitBoxOrient: 'vertical'
                      }}>
                      </div>

                      <div style={{ 
                        display: 'flex', 
                        justifyContent: 'center', 
                        alignItems: 'center', 
                        flex: 1,
                        position: 'relative'
                      }}>
                        <div style={{ 
                          color: '#fff', 
                          fontSize: 'clamp(7px, 1.5vw, 14px)', 
                          lineHeight: '1.4', 
                          textAlign: 'center',
                          wordWrap: 'break-word',
                          overflowWrap: 'break-word',
                          hyphens: 'auto',
                          overflow: 'hidden',
                          display: '-webkit-box',
                          WebkitLineClamp: 8,
                          WebkitBoxOrient: 'vertical',
                          padding: '0 clamp(4px, 1vw, 8px)'
                        }}>
                          {item.transcript ? 
                            item.transcript.split(' ').slice(0, 3).join(' ') + (item.transcript.split(' ').length > 3 ? '...' : '') : 
                            'No transcript available'
                          }
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// HistoryPage component
function HistoryPage({ onBack }) {
  const [activeTab, setActiveTab] = useState('flashcards');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('date');
  const [sortOrder, setSortOrder] = useState('desc');
  
  // Load all history data from localStorage
  const [voiceHistory, setVoiceHistory] = useState(() => {
    try {
      const saved = localStorage.getItem('voiceHistory');
      return saved ? JSON.parse(saved) : [];
    } catch (error) {
      console.error('Error loading voice history:', error);
      return [];
    }
  });

  const [audioTranscripts, setAudioTranscripts] = useState(() => {
    try {
      const saved = localStorage.getItem('audioTranscripts');
      return saved ? JSON.parse(saved) : [];
    } catch (error) {
      console.error('Error loading audio transcripts:', error);
      return [];
    }
  });

  const [flashcardHistory, setFlashcardHistory] = useState(() => {
    try {
      const saved = localStorage.getItem('flashcardHistory');
      return saved ? JSON.parse(saved) : [];
    } catch (error) {
      console.error('Error loading flashcard history:', error);
      return [];
    }
  });

  const [resumeHistory, setResumeHistory] = useState(() => {
    try {
      const saved = localStorage.getItem('resumeHistory');
      return saved ? JSON.parse(saved) : [];
    } catch (error) {
      console.error('Error loading resume history:', error);
      return [];
    }
  });

  const [transcriptHistory, setTranscriptHistory] = useState(() => {
    try {
      const saved = localStorage.getItem('transcriptHistory');
      return saved ? JSON.parse(saved) : [];
    } catch (error) {
      console.error('Error loading transcript history:', error);
      return [];
    }
  });

  const [reelHistory, setReelHistory] = useState(() => {
    try {
      const saved = localStorage.getItem('fewfinder_projects');
      return saved ? JSON.parse(saved) : [];
    } catch (error) {
      console.error('Error loading reel history:', error);
      return [];
    }
  });

  // Combine all history data with source information
  const getAllHistory = () => {
    const allItems = [
      ...flashcardHistory.map(item => ({
        ...item,
        source: 'Enigma AI',
        type: 'flashcards',
        date: item.date || item.timestamp,
        title: item.title || `Flashcard Set (${item.flashcards?.length || 0} cards)`,
        description: `Generated ${item.flashcards?.length || 0} flashcards from ${item.url || 'content'}`
      })),
      ...audioTranscripts.map(item => ({
        ...item,
        source: 'Sonic AI',
        type: 'audio',
        date: item.date || item.timestamp,
        title: item.title || 'Audio Transcript',
        description: (typeof item.transcript === 'string' ? item.transcript.substring(0, 100) + '...' : 'Audio transcript')
      })),
      ...resumeHistory.map(item => ({
        ...item,
        type: 'resume',
        date: item.date || item.timestamp,
        title: item.title || 'Generated Resume',
        description: (typeof item.content === 'string' ? item.content.substring(0, 100) + '...' : 'Generated resume')
      })),
      ...transcriptHistory.map(item => ({
        ...item,
        source: 'Script AI',
        type: 'transcript',
        date: item.date || item.timestamp,
        title: item.videoTitle || 'Transcript',
        description: (typeof item.transcript === 'string' ? item.transcript.substring(0, 100) + '...' : 'Video transcript')
      })),
      ...voiceHistory.map(item => ({
        ...item,
        source: 'Harmony AI',
        type: 'voice',
        date: item.timestamp || item.date,
        title: item.title || 'Voice Recording',
        description: (typeof item.transcript === 'string' ? item.transcript.substring(0, 100) + '...' : 'Voice recording')
      })),
      ...reelHistory.map(item => ({
        ...item,
        source: 'Video AI',
        type: 'reel',
        date: item.createdAt || item.date || item.timestamp,
        title: item.name || item.title || 'Video Project',
        description: `Video project with ${item.clips?.length || 0} clips`
      }))
    ];

    // Sort by date
    return allItems.sort((a, b) => {
      const dateA = new Date(a.date || 0);
      const dateB = new Date(b.date || 0);
      return sortOrder === 'desc' ? dateB - dateA : dateA - dateB;
    });
  };

  // Filter and search history
  const getFilteredHistory = () => {
    let filtered = getAllHistory();

    // Filter by tab
    filtered = filtered.filter(item => {
      switch (activeTab) {
        case 'flashcards': // Enigma AI
          return item.type === 'flashcards';
        case 'audio': // Sonic AI
          return item.type === 'audio';
        case 'transcript': // Script AI
          return item.type === 'transcript';
        case 'voice': // Harmony AI
          return item.type === 'voice';
        case 'reel': // Video AI
          return item.type === 'reel';
        default:
          return true;
      }
    });

    // Filter by search query
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(item => 
        item.title?.toLowerCase().includes(query) ||
        item.description?.toLowerCase().includes(query) ||
        item.source?.toLowerCase().includes(query)
      );
    }

    return filtered;
  };

  const filteredHistory = getFilteredHistory();

  // Get tab counts
  const getTabCounts = () => {
    const all = getAllHistory();
    return {
      all: all.length,
      flashcards: all.filter(item => item.type === 'flashcards').length, // Enigma AI
      audio: all.filter(item => item.type === 'audio').length, // Sonic AI
      transcript: all.filter(item => item.type === 'transcript').length, // Script AI
      voice: all.filter(item => item.type === 'voice').length, // Harmony AI
      reel: all.filter(item => item.type === 'reel').length // Video AI
    };
  };

  const tabCounts = getTabCounts();

  // Delete item function
  const deleteItem = (item) => {
    if (window.confirm(`Are you sure you want to delete this ${item.source.toLowerCase()} item?`)) {
      switch (item.type) {
        case 'voice':
          const updatedVoice = voiceHistory.filter(v => v.id !== item.id);
          setVoiceHistory(updatedVoice);
          localStorage.setItem('voiceHistory', JSON.stringify(updatedVoice));
          break;
        case 'audio':
          const updatedAudio = audioTranscripts.filter(a => a.id !== item.id);
          setAudioTranscripts(updatedAudio);
          localStorage.setItem('audioTranscripts', JSON.stringify(updatedAudio));
          break;
        case 'flashcards':
          const updatedFlashcards = flashcardHistory.filter(f => f.id !== item.id);
          setFlashcardHistory(updatedFlashcards);
          localStorage.setItem('flashcardHistory', JSON.stringify(updatedFlashcards));
          break;
        case 'resume':
          const updatedResume = resumeHistory.filter(r => r.id !== item.id);
          setResumeHistory(updatedResume);
          localStorage.setItem('resumeHistory', JSON.stringify(updatedResume));
          break;
        case 'transcript':
          const updatedTranscript = transcriptHistory.filter(t => t.id !== item.id);
          setTranscriptHistory(updatedTranscript);
          localStorage.setItem('transcriptHistory', JSON.stringify(updatedTranscript));
          break;
        case 'reel':
          const updatedReel = reelHistory.filter(r => r.id !== item.id);
          setReelHistory(updatedReel);
          localStorage.setItem('fewfinder_projects', JSON.stringify(updatedReel));
          break;
      }
    }
  };

  // Get icon for each type
  const getTypeIcon = (type) => {
    switch (type) {
      case 'voice': return '🎤';
      case 'audio': return '🎵';
      case 'flashcards': return '📚';
      case 'resume': return '📄';
      case 'transcript': return '📝';
      case 'reel': return '🎬';
      default: return '📄';
    }
  };

  // Get color for each type
  const getTypeColor = (type) => {
    switch (type) {
      case 'voice': return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'audio': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'flashcards': return 'bg-green-100 text-green-800 border-green-200';
      case 'resume': return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'transcript': return 'bg-pink-100 text-pink-800 border-pink-200';
      case 'reel': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  return (
    <div className="min-h-screen py-8" style={{ background: 'linear-gradient(135deg, #0f1419 0%, #1a2332 100%)' }}>
      <div className="max-w-7xl mx-auto px-4">
        {/* Header */}
        <div className="p-8 mb-8">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-4xl font-bold text-white mb-2">Your History</h1>
            </div>
            <button
              onClick={onBack}
              className="px-6 py-3 bg-gradient-to-r from-gray-600 to-gray-700 text-white rounded-xl hover:from-gray-700 hover:to-gray-800 transition-all duration-200 shadow-lg hover:shadow-xl"
            >
              ← Back to Home
            </button>
          </div>


          {/* Tabs */}
          <div className="flex flex-wrap gap-2">
            {[
              { key: 'flashcards', label: 'Enigma AI', count: tabCounts.flashcards },
              { key: 'audio', label: 'Sonic AI', count: tabCounts.audio },
              { key: 'transcript', label: 'Script AI', count: tabCounts.transcript },
              { key: 'voice', label: 'Harmony AI', count: tabCounts.voice },
              { key: 'reel', label: 'Video AI', count: tabCounts.reel }
            ].map(tab => {
              const getTabColor = (key) => {
                switch (key) {
                  case 'flashcards': return 'bg-blue-600 hover:bg-blue-700 text-white'; // Enigma AI
                  case 'audio': return 'bg-purple-600 hover:bg-purple-700 text-white'; // Sonic AI
                  case 'transcript': return 'bg-red-600 hover:bg-red-700 text-white'; // Script AI
                  case 'voice': return 'bg-orange-500 hover:bg-orange-600 text-white'; // Harmony AI
                  case 'reel': return 'bg-yellow-500 hover:bg-yellow-600 text-black'; // Video AI
                  default: return 'bg-gray-600 hover:bg-gray-700 text-white';
                }
              };

              return (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`px-4 py-2 rounded-xl font-medium transition-all duration-200 ${
                    activeTab === tab.key
                      ? getTabColor(tab.key) + ' shadow-lg'
                      : getTabColor(tab.key)
                  }`}
                >
                  {tab.label} ({tab.count})
                </button>
              );
            })}
          </div>
        </div>

        {/* Content */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {filteredHistory.length === 0 ? (
            <div className="col-span-full rounded-2xl shadow-xl p-12 text-center" style={{ background: 'linear-gradient(135deg, #6b7280 0%, #4b5563 100%)' }}>
              <div className="text-6xl mb-4">📭</div>
              <h3 className="text-2xl font-bold text-white mb-2">No content found</h3>
              <p className="text-gray-300">
                {searchQuery ? 'Try adjusting your search terms' : 'Start creating content to see it here'}
              </p>
            </div>
          ) : (
            filteredHistory.map((item, index) => {
              const getCardColor = (type) => {
                switch (type) {
                  case 'flashcards': return 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)'; // Enigma AI - Blue
                  case 'audio': return 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)'; // Sonic AI - Purple
                  case 'transcript': return 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)'; // Script AI - Red
                  case 'voice': return 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)'; // Harmony AI - Orange
                  case 'reel': return 'linear-gradient(135deg, #eab308 0%, #ca8a04 100%)'; // Video AI - Yellow
                  default: return 'linear-gradient(135deg, #6b7280 0%, #4b5563 100%)'; // Default - Gray
                }
              };

              return (
                <div key={`${item.type}-${item.id}-${index}`} className="rounded-2xl shadow-lg hover:shadow-xl transition-all duration-200 overflow-hidden" style={{ background: getCardColor(item.type) }}>
                <div className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="text-2xl">{getTypeIcon(item.type)}</div>
                  <div>
                        <h3 className="text-xl font-bold text-white mb-1">{item.title}</h3>
                        <div className="flex items-center gap-2">
                          <span className={`px-3 py-1 rounded-full text-sm font-medium border ${getTypeColor(item.type)}`}>
                            {item.source}
                          </span>
                          <span className="text-sm text-gray-400">
                            {new Date(item.date).toLocaleDateString()} at {new Date(item.date).toLocaleTimeString()}
                          </span>
                  </div>
                      </div>
                    </div>
              </div>
                  
                  <p className="text-gray-300 mb-4 line-clamp-2">{item.description}</p>
                  
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4 text-sm text-gray-400">
                      {item.duration && (
                        <span>⏱️ {Math.round(item.duration)}s</span>
                      )}
                      {item.flashcards && (
                        <span>📚 {item.flashcards.length} cards</span>
                      )}
                      {item.url && (
                        <span className="truncate max-w-xs">🔗 {item.url}</span>
                      )}
          </div>
                    <button 
                      onClick={() => {
                        switch (item.type) {
                          case 'flashcards':
                            // Navigate to enigma page and load the specific flashcard set
                            localStorage.setItem('currentFlashcards', JSON.stringify(item.flashcards || []));
                            localStorage.setItem('currentFlashcardIndex', '0');
                            setPage('enigma');
                            break;
                          case 'audio':
                            // Navigate to sonic page
                            setPage('sonic');
                            break;
                          case 'resume':
                            // Navigate to resume-maker page
                            window.location.hash = 'resume-maker';
                            window.location.reload();
                            break;
                          case 'transcript':
                            // Navigate to script page
                            setPage('script');
                            break;
                          case 'voice':
                            // Navigate to Harmony page
                            setPage('Harmony');
                            break;
                          case 'reel':
                            // Navigate to short-video page
                            window.location.hash = 'short-video';
                            window.location.reload();
                            break;
                          default:
                            console.log('Unknown item type:', item.type);
                        }
                      }}
                      className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                    >
                      View Details
                    </button>
                </div>
              </div>
          </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

// FlashcardsPage component
function FlashcardsPage({ onBack }) {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [flashcards, setFlashcards] = useState(() => {
    try {
      const saved = localStorage.getItem('currentFlashcards');
      const parsed = saved ? JSON.parse(saved) : [];
      // Ensure all flashcards have IDs
      return parsed.map((card, index) => ({
        ...card,
        id: card.id || Date.now() + index
      }));
    } catch (error) {
      console.error('Error loading current flashcards:', error);
      return [];
    }
  });
  const [currentCard, setCurrentCard] = useState(() => {
    try {
      const saved = localStorage.getItem('currentFlashcardIndex');
      return saved ? parseInt(saved) : 0;
    } catch (error) {
      console.error('Error loading current card index:', error);
      return 0;
    }
  });
  const [isFlipped, setIsFlipped] = useState(false);
  const [newCard, setNewCard] = useState({ front: '', back: '' });
  const [isEditing, setIsEditing] = useState(false);
  const [editQuestion, setEditQuestion] = useState('');
  const [editAnswer, setEditAnswer] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [addQuestion, setAddQuestion] = useState('');
  const [addAnswer, setAddAnswer] = useState('');
  const [progress, setProgress] = useState(0);
  const [progressMessage, setProgressMessage] = useState('');
  const [showProgress, setShowProgress] = useState(false);
  const [showSavedIndicator, setShowSavedIndicator] = useState(false);
  const [typingText, setTypingText] = useState('');
  const [flashcardHistory, setFlashcardHistory] = useState(() => {
    try {
      const saved = localStorage.getItem('flashcardHistory');
      const parsed = saved ? JSON.parse(saved) : [];
      // Ensure all flashcards in history have IDs
      return parsed.map(historyItem => ({
        ...historyItem,
        flashcards: historyItem.flashcards ? historyItem.flashcards.map((card, index) => ({
          ...card,
          id: card.id || Date.now() + index + Math.random()
        })) : []
      }));
    } catch (error) {
      console.error('Error loading flashcard history:', error);
      return [];
    }
  });


  // Save flashcard history to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem('flashcardHistory', JSON.stringify(flashcardHistory));
  }, [flashcardHistory]);

  // Save current flashcards to localStorage whenever they change
  useEffect(() => {
    localStorage.setItem('currentFlashcards', JSON.stringify(flashcards));
  }, [flashcards]);

  // Save current card index to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem('currentFlashcardIndex', currentCard.toString());
  }, [currentCard]);

  // Typing Effect for waiting text
  useEffect(() => {
    if (!loading) {
      setTypingText('');
      return;
    }

    const fullText = "While you wait here's some pong...";
    let currentIndex = 0;
    
    const typeText = () => {
      if (currentIndex < fullText.length) {
        setTypingText(fullText.substring(0, currentIndex + 1));
        currentIndex++;
        setTimeout(typeText, 100); // 100ms delay between characters
      }
    };

    // Start typing after a short delay
    const startTyping = setTimeout(typeText, 500);
    
    return () => {
      clearTimeout(startTyping);
    };
  }, [loading]);

  // Pong Animation Effect
  useEffect(() => {
    if (!loading) return;

    const canvas = document.getElementById('pongCanvas');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    let animationId;

    // Ball properties
    const ball = {
      x: canvas.width / 2,
      y: canvas.height / 2,
      radius: 4,
      speedX: 2,
      speedY: 2,
      color: '#ffffff'
    };

    // Paddle properties
    const paddleWidth = 6;
    const paddleHeight = 40;
    
    const leftPaddle = {
      x: 10,
      y: canvas.height / 2 - paddleHeight / 2,
      width: paddleWidth,
      height: paddleHeight,
      speed: 1.5,
      color: '#ffffff'
    };

    const rightPaddle = {
      x: canvas.width - 10 - paddleWidth,
      y: canvas.height / 2 - paddleHeight / 2,
      width: paddleWidth,
      height: paddleHeight,
      speed: 1.5,
      color: '#ffffff'
    };

    function drawBall() {
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
      ctx.fillStyle = ball.color;
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.closePath();
    }

    function drawPaddle(paddle) {
      ctx.fillStyle = paddle.color;
      ctx.fillRect(paddle.x, paddle.y, paddle.width, paddle.height);
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.strokeRect(paddle.x, paddle.y, paddle.width, paddle.height);
    }

    function updatePaddles() {
      // Left paddle follows ball when it's on the left half
      if (ball.x < canvas.width / 2) {
        const paddleCenter = leftPaddle.y + leftPaddle.height / 2;
        if (ball.y < paddleCenter - 10) {
          leftPaddle.y -= leftPaddle.speed;
        } else if (ball.y > paddleCenter + 10) {
          leftPaddle.y += leftPaddle.speed;
        }
      }

      // Right paddle follows ball when it's on the right half
      if (ball.x > canvas.width / 2) {
        const paddleCenter = rightPaddle.y + rightPaddle.height / 2;
        if (ball.y < paddleCenter - 10) {
          rightPaddle.y -= rightPaddle.speed;
        } else if (ball.y > paddleCenter + 10) {
          rightPaddle.y += rightPaddle.speed;
        }
      }

      // Keep paddles within bounds
      leftPaddle.y = Math.max(0, Math.min(canvas.height - leftPaddle.height, leftPaddle.y));
      rightPaddle.y = Math.max(0, Math.min(canvas.height - rightPaddle.height, rightPaddle.y));
    }

    function checkPaddleCollision() {
      // Left paddle collision
      if (ball.x - ball.radius < leftPaddle.x + leftPaddle.width &&
          ball.x + ball.radius > leftPaddle.x &&
          ball.y > leftPaddle.y &&
          ball.y < leftPaddle.y + leftPaddle.height) {
        ball.speedX = Math.abs(ball.speedX); // Ensure ball moves right
        ball.x = leftPaddle.x + leftPaddle.width + ball.radius; // Prevent sticking
      }

      // Right paddle collision
      if (ball.x + ball.radius > rightPaddle.x &&
          ball.x - ball.radius < rightPaddle.x + rightPaddle.width &&
          ball.y > rightPaddle.y &&
          ball.y < rightPaddle.y + rightPaddle.height) {
        ball.speedX = -Math.abs(ball.speedX); // Ensure ball moves left
        ball.x = rightPaddle.x - ball.radius; // Prevent sticking
      }
    }

    function updateBall() {
      // Move the ball
      ball.x += ball.speedX;
      ball.y += ball.speedY;

      // Bounce off left or right walls (if paddle missed)
      if (ball.x + ball.radius > canvas.width || ball.x - ball.radius < 0) {
        ball.speedX = -ball.speedX;
      }

      // Bounce off top or bottom walls
      if (ball.y + ball.radius > canvas.height || ball.y - ball.radius < 0) {
        ball.speedY = -ball.speedY;
      }

      // Check paddle collisions
      checkPaddleCollision();
    }

    function draw() {
      // Clear canvas with transparent background
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      // Ensure no background is drawn
      ctx.fillStyle = 'transparent';

      // Draw center line
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
      ctx.lineWidth = 2;
      ctx.setLineDash([10, 10]);
      ctx.beginPath();
      ctx.moveTo(canvas.width / 2, 0);
      ctx.lineTo(canvas.width / 2, canvas.height);
      ctx.stroke();
      ctx.setLineDash([]);

      drawPaddle(leftPaddle);
      drawPaddle(rightPaddle);
      drawBall();
      
      updatePaddles();
      updateBall();

      animationId = requestAnimationFrame(draw);
    }

    // Start the animation
    draw();

    // Cleanup function
    return () => {
      if (animationId) {
        cancelAnimationFrame(animationId);
      }
    };
  }, [loading]);

  // Function to extract video title and duration from YouTube URL
  const getVideoInfo = async (url) => {
    try {
      // Extract video ID from URL
      const videoIdMatch = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
      if (!videoIdMatch) {
        console.log('No YouTube video ID found in URL');
        return { title: null, duration: null };
      }
      
      const videoId = videoIdMatch[1];
      console.log(`Fetching video info for ID: ${videoId}`);
      
      // Try to get video info from backend
      const response = await fetch(`${API_URL}/api/video-info?video_id=${videoId}`);
      if (response.ok) {
        const data = await response.json();
        console.log('Video info response:', data);
        if (data.success) {
          const result = {
            title: data.title && data.title !== 'Unknown Title' ? data.title : null,
            duration: data.duration || null
          };
          console.log('Extracted video info:', result);
          if (result.duration) {
            console.log(`Duration found: ${result.duration} seconds (${Math.ceil(result.duration / 60)} minutes)`);
          } else {
            console.log('No duration found in video info response');
          }
          return result;
        } else {
          console.log('API returned success: false');
        }
      } else {
        console.log(`API request failed with status: ${response.status}`);
      }
    } catch (error) {
      console.error('Error fetching video info:', error);
    }
    return { title: null, duration: null };
  };


  // URL submission handler with AI-powered flashcard generation
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!url.trim()) return;
    
    // Basic URL validation
    try {
      new URL(url.trim());
    } catch (error) {
      alert('Please enter a valid URL (e.g., https://example.com)');
      return;
    }

    setLoading(true);
    
    try {
      // Get video info (title and duration) first
      const videoInfo = await getVideoInfo(url.trim());
      const videoTitle = videoInfo.title;
      
      // Let the backend AI estimate the video duration from transcript content
      // We'll send a reasonable default and let the AI adjust it based on content analysis
      let numFlashcards = 10; // Default reasonable number - AI will adjust based on content
      let durationSource = 'AI estimation (backend)';
      
      console.log('Using AI-based duration estimation - backend will analyze transcript content to determine optimal number of flashcards');
      
      // Show user feedback about flashcard generation
      setProgressMessage(`Analyzing video content to determine optimal number of flashcards...`);
      setShowProgress(true);
      
      // Call the flashcards API with calculated number of flashcards
      const response = await fetch(`${API_URL}/api/create_flashcards`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          url: url.trim(),
          skip_audio: false,  // Use main function: yt-dlp + whisper.cpp for high-quality flashcards
          num_flashcards: numFlashcards  // Send the calculated number of flashcards
        })
      });

      if (!response.ok) {
        throw new Error('Failed to create flashcards');
      }

      const data = await response.json();
      
      // Check if we actually got flashcards from the API
      if (!data.flashcards || data.flashcards.length === 0) {
        throw new Error('No flashcards were generated. Please try a different URL or check if the content is supported.');
      }

      // Normalize the flashcard data structure to ensure compatibility
      const newFlashcards = data.flashcards.map(card => ({
        id: Date.now() + Math.random(), // Ensure unique IDs
        front: card.question || card.front || 'Question not available',
        back: card.answer || card.back || 'Answer not available',
        question: card.question || card.front || 'Question not available',
        answer: card.answer || card.back || 'Answer not available'
      }));

      setFlashcards(newFlashcards);
      setCurrentCard(0);
      setIsFlipped(false);

      // Use the video title we already fetched, or AI-generated title, or fallback
      let displayTitle;
      if (videoTitle) {
        displayTitle = videoTitle;
      } else if (data.ai_title) {
        displayTitle = data.ai_title;
        console.log(`Using AI-generated title: ${data.ai_title}`);
      } else {
        // Create a better fallback title using video ID
        const videoIdMatch = url.trim().match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
        if (videoIdMatch) {
          displayTitle = `YouTube Video (${videoIdMatch[1]})`;
        } else {
          displayTitle = `Video from ${url.trim().substring(0, 30)}...`;
        }
      }

      // Add to history
      const historyItem = {
        id: Date.now(),
        url: url.trim(),
        title: displayTitle,
        videoTitle: videoTitle,
        aiTitle: data.ai_title, // Store AI title for future reference
        flashcards: newFlashcards,
        timestamp: new Date().toISOString()
      };

      setFlashcardHistory(prev => [historyItem, ...prev]);
      
      // If we have an AI title, update any existing history items with the same URL
      if (data.ai_title) {
        setFlashcardHistory(prev => prev.map(item => 
          item.url === url.trim() && !item.aiTitle 
            ? { ...item, title: data.ai_title, aiTitle: data.ai_title }
            : item
        ));
      }
      setUrl('');
    } catch (error) {
      console.error('Error creating flashcards:', error);
      
      // Show more helpful error message to user
      let errorMessage = 'Failed to create flashcards. ';
      if (error.message.includes('No flashcards were generated')) {
        errorMessage += 'The URL content could not be processed. Please try a different URL or ensure the content is accessible.';
      } else if (error.message.includes('Failed to fetch')) {
        errorMessage += 'Network error. Please check your internet connection and try again.';
      } else if (error.message.includes('Failed to create flashcards')) {
        errorMessage += 'Server error. Please try again later or contact support.';
      } else {
        errorMessage += error.message;
      }
      
      alert(errorMessage);
      
      // Clear any existing flashcards and reset state
      setFlashcards([]);
      setCurrentCard(0);
      setIsFlipped(false);
      setUrl('');
    } finally {
      setLoading(false);
      setShowProgress(false);
      setProgress(0);
      setProgressMessage('');
    }
  };

  // History management functions
  const handleDeleteHistory = (id) => {
    setFlashcardHistory(prev => prev.filter(item => item.id !== id));
  };

  const loadHistoryItem = (historyItem) => {
    // Ensure all flashcards have IDs
    const flashcardsWithIds = historyItem.flashcards.map((card, index) => ({
      ...card,
      id: card.id || Date.now() + index + Math.random()
    }));
    setFlashcards(flashcardsWithIds);
    setCurrentCard(0);
    setIsFlipped(false);
    setIsEditing(false);
    setEditQuestion('');
    setEditAnswer('');
    setIsAdding(false);
    setAddQuestion('');
    setAddAnswer('');
  };

  const clearAllHistory = () => {
    if (confirm('Are you sure you want to clear all flashcard history? This action cannot be undone.')) {
      setFlashcardHistory([]);
    }
  };

  // Card editing functions
  const handleEditCard = () => {
    const currentCardData = flashcards[currentCard];
    if (currentCardData) {
      setEditQuestion(currentCardData.front || '');
      setEditAnswer(currentCardData.back || '');
      setIsEditing(true);
      setIsFlipped(false);
    }
  };

  const handleSaveEdit = () => {
    if (flashcards[currentCard] && editQuestion !== undefined && editAnswer !== undefined) {
      const updatedFlashcards = [...flashcards];
      updatedFlashcards[currentCard] = {
        ...updatedFlashcards[currentCard],
        front: editQuestion,
        back: editAnswer
      };
      setFlashcards(updatedFlashcards);
      setIsEditing(false);
      setEditQuestion('');
      setEditAnswer('');
      
      // Update the current flashcard set in history if it exists
      updateCurrentSetInHistory(updatedFlashcards);
    }
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setEditQuestion('');
    setEditAnswer('');
  };

  const handleAddCard = () => {
    setIsAdding(true);
    setAddQuestion('');
    setAddAnswer('');
  };

  const handleSaveAdd = () => {
    if (addQuestion.trim() && addAnswer.trim()) {
      const newCard = { 
        front: addQuestion.trim(), 
        back: addAnswer.trim(), 
        id: Date.now() 
      };
      const updatedFlashcards = [...flashcards, newCard];
      setFlashcards(updatedFlashcards);
      updateCurrentSetInHistory(updatedFlashcards);
      setIsAdding(false);
      setAddQuestion('');
      setAddAnswer('');
    }
  };

  const handleCancelAdd = () => {
    setIsAdding(false);
    setAddQuestion('');
    setAddAnswer('');
  };

  const flipCard = () => {
    setIsFlipped(!isFlipped);
  };

  const nextCard = () => {
    setCurrentCard((prev) => (prev + 1) % flashcards.length);
    setIsFlipped(false);
  };

  const prevCard = () => {
    setCurrentCard((prev) => (prev - 1 + flashcards.length) % flashcards.length);
    setIsFlipped(false);
  };

  const addCard = () => {
    if (newCard.front && newCard.back) {
      const updatedFlashcards = [...flashcards, { ...newCard, id: Date.now() }];
      setFlashcards(updatedFlashcards);
      setNewCard({ front: '', back: '' });
      
      // Update the current flashcard set in history if it exists
      updateCurrentSetInHistory(updatedFlashcards);
    }
  };

  const deleteCard = (id) => {
    const updatedFlashcards = flashcards.filter(card => card.id !== id);
    setFlashcards(updatedFlashcards);
    
    // Adjust current card index if necessary
    if (currentCard >= updatedFlashcards.length) {
      setCurrentCard(Math.max(0, updatedFlashcards.length - 1));
    }
    
    // Update the current flashcard set in history if it exists
    updateCurrentSetInHistory(updatedFlashcards);
  };

  // Helper function to show saved indicator
  const showSaved = () => {
    setShowSavedIndicator(true);
    setTimeout(() => setShowSavedIndicator(false), 2000);
  };

  // Helper function to update the current flashcard set in history
  const updateCurrentSetInHistory = (updatedFlashcards) => {
    if (updatedFlashcards.length > 0) {
      // Try to find the most recent history item that contains any of our current flashcards
      let historyIndex = -1;
      
      if (flashcardHistory.length > 0) {
        // Look for a history item that shares at least one flashcard ID with our current set
        for (let i = 0; i < flashcardHistory.length; i++) {
          const historyItem = flashcardHistory[i];
          if (historyItem.flashcards && historyItem.flashcards.length > 0) {
            // Check if any flashcard IDs match
            const hasMatchingCard = historyItem.flashcards.some(historyCard => 
              updatedFlashcards.some(currentCard => currentCard.id === historyCard.id)
            );
            if (hasMatchingCard) {
              historyIndex = i;
              break;
            }
          }
        }
      }
      
      if (historyIndex !== -1) {
        // Update the existing history item
        const updatedHistory = [...flashcardHistory];
        updatedHistory[historyIndex] = {
          ...updatedHistory[historyIndex],
          flashcards: updatedFlashcards,
          lastModified: new Date().toISOString()
        };
        setFlashcardHistory(updatedHistory);
      } else {
        // Create a new history item for this set
        const newHistoryItem = {
          id: Date.now(),
          url: 'Manual Addition',
          title: 'Manually Added Flashcards',
          flashcards: updatedFlashcards,
          timestamp: new Date().toISOString(),
          lastModified: new Date().toISOString()
        };
        setFlashcardHistory(prev => [newHistoryItem, ...prev]);
      }
    }
    showSaved();
  };

  return (
    <div className="min-h-screen flashcard-page-container" style={{ background: 'linear-gradient(135deg, #0f1419 0%, #1a2332 100%)', paddingTop: '17px', paddingBottom: '32px' }}>
      <style>{`
        .flashcard-controls {
          display: flex !important;
          flex-direction: row !important;
          flex-wrap: nowrap !important;
          gap: 4px !important;
        }
        .flashcard-control-button {
          flex: 0 0 auto !important;
          min-width: 60px !important;
          max-width: 80px !important;
          white-space: nowrap !important;
        }
        @media (min-width: 769px) {
          .flashcard-control-button {
            min-width: 120px !important;
            max-width: 160px !important;
            padding: 8px 16px !important;
            font-size: 14px !important;
          }
          .flashcard-controls {
            gap: 8px !important;
          }
          .flashcard-control-button:hover {
            transform: none !important;
          }
          .flashcard-control-button:hover {
            box-shadow: none !important;
          }
          .flashcard-url-input {
            max-width: calc(100% - 290px) !important;
          }
          .flashcard-form {
            margin-left: 100px !important;
          }
        }
        .flashcard-form {
          display: flex !important;
          flex-direction: row !important;
          flex-wrap: nowrap !important;
          gap: 8px !important;
          width: 100% !important;
        }
        .flashcard-url-input {
          flex: 1 !important;
          min-width: 200px !important;
        }
        .flashcard-submit-button {
          flex: 0 0 auto !important;
          min-width: 60px !important;
          max-width: 70px !important;
          white-space: nowrap !important;
        }
        @media (max-width: 768px) {
          .flashcard-controls {
            overflow-x: auto !important;
            padding: 0 5px !important;
          }
          .flashcard-form {
            gap: 4px !important;
            padding: 0 5px !important;
          }
          .flashcard-url-input {
            min-width: 150px !important;
          }
          .flashcard-submit-button {
            min-width: 50px !important;
            max-width: 60px !important;
          }
          .flashcard-history-container .flex.gap-4 > div {
            width: 140px !important;
            height: 140px !important;
          }
          .flashcard-history-container .flex.gap-4 {
            gap: 2px !important;
            padding-left: 8px !important;
            padding-right: 8px !important;
          }
          .text-xl {
            font-size: 1.125rem !important; /* Reduced from 1.25rem (text-xl) by 25% */
          }
          .text-lg {
            font-size: 1rem !important; /* Reduced from 1.125rem (text-lg) by 25% */
          }
        }
      `}</style>
      <div className="max-w-4xl mx-auto px-4">
        <div className="mb-6">
          <div className="flex items-center mb-6 flashcard-header">
            <h1 
              className="flashcard-title"
              onClick={onBack}
              style={{ 
                fontSize: 'clamp(24px, 4vw, 32px)',
                fontWeight: '800', 
                color: '#3498db',
                textTransform: 'uppercase',
                letterSpacing: '-1px',
                margin: '0',
                fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                textShadow: '0 2px 8px rgba(52, 152, 219, 0.3)',
                lineHeight: '1.2',
                marginLeft: '-180px', 
                marginTop: '-20px',
                cursor: 'pointer',
                transition: 'all 0.3s ease'
              }}
              onMouseEnter={(e) => {
                e.target.style.color = '#5dade2';
                e.target.style.transform = 'scale(1.05)';
              }}
              onMouseLeave={(e) => {
                e.target.style.color = '#3498db';
                e.target.style.transform = 'scale(1)';
              }}
            >Enigma AI</h1>
            <button
              onClick={onBack}
              className="py-4 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors ml-auto flashcard-back-button"
              style={{ marginRight: '-160px', paddingLeft: '26px', paddingRight: '26px' }}
            >
              ← Back
            </button>
          </div>

          {/* URL Input Form */}
          <div className="mb-6" style={{ marginTop: '-80px' }}>
            <form onSubmit={handleSubmit} className="flex gap-2 items-center flashcard-form" style={{ 
              flexDirection: 'row',
              flexWrap: 'nowrap',
              width: '100%'
            }}>
              <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="Enter YouTube URL (e.g., https://youtube.com/watch?v=...)"
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent flashcard-url-input"
                style={{ color: '#000000', minWidth: '200px' }}
                required
              />
              <button
                type="submit"
                disabled={loading || !url.trim()}
                className="px-3 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed font-semibold flex items-center gap-1 flashcard-submit-button"
                style={{ 
                  minWidth: '60px',
                  maxWidth: '70px',
                  flex: '0 0 auto',
                  whiteSpace: 'nowrap'
                }}
              >
                {loading ? (
                  <div className="flex items-center justify-center w-full">
                    <div className="relative">
                      <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      <div className="absolute inset-0 w-5 h-5 border-2 border-transparent border-r-blue-200 rounded-full animate-spin" style={{ animationDirection: 'reverse', animationDuration: '0.8s' }}></div>
                    </div>
                  </div>
                ) : (
                  'Create'
                )}
              </button>
            </form>
            
            
          </div>

          {flashcards.length > 0 ? (
            <div className="mb-6">

              
              {/* Enhanced Edit and Delete Buttons */}
              <div className="flex justify-center items-center gap-1 mb-4 flashcard-controls" style={{ 
                flexWrap: 'nowrap',
                maxWidth: '100%',
                padding: '0 5px',
                overflowX: 'auto',
                display: 'flex',
                flexDirection: 'row'
              }}>
                <button
                  onClick={() => {
                    if (flashcards[currentCard]) {
                      deleteCard(flashcards[currentCard].id);
                    }
                  }}
                  disabled={isEditing || isAdding || !flashcards[currentCard]}
                  className={`px-2 py-1 text-xs font-semibold rounded-lg transition-all duration-200 flashcard-control-button ${
                    isEditing || isAdding || !flashcards[currentCard]
                      ? 'bg-gray-300 text-gray-500 cursor-not-allowed' 
                      : 'bg-red-500 text-white hover:bg-red-600 hover:transform hover:-translate-y-1 hover:shadow-lg'
                  }`}
                  style={{ 
                    minWidth: '60px',
                    maxWidth: '80px',
                    flex: '0 0 auto',
                    whiteSpace: 'nowrap'
                  }}
                  title={isEditing || isAdding ? 'Finish current operation first' : 'Delete the current flashcard'}
                >
                  {isEditing ? '⏳ Editing...' : 'Delete Card'}
                </button>
                
                <button
                  onClick={handleEditCard}
                  disabled={isEditing || isAdding}
                  className={`px-2 py-1 text-xs font-semibold rounded-lg transition-all duration-200 flashcard-control-button ${
                    isEditing || isAdding
                      ? 'bg-gray-300 text-gray-500 cursor-not-allowed' 
                      : 'bg-yellow-500 text-white hover:bg-yellow-600 hover:transform hover:-translate-y-1 hover:shadow-lg'
                  }`}
                  style={{ 
                    minWidth: '60px',
                    maxWidth: '80px',
                    flex: '0 0 auto',
                    whiteSpace: 'nowrap'
                  }}
                  title={isEditing || isAdding ? 'Finish current operation first' : 'Edit the current flashcard'}
                >
                  {isEditing ? '⏳ Editing...' : 'Edit Card'}
                </button>
                
                <button
                  onClick={handleAddCard}
                  disabled={isEditing || isAdding}
                  className={`px-2 py-1 text-xs font-semibold rounded-lg transition-all duration-200 flashcard-control-button ${
                    isEditing || isAdding
                      ? 'bg-gray-300 text-gray-500 cursor-not-allowed' 
                      : 'bg-green-500 text-white hover:bg-green-600 hover:transform hover:-translate-y-1 hover:shadow-lg'
                  }`}
                  style={{ 
                    minWidth: '60px',
                    maxWidth: '80px',
                    flex: '0 0 auto',
                    whiteSpace: 'nowrap'
                  }}
                  title={isEditing || isAdding ? 'Finish current operation first' : 'Add a new flashcard to the set'}
                >
                  {isAdding ? '⏳ Adding...' : 'Add Card'}
                </button>
                
                <button
                  onClick={() => {
                    setFlashcards([]);
                    setCurrentCard(0);
                    setIsFlipped(false);
                    setIsEditing(false);
                    setEditQuestion('');
                    setEditAnswer('');
                    setIsAdding(false);
                    setAddQuestion('');
                    setAddAnswer('');
                  }}
                  disabled={isEditing || isAdding}
                  className={`px-2 py-1 text-xs font-semibold rounded-lg transition-all duration-200 flashcard-control-button ${
                    isEditing || isAdding
                      ? 'bg-gray-300 text-gray-500 cursor-not-allowed' 
                      : 'bg-gray-600 text-white hover:bg-gray-700 hover:transform hover:-translate-y-1 hover:shadow-lg'
                  }`}
                  style={{ 
                    minWidth: '60px',
                    maxWidth: '80px',
                    flex: '0 0 auto',
                    whiteSpace: 'nowrap'
                  }}
                  title={isEditing || isAdding ? 'Finish current operation first' : 'Close the current flashcard set'}
                >
                  {isEditing || isAdding ? '⏳ Working...' : 'Close Set'}
                </button>
                </div>
                

                {/* Add Card Form */}
                {isAdding && (
                  <div className="mb-6 p-6 bg-gray-800/50 border border-gray-600 rounded-lg flashcard-add-form">
                    <h3 className="text-lg font-semibold text-white mb-4 text-center">Add New Flashcard</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4 flashcard-form-grid">
                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">Question</label>
                        <textarea
                          value={addQuestion}
                          onChange={(e) => setAddQuestion(e.target.value)}
                          className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:ring-2 focus:ring-green-500 focus:border-transparent resize-none flashcard-form-textarea"
                          rows={3}
                          placeholder="Enter the question..."
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">Answer</label>
                        <textarea
                          value={addAnswer}
                          onChange={(e) => setAddAnswer(e.target.value)}
                          className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:ring-2 focus:ring-green-500 focus:border-transparent resize-none flashcard-form-textarea"
                          rows={3}
                          placeholder="Enter the answer..."
                        />
                      </div>
                    </div>
                    <div className="flex justify-center gap-4">
                      <button
                        onClick={handleSaveAdd}
                        disabled={!addQuestion.trim() || !addAnswer.trim()}
                        className={`px-6 py-2 rounded-lg font-semibold transition-colors ${
                          !addQuestion.trim() || !addAnswer.trim()
                            ? 'bg-gray-600 text-gray-400 cursor-not-allowed'
                            : 'bg-green-600 text-white hover:bg-green-700'
                        }`}
                      >
                        ✅ Save Card
                      </button>
                      <button
                        onClick={handleCancelAdd}
                        className="px-6 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors font-semibold"
                      >
                        ❌ Cancel
                      </button>
                    </div>
                  </div>
                )}

                {/* Edit Mode Interface */}
                {isEditing && (
                  <div className="mb-6 p-6 bg-gray-800/50 border border-gray-600 rounded-lg flashcard-edit-form">
                    <h3 className="text-lg font-semibold text-white mb-4 text-center">Edit Flashcard</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4 flashcard-form-grid">
                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">Question</label>
                        <textarea
                          value={editQuestion || ''}
                          onChange={(e) => setEditQuestion(e.target.value)}
                          className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none flashcard-form-textarea"
                          rows={3}
                          placeholder="Enter the question..."
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">Answer</label>
                        <textarea
                          value={editAnswer || ''}
                          onChange={(e) => setEditAnswer(e.target.value)}
                          className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none flashcard-form-textarea"
                          rows={3}
                          placeholder="Enter the answer..."
                        />
                      </div>
                    </div>
                    <div className="flex justify-center gap-4">
                      <button
                        onClick={handleSaveEdit}
                        className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-semibold"
                      >
                        Save Changes
                      </button>
                      <button
                        onClick={handleCancelEdit}
                        className="px-6 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors font-semibold"
                      >
                        ❌ Cancel
                      </button>
                    </div>
                  </div>
                )}
                
              {/* Enhanced 3D Flashcard Display */}
              <div className="text-center mb-6">
                
                {/* 3D Flip Animation Container */}
                <div className="flex justify-center mb-4">
                  <div
                    onClick={() => setIsFlipped(!isFlipped)}
                    className="w-full max-w-2xl h-96 perspective-1000 cursor-pointer flashcard-display"
                    style={{ perspective: '1000px' }}
                  >
                    <div
                      className="w-full h-full relative transform-style-preserve-3d transition-transform duration-600"
                      style={{
                        transformStyle: 'preserve-3d',
                        transition: 'transform 0.6s',
                        transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)'
                      }}
                    >
                      {/* Front of card (Question) - Blue Gradient */}
                      <div
                        className="absolute w-full h-full backface-hidden bg-gradient-to-br from-blue-500 via-blue-600 to-blue-700 rounded-xl shadow-xl border-2 border-white/20 flex flex-col justify-center items-center p-8"
                        style={{
                          backfaceVisibility: 'hidden',
                          background: 'linear-gradient(135deg, #3498db, #2980b9)',
                          boxShadow: '0 8px 32px rgba(52, 152, 219, 0.3)'
                        }}
                      >
                        <div className="text-xl font-bold text-white text-center leading-relaxed max-h-32">
                          {flashcards[currentCard]?.front || flashcards[currentCard]?.question}
                        </div>
                </div>
                
                      {/* Back of card (Answer) - Green Gradient */}
                      <div
                        className="absolute w-full h-full backface-hidden bg-gradient-to-br from-green-500 via-green-600 to-green-700 rounded-xl shadow-xl border-2 border-white/20 flex flex-col justify-center items-center p-8"
                        style={{
                          backfaceVisibility: 'hidden',
                          background: 'linear-gradient(135deg, #2ecc71, #27ae60)',
                          transform: 'rotateY(180deg)',
                          boxShadow: '0 8px 32px rgba(46, 204, 113, 0.3)'
                        }}
                      >
                        <div className="text-lg font-semibold text-white text-center leading-relaxed max-h-32" style={{ transform: 'translateY(-5px)' }}>
                          {flashcards[currentCard]?.back || flashcards[currentCard]?.answer}
                        </div>
                      </div>
                    </div>
                </div>
              </div>


              </div>


              {/* Study Progress Bar */}
              <div className="mb-6">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm font-medium text-blue-600">
                    {Math.round(((currentCard + 1) / flashcards.length) * 100)}%
                  </span>
                </div>
                
                <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden shadow-inner">
                  <div 
                    className="h-full bg-gradient-to-r from-blue-500 via-indigo-500 to-green-500 rounded-full transition-all duration-500 ease-out"
                    style={{ width: `${((currentCard + 1) / flashcards.length) * 100}%` }}
                  ></div>
                </div>
                
                <div className="text-center text-sm text-gray-600 mt-2">
                  Progress: {currentCard + 1} of {flashcards.length} cards
                </div>
              </div>

              {/* Enhanced Navigation Controls */}
              <div className="flex justify-center items-center gap-4 mb-6">
                <button
                  onClick={prevCard}
                  disabled={currentCard === 0}
                  className={`px-6 py-3 text-lg font-semibold rounded-lg transition-all duration-200 ${
                    currentCard === 0 
                      ? 'bg-gray-300 text-gray-500 cursor-not-allowed' 
                      : 'bg-blue-600 text-white hover:bg-blue-700 hover:transform hover:-translate-y-1 hover:shadow-lg'
                  }`}
                >
                  Previous
                </button>
                
                {/* Enhanced Card Counter */}
                <div className="flex items-center gap-3 px-4 py-2 bg-gray-100 rounded-lg">
                  <span className="text-lg font-bold text-gray-900">
                    {currentCard + 1}
                  </span>
                  <span className="text-gray-500">/</span>
                  <span className="text-lg font-bold text-gray-700">
                    {flashcards.length}
                  </span>
                </div>
                
                <button
                  onClick={nextCard}
                  disabled={currentCard === flashcards.length - 1}
                  className={`px-6 py-3 text-lg font-semibold rounded-lg transition-all duration-200 ${
                    currentCard === flashcards.length - 1 
                      ? 'bg-gray-300 text-gray-500 cursor-not-allowed' 
                      : 'bg-blue-600 text-white hover:bg-blue-700 hover:transform hover:-translate-y-1 hover:shadow-lg'
                  }`}
                >
                  Next
                </button>
              </div>

            </div>
          ) : (
            <div className="text-center text-gray-300 py-8">
              {loading ? (
                <div className="flex flex-col items-center">
                  {/* Pong Animation */}
                  <div className="relative">
                    <canvas 
                      id="pongCanvas" 
                      width="200" 
                      height="150"
                      className="rounded-lg border-2 border-white"
                      style={{ backgroundColor: 'transparent' }}
                    ></canvas>
                    <div className="mt-4 text-center" style={{ marginLeft: '-15px' }}>
                      <div className="text-lg font-medium text-white mb-2">Generating AI Flashcards</div>
                      <div className="text-sm text-gray-300">
                        {typingText}
                        <span className="animate-pulse">|</span>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div>
                  <div className="text-6xl mb-4">📚</div>
                  <div className="text-xl mb-2">Flashcards will appear here</div>
                  <div className="text-sm text-gray-400">
                    Enter a URL above to generate AI-powered flashcards!
                  </div>
                </div>
              )}
            </div>
          )}

                                {/* Enhanced Flashcard History */}
           <div className="mt-8 relative left-1/2 transform -translate-x-1/2 w-screen px-4 flashcard-history-container">
             <div className="flex items-center justify-between mb-6 flashcard-history-header">
               <div className="flex items-center gap-3">
                 <h2 className="text-2xl font-bold text-white flashcard-history-title">Flashcard History</h2>
               </div>
               <button
                 onClick={clearAllHistory}
                 className="px-4 py-2 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-lg text-sm font-semibold hover:from-red-600 hover:to-red-700 transition-all duration-200 transform hover:scale-105 shadow-md flashcard-history-clear"
               >
                 Clear All
               </button>
             </div>
             
             {flashcardHistory.length === 0 ? (
               <div className="bg-gray-800/30 border border-gray-600 rounded-xl p-12 mt-8 text-center">
                 <div className="text-sm text-gray-400">
                   Your study history will be automatically saved and accessible anytime.
                 </div>
               </div>
             ) : (
                               <div className="flex gap-4 overflow-x-auto pb-2 pt-2" style={{ 
                                 scrollbarColor: '#3b82f6 #1e293b', 
                                 scrollbarWidth: 'thin',
                                 paddingLeft: '16px',
                                 paddingRight: '16px'
                               }}>
                  {flashcardHistory.map((item) => (
                   <div
                     key={item.id}
                     className="bg-gradient-to-br from-blue-500 via-blue-600 to-blue-700 hover:from-blue-600 hover:via-blue-700 hover:to-blue-800 rounded-xl p-3 relative cursor-pointer transition-all duration-200 transform hover:-translate-y-0.5 shadow-xl border-2 border-white/20 flex flex-col"
                     style={{ 
                       width: '208px', 
                       height: '208px', 
                       overflow: 'hidden', 
                       flexShrink: 0 
                     }}
                     onClick={() => loadHistoryItem(item)}
                   >
                     {/* Delete Button */}
                     <button
                       onClick={(e) => {
                         e.stopPropagation();
                         handleDeleteHistory(item.id);
                       }}
                       className="absolute top-2 right-2 w-6 h-6 bg-red-500 hover:bg-red-600 rounded-full flex items-center justify-center text-white text-sm font-bold transition-all duration-200 hover:scale-110 z-10"
                       title="Delete from history"
                     >
                       ×
                     </button>

                      {/* Video Title */}
                      <div className="text-center mb-2" style={{ marginTop: '30px' }}>
                        <h3 className="text-sm font-bold text-white leading-tight" style={{ 
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden',
                          wordBreak: 'break-word'
                        }}>
                          {item.videoTitle || item.title || 'Flashcard Set'}
                        </h3>
                      </div>


                      {/* Card Count */}
                      <div className="text-center flex-1 flex flex-col justify-center px-2">
                        <p className="text-xs text-blue-100">
                          {item.flashcards.length} cards
                        </p>
                     </div>




                   </div>
                 ))}
               </div>
             )}
           </div>


        </div>
      </div>
    </div>
  );
}

// ShortVideoPage component
function ShortVideoPage({ onBack, setPage }) {
  const [currentPage, setCurrentPage] = useState('upload');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [videoTitle, setVideoTitle] = useState('');
  const [currentProject, setCurrentProject] = useState(null);
  const [clips, setClips] = useState([]);
  const [projects, setProjects] = useState([]);
  const [youtubeConnected, setYoutubeConnected] = useState(false);
  const [youtubeChannel, setYoutubeChannel] = useState({});
  const [showModal, setShowModal] = useState(false);
  const [currentClip, setCurrentClip] = useState(null);
  const [youtubeChannelId, setYoutubeChannelId] = useState('');
  const [youtubeApiKey, setYoutubeApiKey] = useState('');
  
  // Progress tracking for downloads
  const [downloadProgress, setDownloadProgress] = useState({
    isActive: false,
    stage: '',
    progress: 0,
    clipId: null
  });
  
  // Face tracking state - simplified, now handled by VideoPlayer
  const [faceTrackingEnabled, setFaceTrackingEnabled] = useState(false); // Disabled by default
  
  // Scrubber interaction state
  const [isScrubbing, setIsScrubbing] = useState(false);
  const [scrubberTime, setScrubberTime] = useState(0);
  
  // Specific clip mode state
  const [clipMode, setClipMode] = useState('auto'); // 'auto' or 'specific'
  const [specificUrl, setSpecificUrl] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [specificError, setSpecificError] = useState('');
  
  // Filter state for All projects section
  const [projectFilter, setProjectFilter] = useState('auto'); // 'auto', 'specific', 'all'
  
  // Time validation functions
  const parseTimeToSeconds = (timeStr) => {
    if (!timeStr) return 0;
    const parts = timeStr.split(':');
    if (parts.length === 2) {
      // MM:SS format
      return parseInt(parts[0]) * 60 + parseInt(parts[1]);
    } else if (parts.length === 3) {
      // HH:MM:SS format
      return parseInt(parts[0]) * 3600 + parseInt(parts[1]) * 60 + parseInt(parts[2]);
    }
    return parseInt(timeStr) || 0;
  };

  const formatSecondsToTime = (seconds) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    
    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    } else {
      return `${minutes}:${secs.toString().padStart(2, '0')}`;
    }
  };

  const extractVideoId = (url) => {
    if (!url) return null;
    
    // Clean the URL first
    const cleanUrl = url.trim();
    
    // Multiple regex patterns to handle different YouTube URL formats
    const patterns = [
      /(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/,  // Standard format
      /[?&]v=([a-zA-Z0-9_-]{11})/,  // Query parameter format
      /youtu\.be\/([a-zA-Z0-9_-]{11})/,  // Short URL format
      /youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/,  // Embed format
      /youtube\.com\/v\/([a-zA-Z0-9_-]{11})/,  // Old format
    ];
    
    for (const pattern of patterns) {
      const match = cleanUrl.match(pattern);
      if (match && match[1] && match[1].length === 11) {
        return match[1];
      }
    }
    
    // If no pattern matches, try to extract any 11-character alphanumeric string
    const fallbackMatch = cleanUrl.match(/([a-zA-Z0-9_-]{11})/);
    if (fallbackMatch && fallbackMatch[1]) {
      return fallbackMatch[1];
    }
    
    return null;
  };

  const validateTimeInputs = () => {
    if (!specificUrl.trim()) {
      setSpecificError('Please enter a YouTube URL');
      return false;
    }

    if (!startTime.trim() || !endTime.trim()) {
      setSpecificError('Please enter both start and end times');
      return false;
    }

    const startSeconds = parseTimeToSeconds(startTime);
    const endSeconds = parseTimeToSeconds(endTime);

    if (startSeconds >= endSeconds) {
      setSpecificError('Start time must be before end time');
      return false;
    }

    const duration = endSeconds - startSeconds;
    if (duration > 45) {
      setSpecificError('Clip duration cannot exceed 45 seconds');
      return false;
    }

    if (duration < 5) {
      setSpecificError('Clip duration must be at least 5 seconds');
      return false;
    }

    setSpecificError('');
    return true;
  };

  // Load projects from localStorage on component mount
  useEffect(() => {
    const savedProjects = localStorage.getItem('fewfinder_projects');
    if (savedProjects) {
      try {
        const parsedProjects = JSON.parse(savedProjects);
        
          // Migrate existing projects to have clipType and videoId if missing
          const migratedProjects = parsedProjects.map(project => {
            // Add videoId if missing (for backward compatibility)
            if (!project.videoId && project.id) {
              // Extract videoId from old ID format or use the ID itself
              if (project.id.startsWith('auto_') || project.id.startsWith('specific_')) {
                // New format: extract videoId from ID
                const parts = project.id.split('_');
                project.videoId = parts[1] || project.id;
              } else {
                // Old format: use ID as videoId
                project.videoId = project.id;
              }
            }
            
            // Add clipType if missing
            if (!project.clipType) {
              // If no clipType, determine based on project structure
              if (project.clips && project.clips.length > 1) {
                // Multiple clips = auto generated
                project.clipType = 'auto';
              } else if (project.clips && project.clips.length === 1) {
                // Single clip - check if it's specific
                const clip = project.clips[0];
                if (clip.title?.includes('Specific Clip') || 
                    clip.title?.includes('specific') ||
                    clip.id?.includes('specific_') ||
                    project.id?.includes('specific_')) {
                  project.clipType = 'specific';
                } else {
                  // Single clip but not clearly specific = auto
                  project.clipType = 'auto';
                }
              } else {
                // Default to auto for backward compatibility
                project.clipType = 'auto';
              }
              console.log('Migrated project clipType:', project.title, '->', project.clipType, 'clips:', project.clips?.length);
            }
            return project;
          });
          
          // Remove duplicates based on videoId and clipType combination
          const uniqueProjects = migratedProjects.filter((project, index, self) => 
            index === self.findIndex(p => 
              p.videoId === project.videoId && p.clipType === project.clipType
            )
        );
        
        setProjects(uniqueProjects);
        
        // If there's a current project in localStorage, restore it
        const currentProjectData = localStorage.getItem('fewfinder_current_project');
        if (currentProjectData) {
          const parsedCurrentProject = JSON.parse(currentProjectData);
          // Ensure current project also has clipType
          if (!parsedCurrentProject.clipType) {
            if (parsedCurrentProject.clips && parsedCurrentProject.clips.length > 1) {
              parsedCurrentProject.clipType = 'auto';
            } else if (parsedCurrentProject.clips && parsedCurrentProject.clips.length === 1) {
              const clip = parsedCurrentProject.clips[0];
              if (clip.title?.includes('Specific Clip') || 
                  clip.title?.includes('specific') ||
                  clip.id?.includes('specific_') ||
                  parsedCurrentProject.id?.includes('specific_')) {
                parsedCurrentProject.clipType = 'specific';
              } else {
                parsedCurrentProject.clipType = 'auto';
              }
            } else {
              parsedCurrentProject.clipType = 'auto';
            }
            console.log('Migrated current project clipType:', parsedCurrentProject.title, '->', parsedCurrentProject.clipType);
          }
          setCurrentProject(parsedCurrentProject);
          setClips(parsedCurrentProject.clips || []);
        }
      } catch (error) {
        console.error('Error loading projects from localStorage:', error);
      }
    }
  }, []);

  // Save projects to localStorage whenever they change
  useEffect(() => {
    if (projects.length === 0) {
      localStorage.removeItem('fewfinder_projects');
    } else {
      // Remove duplicates before saving
      const uniqueProjects = projects.filter((project, index, self) => 
        index === self.findIndex(p => 
          p.videoId === project.videoId && p.clipType === project.clipType
        )
      );
      localStorage.setItem('fewfinder_projects', JSON.stringify(uniqueProjects));
    }
  }, [projects]);

  // Save current project to localStorage whenever it changes
  useEffect(() => {
    if (currentProject) {
      localStorage.setItem('fewfinder_current_project', JSON.stringify(currentProject));
    } else {
      localStorage.removeItem('fewfinder_current_project');
    }
  }, [currentProject]);

  // Clean up duplicates in projects array on component mount
  useEffect(() => {
    if (projects.length > 0) {
      const uniqueProjects = projects.filter((project, index, self) => 
        index === self.findIndex(p => 
          p.videoId === project.videoId && p.clipType === project.clipType
        )
      );
      if (uniqueProjects.length !== projects.length) {
        console.log('Removing duplicate projects:', projects.length - uniqueProjects.length);
        setProjects(uniqueProjects);
      }
    }
  }, []);



  // Face tracking disabled by default - no auto-enable
  useEffect(() => {
    // Face tracking is now disabled by default
    // Users can manually enable it if needed
  }, [currentPage, faceTrackingEnabled]);



  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      processVideo();
    }
  };

  const processSpecificClip = async () => {
    if (!validateTimeInputs()) {
      return;
    }

    setLoading(true);
    setError('');
    setSpecificError('');

    try {
      const startSeconds = parseTimeToSeconds(startTime);
      const endSeconds = parseTimeToSeconds(endTime);
      const duration = endSeconds - startSeconds;

      // Extract video ID from YouTube URL
      const videoId = extractVideoId(specificUrl);
      if (!videoId) {
        throw new Error('Invalid YouTube URL. Please check the URL format.');
      }

      // Fetch video title and author information
      const titleData = await fetchYouTubeTitle(videoId);

      // First, process the video to get basic info and create the project
      const response = await fetch(`${API_URL}/api/create_short_videos?video_id=${videoId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        }
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || `Server error: ${response.status}`);
      }

      const data = await response.json();
      
      // Create a specific clip with the exact time range
      const specificClip = {
        id: `specific_${Date.now()}`,
        title: `Specific Clip (${formatSecondsToTime(startSeconds)}-${formatSecondsToTime(endSeconds)})`,
        start_time: startSeconds,
        end_time: endSeconds,
        duration: duration,
        type: 'reel',
        clipType: 'specific', // Mark as specific clip
        project_id: videoId,
        clip_url: `${API_URL}/api/video_stream/${videoId}?start_time=${startSeconds}&end_time=${endSeconds}`,
        created_at: new Date().toISOString()
      };

      // Create a new project with just this specific clip
      const newProject = {
        id: `specific_${videoId}_${Date.now()}`, // Make ID unique with timestamp
        videoId: videoId, // Keep original video ID for reference
        title: titleData.title || data.video_title || 'Video',
        author: titleData.author || 'Unknown',
        clips: [specificClip],
        clipType: 'specific', // Mark the entire project as specific
        created_at: new Date().toISOString()
      };
      
      setCurrentProject(newProject);
      setClips([specificClip]);
      
      // Save to localStorage
      const existingProjects = JSON.parse(localStorage.getItem('fewfinder_projects') || '[]');
      // Remove any existing project with same videoId and clipType
      const updatedProjects = existingProjects.filter(p => 
        !(p.videoId === videoId && p.clipType === 'specific')
      );
      updatedProjects.push(newProject);
      localStorage.setItem('fewfinder_projects', JSON.stringify(updatedProjects));
      
      setVideoTitle(titleData.title || data.video_title || 'Video');
      setCurrentPage('clips');

    } catch (error) {
      console.error('Error processing specific clip:', error);
      setSpecificError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const processVideo = async () => {
    if (!youtubeUrl.trim()) {
      setError('Please enter a YouTube URL');
      return;
    }

    const videoId = extractYouTubeId(youtubeUrl);
    if (!videoId) {
      setError('Invalid YouTube URL. Please enter a valid URL.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      // Fetch video title
      const titleData = await fetchYouTubeTitle(videoId);
      setVideoTitle(titleData.title);

      // Use real backend API for video processing
      const response = await fetch(`${API_URL}/api/create_short_videos?video_id=${videoId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        }
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || `Server error: ${response.status}`);
      }

      const data = await response.json();
      
      if (data.success && data.clips && data.clips.length > 0) {
        // Add clip type metadata to each clip
        const clipsWithType = data.clips.map(clip => ({
          ...clip,
          clipType: 'auto'
        }));
        
        const project = {
          id: `auto_${videoId}_${Date.now()}`, // Make ID unique with timestamp
          videoId: videoId, // Keep original video ID for reference
          title: titleData.title,
          author: titleData.author,
          status: 'completed',
          clips: clipsWithType,
          clipType: 'auto', // Mark the entire project as auto-generated
          createdAt: Date.now()
        };
        
        setCurrentProject(project);
        setClips(clipsWithType);
        
        // Add project to projects array if it doesn't already exist
        setProjects(prevProjects => {
          // Check for existing project with same videoId and clipType to avoid duplicates
          const existingProjectIndex = prevProjects.findIndex(p => 
            p.videoId === project.videoId && p.clipType === project.clipType
          );
          if (existingProjectIndex >= 0) {
            // Update existing project
            const updatedProjects = [...prevProjects];
            updatedProjects[existingProjectIndex] = project;
            return updatedProjects;
          } else {
            // Add new project
            return [...prevProjects, project];
          }
        });
        
        setCurrentPage('clips');
      } else if (data.success && (!data.clips || data.clips.length === 0)) {
        throw new Error('No clips were generated. The video might be too short or have no transcript available.');
      } else {
        throw new Error(data.detail || 'Failed to create short videos');
      }

    } catch (err) {
      console.error('Error processing video:', err);
      setError(err.message || 'Failed to process video. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // 2. API Integration
  // Lines 5060-5080: Backend API calls for video processing
  const processVideoWithBackend = async (videoId, options = {}) => {
    try {
      const response = await fetch(`${API_URL}/api/process-video`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('authToken') || ''}`
        },
        body: JSON.stringify({
          video_id: videoId,
          processing_options: {
            clip_duration: options.clipDuration || 30,
            min_score_threshold: options.minScore || 0.7,
            target_clip_count: options.targetCount || 5,
            include_transcript: options.includeTranscript || true,
            language: options.language || 'en',
            ...options
          }
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      return {
        success: true,
        project_id: data.project_id,
        clips: data.clips,
        processing_time: data.processing_time,
        transcript: data.transcript
      };
    } catch (error) {
      console.error('Backend video processing error:', error);
      return {
        success: false,
        error: error.message
      };
    }
  };

  // Lines 5080-5100: YouTube API integration for channel connection
  const connectYouTubeChannel = async (channelId, apiKey) => {
    try {
      // First, validate the API key with YouTube Data API
      const validationResponse = await fetch(`https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics&id=${channelId}&key=${apiKey}`);
      
      if (!validationResponse.ok) {
        throw new Error('Invalid YouTube API key or channel ID');
      }

      const channelData = await validationResponse.json();
      
      if (!channelData.items || channelData.items.length === 0) {
        throw new Error('Channel not found');
      }

      const channel = channelData.items[0];
      
      // Store channel connection in backend
      const backendResponse = await fetch(`${API_URL}/api/connect-youtube`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('authToken') || ''}`
        },
        body: JSON.stringify({
          channel_id: channelId,
          api_key: apiKey,
          channel_info: {
            title: channel.snippet.title,
            description: channel.snippet.description,
            subscriber_count: channel.statistics.subscriberCount,
            video_count: channel.statistics.videoCount,
            view_count: channel.statistics.viewCount
          }
        })
      });

      if (!backendResponse.ok) {
        throw new Error('Failed to connect channel to backend');
      }

      const connectionData = await backendResponse.json();
      
      setYoutubeConnected(true);
      setYoutubeChannel({
        id: channelId,
        title: channel.snippet.title,
        subscriber_count: channel.statistics.subscriberCount,
        video_count: channel.statistics.videoCount,
        connection_id: connectionData.connection_id
      });

      return {
        success: true,
        channel: channel.snippet.title,
        connection_id: connectionData.connection_id
      };
    } catch (error) {
      console.error('YouTube channel connection error:', error);
      return {
        success: false,
        error: error.message
      };
    }
  };

  // Lines 5100-5120: Clip generation and download functionality
  const generateClip = async (clipData, format = 'mp4') => {
    try {
      const response = await fetch(`${API_URL}/api/generate-clip`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('authToken') || ''}`
        },
        body: JSON.stringify({
          project_id: currentProject?.id,
          clip_data: {
            start_time: clipData.start_time,
            end_time: clipData.end_time,
            title: clipData.title,
            transcript_segment: clipData.transcript_segment,
            format: format,
            resolution: '1080p',
            include_captions: true,
            custom_watermark: false
          }
        })
      });

      if (!response.ok) {
        throw new Error(`Clip generation failed: ${response.statusText}`);
      }

      const data = await response.json();
      return {
        success: true,
        clip_id: data.clip_id,
        download_url: data.download_url,
        processing_status: data.status
      };
    } catch (error) {
      console.error('Clip generation error:', error);
      return {
        success: false,
        error: error.message
      };
    }
  };

  const downloadClip = async (clipId, format = 'mp4') => {
    try {
      console.log('Downloading clip via API:', clipId);
      
      const response = await fetch(`${API_URL}/api/download-clip/${clipId}?format=${format}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('authToken') || ''}`,
          'Accept': 'video/mp4,video/*,*/*'
        }
      });

      if (!response.ok) {
        throw new Error(`Download failed: ${response.status} ${response.statusText}`);
      }

      // Check content type
      const contentType = response.headers.get('content-type');
      console.log('API Content-Type:', contentType);
      
      const blob = await response.blob();
      console.log('API Blob size:', blob.size, 'bytes');
      console.log('API Blob type:', blob.type);
      
      if (blob.size === 0) {
        throw new Error('Downloaded file is empty');
      }
      
      // Create proper video blob
      const videoBlob = new Blob([blob], { type: 'video/mp4' });
      
      const url = window.URL.createObjectURL(videoBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `clip_${clipId}.${format}`;
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      
      // Clean up after a short delay
      setTimeout(() => {
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      }, 100);

      return { success: true };
    } catch (error) {
      console.error('Download error:', error);
      return {
        success: false,
        error: error.message
      };
    }
  };

  // Download function with YouTube Shorts cropping and progress tracking
  const downloadClipDirect = async (clip, clipIndex = null) => {
    try {
      console.log('Starting download for clip:', clip);
      
      // Set up progress tracking
      setDownloadProgress({
        isActive: true,
        stage: 'Preparing download...',
        progress: 0,
        clipId: clipIndex
      });
      
      // Method 1: Try to download and crop to YouTube Shorts dimensions
      if (currentProject?.id) {
        console.log('🎬 Attempting YouTube Shorts crop download...');
        
        try {
          // Update progress
          setDownloadProgress(prev => ({
            ...prev,
            stage: 'Downloading video segment...',
            progress: 20
          }));
          
          const cropUrl = `${API_URL}/api/crop_video_shorts?video_id=${currentProject.videoId || currentProject.id}&start_time=${clip.start_time}&end_time=${clip.end_time}&title=${encodeURIComponent(clip.title || 'video_clip')}`;
          console.log('Crop URL:', cropUrl);
          
          // Update progress
          setDownloadProgress(prev => ({
            ...prev,
            stage: 'Analyzing video dimensions...',
            progress: 40
          }));
          
          const response = await fetch(cropUrl, {
            method: 'GET',
            headers: {
              'Accept': 'video/mp4,video/*,*/*'
            }
          });
          
          // Update progress
          setDownloadProgress(prev => ({
            ...prev,
            stage: 'Cropping to YouTube Shorts format...',
            progress: 60
          }));
          
          if (response.ok) {
            const contentType = response.headers.get('content-type');
            console.log('Content-Type:', contentType);
            
            if (contentType && contentType.includes('video')) {
              // Update progress
              setDownloadProgress(prev => ({
                ...prev,
                stage: 'Processing video file...',
                progress: 80
              }));
              
              const blob = await response.blob();
              console.log('Cropped video blob size:', blob.size, 'bytes');
              
              if (blob.size > 0) {
                // Update progress
                setDownloadProgress(prev => ({
                  ...prev,
                  stage: 'Finalizing download...',
                  progress: 90
                }));
                
                // Create download link for cropped video
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `${(clip.title || 'video_clip').replace(/[^a-zA-Z0-9\s]/g, '_').replace(/\s+/g, '_')}_shorts_${clip.start_time}-${clip.end_time}.mp4`;
                a.style.display = 'none';
                document.body.appendChild(a);
                a.click();
                
                // Clean up
                setTimeout(() => {
                  window.URL.revokeObjectURL(url);
                  document.body.removeChild(a);
                }, 100);
                
                // Complete progress
                setDownloadProgress(prev => ({
                  ...prev,
                  stage: 'Download complete!',
                  progress: 100
                }));
                
                // Reset progress after a delay
                setTimeout(() => {
                  setDownloadProgress({
                    isActive: false,
                    stage: '',
                    progress: 0,
                    clipId: null
                  });
                }, 2000);
                
                console.log('✅ YouTube Shorts crop download successful');
                return { success: true };
              }
            }
          } else {
            const errorText = await response.text();
            console.error('Crop API error:', response.status, errorText);
            throw new Error(`Crop failed: ${response.status} - ${errorText}`);
          }
        } catch (cropError) {
          console.warn('YouTube Shorts crop failed, trying fallback:', cropError.message);
          // Reset progress on error
          setDownloadProgress({
            isActive: false,
            stage: '',
            progress: 0,
            clipId: null
          });
        }
      }
      
      // Method 2: Fallback - try original video download
      if (currentProject?.id) {
        const videoUrl = `${API_URL}/api/video_stream/${currentProject.videoId || currentProject.id}?start_time=${clip.start_time}&end_time=${clip.end_time}`;
        console.log('Attempting fallback download from:', videoUrl);
        
        try {
          // First, check if the video is ready
          const statusResponse = await fetch(videoUrl, { method: 'HEAD' });
          console.log('Status check response:', statusResponse.status);
          
          if (statusResponse.status === 200) {
            // Video is ready, download it
          const response = await fetch(videoUrl, {
              method: 'GET',
            headers: {
                'Accept': 'video/mp4,video/*,*/*'
            }
          });
          
          if (response.ok) {
              const contentType = response.headers.get('content-type');
              console.log('Content-Type:', contentType);
              
              if (contentType && contentType.includes('video')) {
            const blob = await response.blob();
                console.log('Blob size:', blob.size, 'bytes');
            
            if (blob.size > 0) {
              // Create download link
                  const url = window.URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
                  a.download = `${(clip.title || 'video_clip').replace(/[^a-zA-Z0-9\s]/g, '_').replace(/\s+/g, '_')}_${clip.start_time}-${clip.end_time}.mp4`;
              a.style.display = 'none';
              document.body.appendChild(a);
              a.click();
              
              // Clean up
              setTimeout(() => {
                window.URL.revokeObjectURL(url);
                document.body.removeChild(a);
              }, 100);
              
                  console.log('Download successful (fallback)');
              return { success: true };
            }
              }
            }
          } else if (statusResponse.status === 202) {
            // Video is still being processed
            throw new Error('Video is still being processed. Please wait a moment and try again.');
          }
        } catch (fetchError) {
          console.warn('Direct download failed:', fetchError.message);
        }
      }
      
      // Method 3: Last resort - try clip_url
      if (clip.clip_url) {
        console.log('Trying fallback download from clip_url:', clip.clip_url);
        
        try {
          const response = await fetch(clip.clip_url);
          if (response.ok) {
            const blob = await response.blob();
            if (blob.size > 0) {
              const url = window.URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `${(clip.title || 'video_clip').replace(/[^a-zA-Z0-9\s]/g, '_').replace(/\s+/g, '_')}_${clip.start_time}-${clip.end_time}.mp4`;
              a.style.display = 'none';
              document.body.appendChild(a);
              a.click();
              
              setTimeout(() => {
                window.URL.revokeObjectURL(url);
                document.body.removeChild(a);
              }, 100);
              
              return { success: true };
            }
          }
        } catch (fallbackError) {
          console.warn('Fallback download failed:', fallbackError.message);
        }
      }
      
      // Method 4: Last resort - open in new tab for manual download
      if (currentProject?.id) {
        const videoUrl = `${API_URL}/api/video_stream/${currentProject.videoId || currentProject.id}?start_time=${clip.start_time}&end_time=${clip.end_time}`;
          window.open(videoUrl, '_blank');
        return { 
          success: true, 
          message: 'Opened video in new tab for manual download' 
        };
      }
      
      throw new Error('No download method available for this clip');
      
    } catch (error) {
      console.error('Download error:', error);
      return {
        success: false,
        error: error.message
      };
    }
  };

  const batchProcessClips = async (clipList, options = {}) => {
    try {
      const response = await fetch(`${API_URL}/api/batch-process-clips`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('authToken') || ''}`
        },
        body: JSON.stringify({
          project_id: currentProject?.id,
          clips: clipList,
          processing_options: {
            parallel_processing: options.parallel || true,
            quality_preset: options.quality || 'high',
            output_formats: options.formats || ['mp4', 'mov'],
            include_metadata: options.metadata || true,
            ...options
          }
        })
      });

      if (!response.ok) {
        throw new Error(`Batch processing failed: ${response.statusText}`);
      }

      const data = await response.json();
      return {
        success: true,
        batch_id: data.batch_id,
        total_clips: data.total_clips,
        estimated_time: data.estimated_time,
        progress_url: data.progress_url
      };
    } catch (error) {
      console.error('Batch processing error:', error);
      return {
        success: false,
        error: error.message
      };
    }
  };

  // Handler for YouTube API connection
  const handleYouTubeAPIConnection = async () => {
    if (!youtubeChannelId || !youtubeApiKey) {
      setError('Please provide both Channel ID and API Key');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const result = await connectYouTubeChannel(youtubeChannelId, youtubeApiKey);
      
      if (result.success) {
        setShowModal(false);
        // Clear sensitive data
        setYoutubeApiKey('');
        setYoutubeChannelId('');
      } else {
        setError(result.error);
      }
    } catch (error) {
      setError('Failed to connect YouTube channel: ' + error.message);
    } finally {
      setLoading(false);
    }
  };



  const showClips = () => {
    setCurrentPage('clips');
  };

  const connectYouTube = async () => {
    setLoading(true);
    // Simulate YouTube connection
    setTimeout(() => {
      setYoutubeConnected(true);
      setYoutubeChannel({
        title: "My YouTube Channel",
        subscriber_count: "1.2K"
      });
      setShowModal(false);
      setLoading(false);
    }, 2000);
  };

  const closeModal = () => {
    setShowModal(false);
  };

  // Debug function to clear localStorage
  const clearLocalStorage = () => {
    localStorage.removeItem('fewfinder_projects');
    localStorage.removeItem('fewfinder_current_project');
    console.log('LocalStorage cleared');
  };

  // Expose debug function globally for testing
  useEffect(() => {
    window.clearFewfinderStorage = clearLocalStorage;
  }, []);

  return (
    <div style={{ 
      minHeight: '100vh', 
      background: 'linear-gradient(135deg, #0f1419 0%, #1a2332 100%)', 
      color: '#fff', 
      display: 'flex', 
      flexDirection: 'column', 
      alignItems: 'center', 
      justifyContent: 'flex-start', 
      paddingTop: 60, 
      position: 'relative' 
    }}>
      {/* Header */}
      <div style={{ 
        position: 'absolute', 
        top: 12, 
        left: 23, 
        textAlign: 'left', 
        zIndex: 11,
        cursor: 'pointer',
        transition: 'transform 0.2s ease'
      }}
      onClick={() => currentPage !== 'upload' ? setCurrentPage('upload') : onBack()}
      onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.05)'}
      onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
      >
        <div style={{ 
          fontSize: 28, 
          fontWeight: 800, 
          color: '#f39c12',
          textTransform: 'uppercase', 
          letterSpacing: -1,
          marginBottom: '4px'
        }}>
          Video AI
        </div>
        <div style={{ 
          fontSize: 14, 
          color: '#a0aec0', 
          fontStyle: 'italic', 
          fontWeight: 600, 
          fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif", 
          letterSpacing: 0, 
          textTransform: 'uppercase',
          whiteSpace: 'nowrap'
        }}>
          by Formatt77
        </div>
        
      </div>

      {/* Back to Home Button */}
            <button
        onClick={() => onBack()}
        style={{ 
          position: 'absolute',
          top: 20,
          right: 40,
          padding: '10px 24px', 
          fontSize: 16, 
          fontWeight: 700, 
          background: '#f39c12', 
          color: '#fff', 
          border: 'none', 
          borderRadius: 8, 
          cursor: 'pointer', 
          zIndex: 10, 
          boxShadow: '0 4px 20px rgba(243, 156, 18, 0.3)',
          transition: 'transform 0.2s'
        }}
        onMouseEnter={(e) => e.target.style.transform = 'translateY(-2px)'}
        onMouseLeave={(e) => e.target.style.transform = 'translateY(0)'}
      >
        Back to Home
      </button>

      {/* Main Content */}
      <div style={{ 
        maxWidth: 1400, 
        width: '100%',
        padding: '0 40px'
      }}>
        {/* Upload Page */}
        {currentPage === 'upload' && (
          <div>
            <div style={{ textAlign: 'center', padding: '20px 20px' }}>
              <h1 style={{
                fontSize: '48px',
                fontWeight: '700',
                marginBottom: '20px',
                color: '#f39c12'
              }}>
                URL To Short Videos
              </h1>
              
              {/* Mode Toggle Buttons */}
              <div style={{
                display: 'flex',
                gap: '10px',
                marginBottom: '30px',
                justifyContent: 'center'
              }}>
                <button
                  onClick={() => setClipMode('auto')}
                  style={{
                    padding: '12px 24px',
                    borderRadius: '8px',
                    border: '2px solid',
                    borderColor: clipMode === 'auto' ? '#f39c12' : '#333',
                    background: clipMode === 'auto' ? '#f39c12' : 'transparent',
                    color: clipMode === 'auto' ? '#000' : '#fff',
                    fontWeight: '600',
                    cursor: 'pointer',
                    transition: 'all 0.3s'
                  }}
                >
                  Auto
                </button>
                <button
                  onClick={() => setClipMode('specific')}
                  style={{
                    padding: '12px 24px',
                    borderRadius: '8px',
                    border: '2px solid',
                    borderColor: clipMode === 'specific' ? '#f39c12' : '#333',
                    background: clipMode === 'specific' ? '#f39c12' : 'transparent',
                    color: clipMode === 'specific' ? '#000' : '#fff',
                    fontWeight: '600',
                    cursor: 'pointer',
                    transition: 'all 0.3s'
                  }}
                >
                  Specific
                </button>
              </div>
              
              
              <div style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '20px',
                maxWidth: '500px',
                margin: '0 auto'
              }}>
                {clipMode === 'auto' ? (
                  // Auto mode - original input
                  <input 
                    type="text" 
                    placeholder="Drop a YouTube link"
                    value={youtubeUrl}
                    onChange={(e) => {
                      setYoutubeUrl(e.target.value);
                      if (error) setError(''); // Clear error when user starts typing
                    }}
                    onKeyPress={handleKeyPress}
                    style={{
                      background: '#1a1a1a',
                      border: '2px solid #333',
                      borderRadius: '12px',
                      padding: '16px 20px',
                      color: '#ffffff',
                      fontSize: '16px',
                      width: '100%',
                      transition: 'border-color 0.3s'
                    }}
                  />
                ) : (
                  // Specific mode - URL and time inputs
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                    <input 
                      type="text" 
                      placeholder="Drop a YouTube link"
                      value={specificUrl}
                      onChange={(e) => {
                        setSpecificUrl(e.target.value);
                        if (specificError) setSpecificError('');
                      }}
                      style={{
                        background: '#1a1a1a',
                        border: '2px solid #333',
                        borderRadius: '12px',
                        padding: '16px 20px',
                        color: '#ffffff',
                        fontSize: '16px',
                        width: '100%',
                        transition: 'border-color 0.3s'
                      }}
                    />
                    
                    <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
                        <label style={{ color: '#fff', fontSize: '14px', marginBottom: '5px', fontWeight: '500' }}>
                          Start Time
                        </label>
                        <input 
                          type="text" 
                          placeholder="5:00"
                          value={startTime}
                          onChange={(e) => {
                            setStartTime(e.target.value);
                            if (specificError) setSpecificError('');
                          }}
                          style={{
                            background: '#1a1a1a',
                            border: '2px solid #333',
                            borderRadius: '8px',
                            padding: '12px 16px',
                            color: '#ffffff',
                            fontSize: '14px',
                            width: '100%',
                            transition: 'border-color 0.3s'
                          }}
                        />
                      </div>
                      
                      <div style={{ color: '#fff', fontSize: '18px', fontWeight: 'bold' }}>to</div>
                      
                      <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
                        <label style={{ color: '#fff', fontSize: '14px', marginBottom: '5px', fontWeight: '500' }}>
                          End Time
                        </label>
                        <input 
                          type="text" 
                          placeholder="5:45"
                          value={endTime}
                          onChange={(e) => {
                            setEndTime(e.target.value);
                            if (specificError) setSpecificError('');
                          }}
                          style={{
                            background: '#1a1a1a',
                            border: '2px solid #333',
                            borderRadius: '8px',
                            padding: '12px 16px',
                            color: '#ffffff',
                            fontSize: '14px',
                            width: '100%',
                            transition: 'border-color 0.3s'
                          }}
                        />
                      </div>
                    </div>
                    
                    <div style={{ 
                      fontSize: '12px', 
                      color: '#888', 
                      textAlign: 'center',
                      marginTop: '5px'
                    }}>
                      Format: MM:SS or HH:MM:SS (Max 45 seconds)
                    </div>
                  </div>
                )}
                
                <div style={{ 
                  display: 'flex', 
                  flexDirection: 'column',
                  gap: '15px', 
                  marginTop: '20px',
                  alignItems: 'center'
                }}>
                  <button 
                    onClick={clipMode === 'auto' ? processVideo : processSpecificClip}
                    disabled={loading}
                    style={{
                      background: loading ? '#666' : '#ffffff',
                      color: '#000000',
                      fontWeight: '600',
                      fontSize: '16px',
                      padding: '18px 40px',
                      border: 'none',
                      borderRadius: '12px',
                      cursor: loading ? 'not-allowed' : 'pointer',
                      transition: 'all 0.3s'
                    }}
                  >
                    {loading ? (
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <div style={{ 
                          width: '16px', 
                          height: '16px', 
                          border: '2px solid #000', 
                          borderTop: '2px solid transparent', 
                          borderRadius: '50%', 
                          animation: 'spin 1s linear infinite' 
                        }}></div>
                      </div>
                    ) : (clipMode === 'auto' ? 'Get clips' : 'Generate specific clip')}
                  </button>
                  
          </div>

                {(error || specificError) && (
                  <div style={{
                    marginTop: '20px',
                    padding: '16px',
                    background: 'rgba(255, 107, 53, 0.1)',
                    border: '1px solid #ff6b35',
                    borderRadius: '8px',
                    color: '#ff6b35',
                    fontSize: '14px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px'
                  }}>
                    <span style={{ fontSize: '16px' }}>⚠️</span>
            <div>
                      <strong>Error:</strong> {error || specificError}
                      <br />
                      <small style={{ opacity: 0.8 }}>
                        {clipMode === 'auto' 
                          ? 'Make sure the YouTube URL is valid and the video has captions/transcript available.'
                          : 'Make sure the YouTube URL is valid and the time format is correct (MM:SS or HH:MM:SS).'
                        }
                      </small>
                    </div>
                  </div>
                )}
                
                {youtubeConnected && (
                  <div style={{
                    marginTop: '20px',
                    padding: '12px',
                    background: 'rgba(76, 222, 128, 0.1)',
                    border: '1px solid #4ade80',
                    borderRadius: '8px',
                    color: '#4ade80',
                    fontSize: '14px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px'
                  }}>
                    <span>✅</span>
                    Connected to YouTube: {youtubeChannel.title} ({youtubeChannel.subscriber_count} subscribers)
                  </div>
                )}
              </div>
            </div>

            {/* Projects Section */}
            <div style={{ marginTop: '20px', padding: '0 20px' }}>
              {loading && (
                <div style={{
                  textAlign: 'center',
                  padding: '40px',
                  background: 'rgba(255, 255, 255, 0.05)',
                  borderRadius: '12px',
                  marginBottom: '20px'
                }}>
                  <div style={{ fontSize: '24px', marginBottom: '16px' }}>🎬</div>
                  <h3 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '8px', color: '#fff' }}>
                    Processing Video...
                  </h3>
                  <p style={{ color: '#b0aecd', fontSize: '14px' }}>
                    🤖 AI is analyzing transcript and selecting the best 30-45 second clips
                  </p>
                </div>
              )}
              
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: '30px',
                borderBottom: '1px solid #333'
              }}>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '20px'
              }}>
                <div style={{
                  padding: '12px 0',
                  fontSize: '16px',
                  cursor: 'pointer',
                  color: '#ffffff',
                  borderBottom: '2px solid #ff6b35'
                }}>
                    All projects ({(() => {
                      const filteredProjects = projects.filter(project => {
                        // Filter by clip type
                        if (projectFilter !== 'all' && project.clipType !== projectFilter) return false;
                        // Exclude current project to avoid duplication
                        if (currentProject && project.videoId === currentProject.videoId && project.clipType === currentProject.clipType) return false;
                        return true;
                      });
                      
                      // Add current project if it matches the filter and isn't already in projects
                      const currentProjectMatches = currentProject && (projectFilter === 'all' || currentProject.clipType === projectFilter);
                      const currentProjectInProjects = currentProject && projects.some(p => p.videoId === currentProject.videoId && p.clipType === currentProject.clipType);
                      
                      return filteredProjects.length + (currentProjectMatches && !currentProjectInProjects ? 1 : 0);
                    })()})
                  </div>
                  
                  {/* Filter buttons */}
                  <div style={{
                    display: 'flex',
                    gap: '8px'
                  }}>
                    <button
                      onClick={() => setProjectFilter('auto')}
                      style={{
                        padding: '6px 12px',
                        borderRadius: '6px',
                        border: '1px solid',
                        borderColor: projectFilter === 'auto' ? '#f39c12' : '#333',
                        background: projectFilter === 'auto' ? '#f39c12' : 'transparent',
                        color: projectFilter === 'auto' ? '#000' : '#fff',
                        fontSize: '12px',
                        cursor: 'pointer',
                        transition: 'all 0.3s'
                      }}
                    >
                      Auto
                    </button>
                    <button
                      onClick={() => setProjectFilter('specific')}
                      style={{
                        padding: '6px 12px',
                        borderRadius: '6px',
                        border: '1px solid',
                        borderColor: projectFilter === 'specific' ? '#f39c12' : '#333',
                        background: projectFilter === 'specific' ? '#f39c12' : 'transparent',
                        color: projectFilter === 'specific' ? '#000' : '#fff',
                        fontSize: '12px',
                        cursor: 'pointer',
                        transition: 'all 0.3s'
                      }}
                    >
                      Specific
                    </button>
                    <button
                      onClick={() => setProjectFilter('all')}
                      style={{
                        padding: '6px 12px',
                        borderRadius: '6px',
                        border: '1px solid',
                        borderColor: projectFilter === 'all' ? '#f39c12' : '#333',
                        background: projectFilter === 'all' ? '#f39c12' : 'transparent',
                        color: projectFilter === 'all' ? '#000' : '#fff',
                        fontSize: '12px',
                        cursor: 'pointer',
                        transition: 'all 0.3s'
                      }}
                    >
                      All
                    </button>
                  </div>
                </div>
                {projects.length > 0 && (
                  <button
                    onClick={() => {
                      if (confirm('Are you sure you want to clear all projects? This action cannot be undone.')) {
                        setProjects([]);
                        setCurrentProject(null);
                        setClips([]);
                        localStorage.removeItem('fewfinder_projects');
                        localStorage.removeItem('fewfinder_current_project');
                      }
                    }}
                    style={{
                      background: '#ff4444',
                      color: 'white',
                      border: 'none',
                      padding: '8px 16px',
                      borderRadius: '6px',
                      fontSize: '14px',
                      cursor: 'pointer',
                      transition: 'all 0.3s'
                    }}
                    onMouseEnter={(e) => e.target.style.background = '#cc3333'}
                    onMouseLeave={(e) => e.target.style.background = '#ff4444'}
                  >
                    Clear All
                  </button>
                )}
              </div>

              <div 
                style={{
                  display: 'flex',
                  gap: '20px',
                  overflowX: 'auto',
                  paddingBottom: '10px',
                  margin: '0',
                  scrollbarWidth: 'thin',
                  scrollbarColor: '#f39c12 #2a2a2a'
                }}
                className="horizontal-scroll"
              >
                {loading && (
                  <div style={{
                    background: '#1a1a1a',
                    border: '1px solid #333',
                    borderRadius: '12px',
                    overflow: 'hidden',
                    padding: '16px',
                    width: '280px',
                    height: '280px',
                    flexShrink: 0,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center'
                  }}>
                    <div style={{ fontSize: '16px', fontWeight: '600', marginBottom: '8px', color: '#ffffff' }}>
                      Processing Video...
                    </div>
                    {videoTitle && (
                      <div style={{ fontSize: '14px', color: '#a0aec0', marginBottom: '8px' }}>
                        {videoTitle}
                      </div>
                    )}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px', color: '#ff6b35' }}>
                      <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#ff6b35', animation: 'pulse 1s infinite' }}></div>
                      🤖 AI is creating the best short video clips...
                    </div>
                  </div>
                )}
                
                {currentProject && !loading && (() => {
                  const shouldShow = projectFilter === 'all' || currentProject.clipType === projectFilter;
                  console.log('Current project filter check:', {
                    title: currentProject.title,
                    clipType: currentProject.clipType,
                    projectFilter,
                    shouldShow
                  });
                  return shouldShow;
                })() && (
                  <div 
                    onClick={() => setCurrentPage('clips')}
                    style={{
                      background: '#1a1a1a',
                      border: '1px solid #333',
                      borderRadius: '12px',
                      overflow: 'hidden',
                      cursor: 'pointer',
                      transition: 'all 0.3s',
                      width: '280px',
                      height: '280px',
                      flexShrink: 0,
                      display: 'flex',
                      flexDirection: 'column'
                    }}
                  >
                    <div style={{
                      width: '100%',
                      height: '120px',
                      background: 'linear-gradient(135deg, #ff4444, #ffaa44)',
                      position: 'relative',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexDirection: 'column',
                      gap: '8px',
                      flexShrink: 0
                    }}>
                      
                      {/* Delete button for current project */}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          if (confirm('Are you sure you want to delete this project?')) {
                            console.log('Deleting current project:', currentProject.id);
                            setProjects(prevProjects => {
                              const filtered = prevProjects.filter(p => p.id !== currentProject.id);
                              console.log('Projects after deletion:', filtered);
                              return filtered;
                            });
                            setCurrentProject(null);
                            setClips([]);
                            localStorage.removeItem('fewfinder_current_project');
                            console.log('Cleared current project from localStorage');
                          }
                        }}
                        style={{
                          position: 'absolute',
                          top: '8px',
                          right: '8px',
                          background: 'rgba(0,0,0,0.7)',
                          border: 'none',
                          color: '#ff4444',
                          borderRadius: '50%',
                          width: '24px',
                          height: '24px',
                          cursor: 'pointer',
                          fontSize: '12px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          transition: 'all 0.2s'
                        }}
                        onMouseEnter={(e) => {
                          e.target.style.background = 'rgba(0,0,0,0.9)';
                          e.target.style.transform = 'scale(1.1)';
                        }}
                        onMouseLeave={(e) => {
                          e.target.style.background = 'rgba(0,0,0,0.7)';
                          e.target.style.transform = 'scale(1)';
                        }}
                        title="Delete Project"
                      >
                        ×
                      </button>
                    </div>
                    <div style={{ 
                      padding: '16px', 
                      flex: 1, 
                      display: 'flex', 
                      flexDirection: 'column', 
                      justifyContent: 'space-between' 
                    }}>
                      <div>
                        <div style={{ fontSize: '16px', fontWeight: '600', marginBottom: '4px', color: '#ffffff', lineHeight: '1.3' }}>
                          {currentProject.title.length > 40 ? currentProject.title.substring(0, 40) + '...' : currentProject.title}
                        </div>
                        <div style={{ fontSize: '14px', color: '#a0aec0', marginBottom: '8px' }}>
                          by {currentProject.author || 'Unknown'}
                        </div>
                      </div>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px', color: '#4ade80', marginBottom: '8px' }}>
                          <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#4ade80' }}></div>
                          {currentProject.clips.length} clips ready
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Display all saved projects */}
                {projects.length > 0 && projects
                  .filter(project => {
                    // Debug logging
                    console.log('Filtering project:', {
                      title: project.title,
                      clipType: project.clipType,
                      projectFilter,
                      shouldShow: projectFilter === 'all' || project.clipType === projectFilter
                    });
                    
                    // Filter by clip type - be strict about this
                    if (projectFilter !== 'all' && project.clipType !== projectFilter) {
                      console.log('Filtered out:', project.title, 'because clipType', project.clipType, '!=', projectFilter);
                      return false;
                    }
                    
                    // Exclude current project to avoid duplication
                    if (currentProject && project.videoId === currentProject.videoId && project.clipType === currentProject.clipType) {
                      console.log('Filtered out current project:', project.title);
                      return false;
                    }
                    
                    console.log('Including project:', project.title, 'clipType:', project.clipType);
                    return true;
                  })
                  .map((project, index) => (
                  <div 
                    key={`${project.id}-${index}`}
                    onClick={() => {
                      setCurrentProject(project);
                      setClips(project.clips);
                      setCurrentPage('clips');
                    }}
                    style={{
                      background: '#1a1a1a',
                      border: '1px solid #333',
                      borderRadius: '12px',
                      overflow: 'hidden',
                      cursor: 'pointer',
                      transition: 'all 0.3s',
                      position: 'relative',
                      width: '280px',
                      height: '280px',
                      flexShrink: 0,
                      display: 'flex',
                      flexDirection: 'column'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = 'translateY(-2px)';
                      e.currentTarget.style.boxShadow = '0 8px 25px rgba(0,0,0,0.3)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = 'translateY(0)';
                      e.currentTarget.style.boxShadow = 'none';
                    }}
                  >
                    <div style={{
                      width: '100%',
                      height: '120px',
                      background: 'linear-gradient(135deg, #ff4444, #ffaa44)',
                      position: 'relative',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexDirection: 'column',
                      gap: '8px',
                      flexShrink: 0
                    }}>
                      
                      {/* Delete button */}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          if (confirm('Are you sure you want to delete this project?')) {
                            console.log('Deleting project:', project.id);
                            setProjects(prevProjects => {
                              const filtered = prevProjects.filter(p => p.id !== project.id);
                              console.log('Projects after deletion:', filtered);
                              return filtered;
                            });
                            if (currentProject && currentProject.id === project.id) {
                              setCurrentProject(null);
                              setClips([]);
                              localStorage.removeItem('fewfinder_current_project');
                              console.log('Cleared current project from localStorage');
                            }
                          }
                        }}
                        style={{
                          position: 'absolute',
                          top: '8px',
                          right: '8px',
                          background: 'rgba(0,0,0,0.7)',
                          border: 'none',
                          color: '#ff4444',
                          borderRadius: '50%',
                          width: '24px',
                          height: '24px',
                          cursor: 'pointer',
                          fontSize: '12px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          transition: 'all 0.2s'
                        }}
                        onMouseEnter={(e) => {
                          e.target.style.background = 'rgba(0,0,0,0.9)';
                          e.target.style.transform = 'scale(1.1)';
                        }}
                        onMouseLeave={(e) => {
                          e.target.style.background = 'rgba(0,0,0,0.7)';
                          e.target.style.transform = 'scale(1)';
                        }}
                        title="Delete Project"
                      >
                        ×
                      </button>
                    </div>
                    <div style={{ 
                      padding: '16px', 
                      flex: 1, 
                      display: 'flex', 
                      flexDirection: 'column', 
                      justifyContent: 'space-between' 
                    }}>
                      <div>
                        <div style={{ fontSize: '16px', fontWeight: '600', marginBottom: '4px', color: '#ffffff', lineHeight: '1.3' }}>
                          {project.title.length > 40 ? project.title.substring(0, 40) + '...' : project.title}
                        </div>
                        <div style={{ fontSize: '14px', color: '#a0a0a0', marginBottom: '8px' }}>
                          by {project.author || 'Unknown'}
                        </div>
                      </div>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px', color: '#4ade80', marginBottom: '8px' }}>
                          <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#4ade80' }}></div>
                          {project.clips.length} clips ready
                        </div>
                        <div style={{ fontSize: '12px', color: '#666' }}>
                          Created: {new Date(project.createdAt || Date.now()).toLocaleDateString()}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
                

                    </div>
            </div>
          </div>
        )}

        {/* Clips Page */}
        {currentPage === 'clips' && (
            <div>
            <div style={{
              marginBottom: '30px',
              textAlign: 'center'
            }}>
              <div>
                <div style={{ fontSize: '24px', fontWeight: '600' }}>
                  {currentProject ? currentProject.title : 'No Project Selected'}
                </div>
                <div style={{ color: '#888', fontSize: '14px', marginTop: '4px' }}>
                  {currentProject && currentProject.author && `by ${currentProject.author} • `}Original clips ({clips.length})
                </div>
              </div>
            </div>

            {/* Error handling for missing project or clips */}
            {!currentProject && (
              <div style={{
                textAlign: 'center',
                padding: '40px',
                color: '#888'
              }}>
                <div style={{ fontSize: '18px', marginBottom: '10px' }}>⚠️ No Project Selected</div>
                <div style={{ fontSize: '14px' }}>Please go back and select a project first.</div>
              </div>
            )}

            {currentProject && (!clips || clips.length === 0) && (
              <div style={{
                textAlign: 'center',
                padding: '40px',
                color: '#888'
              }}>
                <div style={{ fontSize: '18px', marginBottom: '10px' }}>📁 No Clips Available</div>
                <div style={{ fontSize: '14px' }}>This project doesn't have any clips yet.</div>
              </div>
            )}

             {currentProject && clips && clips.length > 0 && (
             <div style={{
                 display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, 150px)',
                  gap: '20px',
                  justifyContent: 'center'
             }}>
               {console.log('🎬 Rendering clips:', clips.length, 'clips')}
               {clips.map((clip, index) => (
                <div key={index} style={{
                  background: '#1a1a1a',
                  border: '1px solid #333',
                  borderRadius: '12px',
                  overflow: 'hidden',
                  cursor: 'pointer',
                  transition: 'all 0.3s',
                  position: 'relative'
                }}>
                  <div style={{
                    width: '100%',
                    height: 'calc(150px * 16/9 - 30px)',
                    background: '#333',
                    position: 'relative',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    border: '4px solid #000000'
                  }}>
                    <div style={{
                      position: 'absolute',
                      top: '5px',
                      left: '5px',
                      background: 'rgba(0,0,0,0.8)',
                      color: 'white',
                      padding: '2px 5px',
                      borderRadius: '2px',
                      fontSize: '8px',
                      zIndex: 10
                    }}>
                      {clip.duration}
                    </div>
                    
                    {/* Video Player */}
                    <div style={{ width: '100%', height: '100%', position: 'relative' }}>
                      {console.log('🎬 Clip data:', clip)}
                      {console.log('🔗 Clip URL:', clip.clip_url)}
                      {console.log('📹 Project ID:', currentProject?.id)}
                      {console.log('⏰ Start time:', clip.start_time, 'End time:', clip.end_time)}
                      {clip.clip_url ? (
                        <>
                        <VideoPlayer
                          videoId={currentProject?.id}
                          startTime={clip.start_time}
                          endTime={clip.end_time}
                          title={clip.title}
                          clipUrl={clip.clip_url}
                          style={{ width: '100%', height: '100%' }}
                          isReady={true}
                            enableFaceTracking={faceTrackingEnabled}
                            onFacePositionChange={(position) => {
                              // Face position is now handled by VideoPlayer component
                              console.log('🎯 Face position received:', position);
                            }}
                          />
                          

                        </>
                      ) : (
                        <div style={{ 
                          display: 'flex', 
                          alignItems: 'center', 
                          justifyContent: 'center',
                          color: '#888',
                          fontSize: '14px'
                        }}>
                          No video available
                        </div>
                      )}
                    </div>
                  </div>
                   <div style={{ padding: '8px' }}>
                    <div style={{ display: 'flex', gap: '8px', marginLeft: '25px' }}>
                    <button
                        onClick={async () => {
                          try {
                            setLoading(true);
                            setError('');
                            
                            const result = await downloadClipDirect(clip, index);
                            if (result.success) {
                              if (result.message) {
                                // Show message for manual download
                                setError(result.message);
                                setTimeout(() => setError(''), 3000);
                              } else {
                                // Success - no popup message
                                console.log('Clip downloaded successfully');
                              }
                            } else {
                              setError('Download failed: ' + result.error);
                            }
                          } catch (error) {
                            setError('Download error: ' + error.message);
                          } finally {
                            setLoading(false);
                          }
                        }}
                        disabled={loading || downloadProgress.isActive}
                        style={{
                          background: (loading || downloadProgress.isActive) ? '#666' : '#f39c12',
                          border: 'none',
                          borderRadius: '6px',
                          padding: '6px 12px',
                          color: 'white',
                          fontSize: '12px',
                          fontWeight: '600',
                          cursor: (loading || downloadProgress.isActive) ? 'not-allowed' : 'pointer',
                          transition: 'all 0.3s',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px',
                          opacity: (loading || downloadProgress.isActive) ? 0.7 : 1
                        }}
                        onMouseEnter={(e) => {
                          if (!loading && !downloadProgress.isActive) {
                          e.target.style.background = '#e67e22';
                          e.target.style.transform = 'scale(1.05)';
                          }
                        }}
                        onMouseLeave={(e) => {
                          if (!loading && !downloadProgress.isActive) {
                          e.target.style.background = '#f39c12';
                          e.target.style.transform = 'scale(1)';
                          }
                        }}
                      >
                        {downloadProgress.isActive ? '⏳ Processing...' : 
                         loading ? '⏳ Cropping...' : 'Download'}
                      </button>
                </div>
                  </div>
                </div>
              ))}
            </div>
            )}
            
            {/* Download Progress Bar */}
            {downloadProgress.isActive && (
              <div style={{
                position: 'fixed',
                top: '20px',
                right: '20px',
                background: '#1a1a1a',
                color: 'white',
                padding: '20px',
                borderRadius: '12px',
                fontSize: '14px',
                fontWeight: '500',
                boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4)',
                zIndex: 1002,
                minWidth: '320px',
                border: '1px solid #333'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
                  <div style={{
                    width: '20px',
                    height: '20px',
                    border: '2px solid #f39c12',
                    borderTop: '2px solid transparent',
                    borderRadius: '50%',
                    animation: 'spin 1s linear infinite'
                  }}></div>
                  <span style={{ fontSize: '16px', fontWeight: '600' }}>Processing Video</span>
                </div>
                
                <div style={{ marginBottom: '8px' }}>
                  <span style={{ color: '#b0b0b0' }}>{downloadProgress.stage}</span>
                </div>
                
                {/* Progress Bar */}
                <div style={{
                  width: '100%',
                  height: '8px',
                  background: '#333',
                  borderRadius: '4px',
                  overflow: 'hidden',
                  marginBottom: '8px'
                }}>
                  <div style={{
                    width: `${downloadProgress.progress}%`,
                    height: '100%',
                    background: 'linear-gradient(90deg, #f39c12, #e67e22)',
                    borderRadius: '4px',
                    transition: 'width 0.3s ease',
                    boxShadow: '0 0 10px rgba(243, 156, 18, 0.5)'
                  }}></div>
                </div>
                
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ color: '#888', fontSize: '12px' }}>
                    {downloadProgress.progress}% complete
                  </span>
                  <button
                    onClick={() => setDownloadProgress({
                      isActive: false,
                      stage: '',
                      progress: 0,
                      clipId: null
                    })}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#888',
                      fontSize: '16px',
                      cursor: 'pointer',
                      padding: '4px'
                    }}
                    title="Cancel"
                  >
                    ×
                  </button>
                </div>
            </div>
            )}
            
            {/* Error/Success Display */}
            {error && (
              <div style={{
                position: 'fixed',
                top: downloadProgress.isActive ? '120px' : '20px',
                right: '20px',
                background: error.startsWith('✅') ? '#27ae60' : 
                           error.includes('Opened video') ? '#f39c12' : 
                           error.includes('Cropping') ? '#3498db' : '#e74c3c',
                color: 'white',
                padding: '12px 20px',
                borderRadius: '8px',
                fontSize: '14px',
                fontWeight: '500',
                boxShadow: error.startsWith('✅') ? '0 4px 20px rgba(39, 174, 96, 0.3)' : 
                          error.includes('Opened video') ? '0 4px 20px rgba(243, 156, 18, 0.3)' : 
                          error.includes('Cropping') ? '0 4px 20px rgba(52, 152, 219, 0.3)' : 
                          '0 4px 20px rgba(231, 76, 60, 0.3)',
                zIndex: 1001,
                maxWidth: '300px',
                wordWrap: 'break-word'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span>{error.startsWith('✅') ? '✅' : 
                         error.includes('Opened video') ? '🔗' : 
                         error.includes('Cropping') ? '🎬' : '⚠️'}</span>
                  <span>{error}</span>
                  <button
                    onClick={() => setError('')}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'white',
                      fontSize: '16px',
                      cursor: 'pointer',
                      marginLeft: '8px'
                    }}
                  >
                    ×
                  </button>
                </div>
              </div>
            )}

            {/* Coming Soon Banner - Only on clips page */}
            {currentPage === 'clips' && (
              <div style={{
                position: 'fixed',
                bottom: '0',
                left: '0',
                right: '0',
                background: '#f39c12',
                      color: 'white',
                padding: '16px 20px',
                textAlign: 'center',
                      fontSize: '14px',
                fontWeight: '500',
                boxShadow: '0 -4px 20px rgba(0, 0, 0, 0.15)',
                zIndex: 1000,
                borderTop: '1px solid rgba(255, 255, 255, 0.1)'
              }}>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px'
                }}>
                  <span>Video Editor Coming Soon!</span>
                </div>
              </div>
            )}
            
            {/* Batch Processing Section */}
                </div>
              )}

        {/* Enhanced Auto-import Modal with API Integration */}
        {showModal && (
          <div style={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            background: 'rgba(0,0,0,0.8)',
            zIndex: 1000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <div style={{
              background: '#1a1a1a',
              borderRadius: '16px',
              padding: '40px',
              maxWidth: '700px',
              width: '90%',
              textAlign: 'center',
              position: 'relative'
            }}>
              <button 
                onClick={closeModal}
                style={{
                  position: 'absolute',
                  top: '20px',
                  right: '20px',
                  background: 'none',
                  border: 'none',
                  color: '#888',
                  fontSize: '24px',
                  cursor: 'pointer'
                }}
              >
                &times;
              </button>
              <h2 style={{ fontSize: '28px', fontWeight: '700', marginBottom: '16px' }}>
                Connect YouTube Channel with API Integration
              </h2>
              <p style={{ color: '#888', marginBottom: '30px', lineHeight: '1.5' }}>
                Connect your YouTube channel using the YouTube Data API v3 for advanced video processing and auto-import capabilities
              </p>
              
              {/* API Integration Fields */}
              <div style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '20px',
                marginBottom: '30px',
                textAlign: 'left'
              }}>
                <div>
                  <label style={{
                    display: 'block',
                    fontSize: '14px',
                    fontWeight: '600',
                    color: '#fff',
                    marginBottom: '8px'
                  }}>
                    YouTube Channel ID
                  </label>
                  <input
                    type="text"
                    placeholder="UC..."
                    value={youtubeChannelId || ''}
                    onChange={(e) => setYoutubeChannelId(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '12px 16px',
                      backgroundColor: '#2a2a2a',
                      border: '1px solid #404040',
                      borderRadius: '8px',
                      color: '#fff',
                      fontSize: '14px',
                      boxSizing: 'border-box'
                    }}
                  />
                  <small style={{ color: '#888', fontSize: '12px' }}>
                    Find your channel ID in YouTube Studio → Settings → Advanced settings
                  </small>
                </div>
                
                <div>
                  <label style={{
                    display: 'block',
                    fontSize: '14px',
                    fontWeight: '600',
                    color: '#fff',
                    marginBottom: '8px'
                  }}>
                    YouTube Data API Key
                  </label>
                  <input
                    type="password"
                    placeholder="AIza..."
                    value={youtubeApiKey || ''}
                    onChange={(e) => setYoutubeApiKey(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '12px 16px',
                      backgroundColor: '#2a2a2a',
                      border: '1px solid #404040',
                      borderRadius: '8px',
                      color: '#fff',
                      fontSize: '14px',
                      boxSizing: 'border-box'
                    }}
                  />
                  <small style={{ color: '#888', fontSize: '12px' }}>
                    Get your API key from <a href="https://console.developers.google.com/" target="_blank" rel="noopener noreferrer" style={{ color: '#ff6b35' }}>Google Cloud Console</a>
                  </small>
                </div>
              </div>
              
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '20px',
                marginBottom: '30px'
              }}>
                <div style={{ textAlign: 'center' }}>
                  <div style={{
                    width: '80px',
                    height: '80px',
                    borderRadius: '12px',
                    background: 'linear-gradient(135deg, #ff6b35, #f7931e)',
                    marginBottom: '12px'
                  }}></div>
                  <div style={{ fontSize: '14px' }}>API Connection</div>
            </div>
                <div style={{ fontSize: '24px' }}>→</div>
                <div style={{ textAlign: 'center' }}>
                  <div style={{
                    width: '80px',
                    height: '80px',
                    borderRadius: '12px',
                    background: 'linear-gradient(135deg, #ff6b35, #f7931e)',
                    marginBottom: '12px'
                  }}></div>
                  <div style={{ fontSize: '14px' }}>Auto Processing</div>
          </div>
        </div>
              
              <button 
                onClick={handleYouTubeAPIConnection}
                disabled={loading || !youtubeChannelId || !youtubeApiKey}
                style={{
                  background: loading || !youtubeChannelId || !youtubeApiKey ? '#666' : '#ff0000',
                  color: 'white',
                  border: 'none',
                  borderRadius: '12px',
                  padding: '16px 40px',
                  fontSize: '16px',
                  fontWeight: '600',
                  cursor: loading || !youtubeChannelId || !youtubeApiKey ? 'not-allowed' : 'pointer',
                  width: '100%',
                  transition: 'all 0.3s'
                }}
              >
                {loading ? '🔄 Connecting via API...' : '🔗 Connect with YouTube API'}
              </button>
              
              <p style={{ marginTop: '20px', fontSize: '14px', color: '#888' }}>
                • By adding a YouTube connection, you agree to be bound to <a href="#" style={{ color: '#ff6b35', textDecoration: 'none' }}>YouTube's Terms of Service</a>.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ResumeMakerPage component
function ResumeMakerPage({ onBack }) {
  const [currentStep, setCurrentStep] = useState(0);
  const [isGenerating, setIsGenerating] = useState(false);
  const [resumeData, setResumeData] = useState({
    // Basic Information
    fullName: '',
    jobTitle: '',
    phone: '',
    email: '',
    linkedin: '',
    website: '',
    location: '',
    remoteWork: false,
    
    // Resume Goal
    targetJob: '',
    industry: '',
    level: 'entry',
    isTargeted: false,
    jobDescription: '',
    
    // Work Experience
    experience: [
      {
        jobTitle: '',
        company: '',
        location: '',
        startDate: '',
        endDate: '',
        isCurrent: false,
        responsibilities: '',
        achievements: '',
        tools: ''
      }
    ],
    
    // Education
    education: [
      {
        degree: '',
        school: '',
        location: '',
        graduationYear: '',
        gpa: '',
        honors: ''
      }
    ],
    
    // Skills
    hardSkills: '',
    softSkills: '',
    certifications: '',
    topSkills: '',
    
    // Certifications/Awards
    awards: [
      {
        title: '',
        organization: '',
        issueDate: '',
        expiryDate: ''
      }
    ],
    
    // Languages
    languages: [
      {
        language: '',
        proficiency: 'conversational'
      }
    ],
    
    // Personal Statement
    wantsSummary: true,
    summaryTone: 'professional',
    personalInfo: '',
    
    // Format & Style
    format: 'chronological',
    length: 'auto',
    theme: 'modern',
    colorScheme: 'professional',
    fontStyle: 'inter',
    layoutDensity: 'balanced',
    sectionOrder: 'standard'
  });

  const steps = [
    { icon: '', title: 'Basic Info', key: 'basic' },
    { icon: '', title: 'Resume Goal', key: 'goal' },
    { icon: '', title: 'Experience', key: 'experience' },
    { icon: '', title: 'Education', key: 'education' },
    { icon: '', title: 'Skills', key: 'skills' },
    { icon: '', title: 'Certifications', key: 'certifications' },
    { icon: '', title: 'Languages', key: 'languages' },
    { icon: '', title: 'Summary', key: 'summary' },
    { icon: '', title: 'Format & Style', key: 'format' }
  ];

  const updateData = (field, value) => {
    setResumeData(prev => ({ ...prev, [field]: value }));
  };

  const updateArrayItem = (arrayName, index, field, value) => {
    setResumeData(prev => ({
      ...prev,
      [arrayName]: prev[arrayName].map((item, i) => 
        i === index ? { ...item, [field]: value } : item
      )
    }));
  };

  const addArrayItem = (arrayName, defaultItem) => {
    setResumeData(prev => ({
      ...prev,
      [arrayName]: [...prev[arrayName], defaultItem]
    }));
  };

  const removeArrayItem = (arrayName, index) => {
    setResumeData(prev => ({
      ...prev,
      [arrayName]: prev[arrayName].filter((_, i) => i !== index)
    }));
  };

  const nextStep = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const generateResume = async () => {
    setIsGenerating(true);
    try {
      // Enhanced data processing and validation
      const processedData = processResumeData(resumeData);
      
      // Prepare structured data for the API
      const resumeDataForAPI = {
        personal_info: {
          name: processedData.fullName,
          email: processedData.email,
          phone: processedData.phone,
          location: processedData.location,
          linkedin: processedData.linkedin,
          website: processedData.website,
          remoteWork: processedData.remoteWork,
          jobTitle: processedData.jobTitle
        },
        resume_goal: {
          targetJob: processedData.targetJob,
          industry: processedData.industry,
          level: processedData.level,
          isTargeted: processedData.isTargeted,
          jobDescription: processedData.jobDescription
        },
        experience: processedData.experience.filter(exp => exp.jobTitle && exp.company),
        education: processedData.education.filter(edu => edu.degree && edu.school),
        skills: {
          hardSkills: processedData.hardSkills.split(',').map(skill => skill.trim()).filter(Boolean),
          softSkills: processedData.softSkills.split(',').map(skill => skill.trim()).filter(Boolean),
          topSkills: processedData.topSkills.split(',').map(skill => skill.trim()).filter(Boolean),
          certifications: processedData.certifications.split(',').map(cert => cert.trim()).filter(Boolean)
        },
        certifications: processedData.awards.filter(award => award.title && award.organization),
        languages: processedData.languages.filter(lang => lang.language),
        summary: processedData.personalInfo || generateDefaultSummary(processedData),
        format_style: {
          format: processedData.format,
          length: processedData.length,
          theme: processedData.theme
        },
        metadata: {
          generatedAt: new Date().toISOString(),
          version: '1.0',
          source: 'Resume Maker'
        }
      };

      // Enhanced API call with error handling and retry logic
      const response = await fetch('/api/generate_resume', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'X-Requested-With': 'XMLHttpRequest'
        },
        body: JSON.stringify(resumeDataForAPI)
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(`API Error: ${response.status} - ${errorData.message || response.statusText}`);
      }

      const result = await response.json();
      
      if (result.success) {
        // Enhanced file generation with multiple formats
        await generateResumeFile(result.resume, processedData, result.format || 'txt');
        
        // Success notification
        showSuccessMessage('Resume generated successfully! Your resume has been downloaded.');
        
        // Save to local storage for future reference
        saveResumeToHistory(result.resume, processedData);
        
      } else {
        throw new Error(result.message || 'Failed to generate resume');
      }
    } catch (error) {
      console.error('Error generating resume:', error);
      showErrorMessage(`Resume generation failed: ${error.message}`);
    } finally {
      setIsGenerating(false);
    }
  };

  // Enhanced data processing function
  const processResumeData = (data) => {
    return {
      ...data,
      fullName: data.fullName.trim(),
      email: data.email.trim().toLowerCase(),
      phone: data.phone.trim(),
      location: data.location.trim(),
      linkedin: data.linkedin.trim(),
      website: data.website.trim(),
      hardSkills: data.hardSkills || '',
      softSkills: data.softSkills || '',
      topSkills: data.topSkills || '',
      certifications: data.certifications || '',
      personalInfo: data.personalInfo || ''
    };
  };

  // Generate default summary if none provided
  const generateDefaultSummary = (data) => {
    const experience = data.experience.filter(exp => exp.jobTitle && exp.company).length;
    const education = data.education.filter(edu => edu.degree && edu.school).length;
    const skills = [
      ...data.hardSkills.split(',').filter(Boolean),
      ...data.softSkills.split(',').filter(Boolean)
    ].length;

    return `Experienced ${data.jobTitle || 'professional'} with ${experience} years of experience in ${data.industry || 'various industries'}. 
    Holds ${education} degree(s) and possesses ${skills} key skills. 
    ${data.remoteWork ? 'Comfortable with remote work environments.' : ''} 
    Passionate about delivering high-quality results and continuous learning.`;
  };

  // Enhanced file generation with multiple formats
  const generateResumeFile = async (content, data, format = 'txt') => {
    const timestamp = new Date().toISOString().split('T')[0];
    const filename = `${data.fullName || 'resume'}_${timestamp}`;

    try {
      if (format === 'pdf') {
        // PDF generation using jsPDF
        const { jsPDF } = await import('jspdf');
        const doc = new jsPDF();
        
        // Add content to PDF
        doc.setFontSize(20);
        doc.text(data.fullName || 'Resume', 20, 20);
        doc.setFontSize(12);
        
        const lines = content.split('\n');
        let yPosition = 40;
        
        lines.forEach(line => {
          if (yPosition > 280) {
            doc.addPage();
            yPosition = 20;
          }
          doc.text(line, 20, yPosition);
          yPosition += 7;
        });
        
        doc.save(`${filename}.pdf`);
      } else {
        // Text file generation
        const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${filename}.txt`;
        a.style.display = 'none';
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      }
    } catch (error) {
      console.error('Error generating file:', error);
      // Fallback to text file
      const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${filename}.txt`;
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    }
  };

  // Enhanced success message
  const showSuccessMessage = (message) => {
    // You can replace this with a proper toast notification library
    const successDiv = document.createElement('div');
    successDiv.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      background: #10b981;
      color: white;
      padding: 16px 24px;
      border-radius: 8px;
      box-shadow: 0 4px 12px rgba(0,0,0,0.15);
      z-index: 1000;
      font-family: Inter, sans-serif;
      font-weight: 500;
    `;
    successDiv.textContent = message;
    document.body.appendChild(successDiv);
    
    setTimeout(() => {
      successDiv.remove();
    }, 5000);
  };

  // Enhanced error message
  const showErrorMessage = (message) => {
    const errorDiv = document.createElement('div');
    errorDiv.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      background: #ef4444;
      color: white;
      padding: 16px 24px;
      borderRadius: 8px;
      box-shadow: 0 4px 12px rgba(0,0,0,0.15);
      z-index: 1000;
      font-family: Inter, sans-serif;
      font-weight: 500;
    `;
    errorDiv.textContent = message;
    document.body.appendChild(errorDiv);
    
    setTimeout(() => {
      errorDiv.remove();
    }, 5000);
  };

  // Save resume to history
  const saveResumeToHistory = (content, data) => {
    try {
      const history = JSON.parse(localStorage.getItem('resumeHistory') || '[]');
      const resumeEntry = {
        id: Date.now(),
        content: content,
        data: data,
        timestamp: new Date().toISOString(),
        filename: `${data.fullName || 'resume'}_${new Date().toISOString().split('T')[0]}`
      };
      
      history.unshift(resumeEntry);
      if (history.length > 10) history.pop(); // Keep only last 10
      
      localStorage.setItem('resumeHistory', JSON.stringify(history));
    } catch (error) {
      console.error('Error saving to history:', error);
    }
  };

  const renderBasicInfo = () => (
    <div style={{ padding: '20px 0' }}>
      <h2 style={{ fontSize: '24px', fontWeight: 'bold', color: '#ffffff', marginBottom: '24px' }}>Basic Information</h2>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '16px' }}>
        <div>
          <label style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: '#b0b0b0', marginBottom: '4px' }}>Full Name *</label>
          <input
            type="text"
            style={{ width: '100%', padding: '12px', border: '1px solid #ffffff', borderRadius: '8px', fontSize: '14px', backgroundColor: 'transparent', color: '#ffffff' }}
            value={resumeData.fullName}
            onChange={(e) => updateData('fullName', e.target.value)}
            placeholder="John Doe"
          />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: '#b0b0b0', marginBottom: '4px' }}>Job Title / Desired Position *</label>
          <input
            type="text"
            style={{ width: '100%', padding: '12px', border: '1px solid #ffffff', borderRadius: '8px', fontSize: '14px', backgroundColor: 'transparent', color: '#ffffff' }}
            value={resumeData.jobTitle}
            onChange={(e) => updateData('jobTitle', e.target.value)}
            placeholder="Software Engineer"
          />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: '#b0b0b0', marginBottom: '4px' }}>Phone Number *</label>
          <input
            type="tel"
            style={{ width: '100%', padding: '12px', border: '1px solid #ffffff', borderRadius: '8px', fontSize: '14px', backgroundColor: 'transparent', color: '#ffffff' }}
            value={resumeData.phone}
            onChange={(e) => updateData('phone', e.target.value)}
            placeholder="+1 (555) 123-4567"
          />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: '#b0b0b0', marginBottom: '4px' }}>Email Address *</label>
          <input
            type="email"
            style={{ width: '100%', padding: '12px', border: '1px solid #ffffff', borderRadius: '8px', fontSize: '14px', backgroundColor: 'transparent', color: '#ffffff' }}
            value={resumeData.email}
            onChange={(e) => updateData('email', e.target.value)}
            placeholder="john.doe@email.com"
          />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: '#b0b0b0', marginBottom: '4px' }}>LinkedIn Profile</label>
          <input
            type="url"
            style={{ width: '100%', padding: '12px', border: '1px solid #ffffff', borderRadius: '8px', fontSize: '14px', backgroundColor: 'transparent', color: '#ffffff' }}
            value={resumeData.linkedin}
            onChange={(e) => updateData('linkedin', e.target.value)}
            placeholder="linkedin.com/in/johndoe"
          />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: '#b0b0b0', marginBottom: '4px' }}>Personal Website/Portfolio</label>
          <input
            type="url"
            style={{ width: '100%', padding: '12px', border: '1px solid #ffffff', borderRadius: '8px', fontSize: '14px', backgroundColor: 'transparent', color: '#ffffff' }}
            value={resumeData.website}
            onChange={(e) => updateData('website', e.target.value)}
            placeholder="johndoe.com"
          />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: '#b0b0b0', marginBottom: '4px' }}>Location *</label>
          <input
            type="text"
            style={{ width: '100%', padding: '12px', border: '1px solid #ffffff', borderRadius: '8px', fontSize: '14px', backgroundColor: 'transparent', color: '#ffffff' }}
            value={resumeData.location}
            onChange={(e) => updateData('location', e.target.value)}
            placeholder="New York, NY"
          />
        </div>
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <input
            type="checkbox"
            id="remoteWork"
            style={{ marginRight: '8px' }}
            checked={resumeData.remoteWork}
            onChange={(e) => updateData('remoteWork', e.target.checked)}
          />
          <label htmlFor="remoteWork" style={{ fontSize: '14px', color: '#b0b0b0' }}>
            Open to remote work
          </label>
        </div>
      </div>
    </div>
  );

  const renderExperience = () => (
    <div style={{ padding: '20px 0' }}>
      <h2 style={{ fontSize: '24px', fontWeight: 'bold', color: '#ffffff', marginBottom: '24px' }}>Work Experience</h2>
      {resumeData.experience.map((exp, index) => (
        <div key={index} style={{ marginBottom: '24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 style={{ fontWeight: '600', fontSize: '18px', color: '#ffffff' }}>Experience {index + 1}</h3>
            {resumeData.experience.length > 1 && (
              <button
                onClick={() => removeArrayItem('experience', index)}
                style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', fontSize: '16px' }}
              >
                ×
              </button>
            )}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '16px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: '#b0b0b0', marginBottom: '4px' }}>Job Title *</label>
              <input
                type="text"
                style={{ width: '100%', padding: '12px', border: '1px solid #ffffff', borderRadius: '8px', fontSize: '14px', backgroundColor: 'transparent', color: '#ffffff' }}
                value={exp.jobTitle}
                onChange={(e) => updateArrayItem('experience', index, 'jobTitle', e.target.value)}
                placeholder="Software Engineer"
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: '#b0b0b0', marginBottom: '4px' }}>Company Name *</label>
              <input
                type="text"
                style={{ width: '100%', padding: '12px', border: '1px solid #ffffff', borderRadius: '8px', fontSize: '14px', backgroundColor: 'transparent', color: '#ffffff' }}
                value={exp.company}
                onChange={(e) => updateArrayItem('experience', index, 'company', e.target.value)}
                placeholder="Tech Corp"
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: '#b0b0b0', marginBottom: '4px' }}>Location</label>
              <input
                type="text"
                style={{ width: '100%', padding: '12px', border: '1px solid #ffffff', borderRadius: '8px', fontSize: '14px', backgroundColor: 'transparent', color: '#ffffff' }}
                value={exp.location}
                onChange={(e) => updateArrayItem('experience', index, 'location', e.target.value)}
                placeholder="San Francisco, CA"
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: '#b0b0b0', marginBottom: '4px' }}>Start Date *</label>
              <input
                type="month"
                style={{ width: '100%', padding: '12px', border: '1px solid #ffffff', borderRadius: '8px', fontSize: '14px', backgroundColor: 'transparent', color: '#ffffff' }}
                value={exp.startDate}
                onChange={(e) => updateArrayItem('experience', index, 'startDate', e.target.value)}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: '#b0b0b0', marginBottom: '4px' }}>End Date</label>
              <input
                type="month"
                style={{ width: '100%', padding: '12px', border: '1px solid #ffffff', borderRadius: '8px', fontSize: '14px', backgroundColor: 'transparent', color: '#ffffff' }}
                value={exp.endDate}
                onChange={(e) => updateArrayItem('experience', index, 'endDate', e.target.value)}
                disabled={exp.isCurrent}
              />
            </div>
            <div style={{ display: 'flex', alignItems: 'center' }}>
              <input
                type="checkbox"
                id={`current-${index}`}
                style={{ marginRight: '8px' }}
                checked={exp.isCurrent}
                onChange={(e) => updateArrayItem('experience', index, 'isCurrent', e.target.checked)}
              />
              <label htmlFor={`current-${index}`} style={{ fontSize: '14px', color: '#b0b0b0' }}>
                Current position
              </label>
            </div>
          </div>
          <div style={{ marginTop: '16px' }}>
            <label style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: '#b0b0b0', marginBottom: '4px' }}>Key Responsibilities & Achievements</label>
            <textarea
              style={{ width: '100%', padding: '12px', border: '1px solid #ffffff', borderRadius: '8px', fontSize: '14px', height: '120px', resize: 'vertical', backgroundColor: 'transparent', color: '#ffffff' }}
              value={exp.responsibilities}
              onChange={(e) => updateArrayItem('experience', index, 'responsibilities', e.target.value)}
              placeholder="• Developed and maintained web applications using React and Node.js&#10;• Led a team of 5 developers on multiple projects&#10;• Increased system performance by 40% through optimization"
            />
          </div>
          <div style={{ marginTop: '16px' }}>
            <label style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: '#b0b0b0', marginBottom: '4px' }}>Tools & Technologies Used</label>
            <input
              type="text"
              style={{ width: '100%', padding: '12px', border: '1px solid #ffffff', borderRadius: '8px', fontSize: '14px', backgroundColor: 'transparent', color: '#ffffff' }}
              value={exp.tools}
              onChange={(e) => updateArrayItem('experience', index, 'tools', e.target.value)}
              placeholder="React, Node.js, Python, AWS, Docker"
            />
          </div>
        </div>
      ))}
      <button
        onClick={() => addArrayItem('experience', {
          jobTitle: '',
          company: '',
          location: '',
          startDate: '',
          endDate: '',
          isCurrent: false,
          responsibilities: '',
          achievements: '',
          tools: ''
        })}
        style={{
          background: '#3b82f6',
          color: '#ffffff',
          border: 'none',
          padding: '12px 24px',
          borderRadius: '8px',
          fontSize: '14px',
          cursor: 'pointer',
          marginTop: '16px'
        }}
      >
        + Add Experience
      </button>
    </div>
  );

  const renderResumeGoal = () => (
    <div style={{ padding: '20px 0' }}>
      <h2 style={{ fontSize: '24px', fontWeight: 'bold', color: '#ffffff', marginBottom: '24px' }}>Resume Goal</h2>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '16px' }}>
        <div>
          <label style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: '#b0b0b0', marginBottom: '4px' }}>Target Job Title *</label>
          <input
            type="text"
            style={{ width: '100%', padding: '12px', border: '1px solid #ffffff', borderRadius: '8px', fontSize: '14px', backgroundColor: 'transparent', color: '#ffffff' }}
            value={resumeData.targetJob}
            onChange={(e) => updateData('targetJob', e.target.value)}
            placeholder="Senior Software Engineer"
          />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: '#b0b0b0', marginBottom: '4px' }}>Industry *</label>
          <input
            type="text"
            style={{ width: '100%', padding: '12px', border: '1px solid #ffffff', borderRadius: '8px', fontSize: '14px', backgroundColor: 'transparent', color: '#ffffff' }}
            value={resumeData.industry}
            onChange={(e) => updateData('industry', e.target.value)}
            placeholder="Technology, Healthcare, Finance"
          />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: '#b0b0b0', marginBottom: '4px' }}>Experience Level *</label>
          <select
            style={{ width: '100%', padding: '12px', border: '1px solid #ffffff', borderRadius: '8px', fontSize: '14px', backgroundColor: 'transparent', color: '#ffffff' }}
            value={resumeData.level}
            onChange={(e) => updateData('level', e.target.value)}
          >
            <option value="entry">Entry Level (0-2 years)</option>
            <option value="mid">Mid Level (3-5 years)</option>
            <option value="senior">Senior Level (6-10 years)</option>
            <option value="executive">Executive Level (10+ years)</option>
          </select>
        </div>
        <div style={{ gridColumn: '1 / -1' }}>
          <label style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: '#b0b0b0', marginBottom: '4px' }}>Job Description (for targeted resume)</label>
          <textarea
            style={{ width: '100%', padding: '12px', border: '1px solid #ffffff', borderRadius: '8px', fontSize: '14px', height: '120px', resize: 'vertical', backgroundColor: 'transparent', color: '#ffffff' }}
            value={resumeData.jobDescription}
            onChange={(e) => updateData('jobDescription', e.target.value)}
            placeholder="Paste the job description here to tailor your resume..."
          />
        </div>
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <input
            type="checkbox"
            id="isTargeted"
            style={{ marginRight: '8px' }}
            checked={resumeData.isTargeted}
            onChange={(e) => updateData('isTargeted', e.target.checked)}
          />
          <label htmlFor="isTargeted" style={{ fontSize: '14px', color: '#b0b0b0' }}>
            Create targeted resume based on job description
          </label>
        </div>
      </div>
    </div>
  );

  const renderEducation = () => (
    <div style={{ padding: '20px 0' }}>
      <h2 style={{ fontSize: '24px', fontWeight: 'bold', color: '#ffffff', marginBottom: '24px' }}>Education</h2>
      {resumeData.education.map((edu, index) => (
        <div key={index} style={{ marginBottom: '24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 style={{ fontWeight: '600', fontSize: '18px', color: '#ffffff' }}>Education {index + 1}</h3>
            {resumeData.education.length > 1 && (
              <button
                onClick={() => removeArrayItem('education', index)}
                style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', fontSize: '16px' }}
              >
                ×
              </button>
            )}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '16px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: '#b0b0b0', marginBottom: '4px' }}>Degree *</label>
              <input
                type="text"
                style={{ width: '100%', padding: '12px', border: '1px solid #ffffff', borderRadius: '8px', fontSize: '14px', backgroundColor: 'transparent', color: '#ffffff' }}
                value={edu.degree}
                onChange={(e) => updateArrayItem('education', index, 'degree', e.target.value)}
                placeholder="Bachelor of Science in Computer Science"
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: '#b0b0b0', marginBottom: '4px' }}>School/University *</label>
              <input
                type="text"
                style={{ width: '100%', padding: '12px', border: '1px solid #ffffff', borderRadius: '8px', fontSize: '14px', backgroundColor: 'transparent', color: '#ffffff' }}
                value={edu.school}
                onChange={(e) => updateArrayItem('education', index, 'school', e.target.value)}
                placeholder="Stanford University"
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: '#b0b0b0', marginBottom: '4px' }}>Location</label>
              <input
                type="text"
                style={{ width: '100%', padding: '12px', border: '1px solid #ffffff', borderRadius: '8px', fontSize: '14px', backgroundColor: 'transparent', color: '#ffffff' }}
                value={edu.location}
                onChange={(e) => updateArrayItem('education', index, 'location', e.target.value)}
                placeholder="Stanford, CA"
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: '#b0b0b0', marginBottom: '4px' }}>Graduation Year *</label>
              <input
                type="number"
                style={{ width: '100%', padding: '12px', border: '1px solid #ffffff', borderRadius: '8px', fontSize: '14px', backgroundColor: 'transparent', color: '#ffffff' }}
                value={edu.graduationYear}
                onChange={(e) => updateArrayItem('education', index, 'graduationYear', e.target.value)}
                placeholder="2020"
                min="1950"
                max="2030"
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: '#b0b0b0', marginBottom: '4px' }}>GPA</label>
              <input
                type="text"
                style={{ width: '100%', padding: '12px', border: '1px solid #ffffff', borderRadius: '8px', fontSize: '14px', backgroundColor: 'transparent', color: '#ffffff' }}
                value={edu.gpa}
                onChange={(e) => updateArrayItem('education', index, 'gpa', e.target.value)}
                placeholder="3.8/4.0"
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: '#b0b0b0', marginBottom: '4px' }}>Honors/Awards</label>
              <input
                type="text"
                style={{ width: '100%', padding: '12px', border: '1px solid #ffffff', borderRadius: '8px', fontSize: '14px', backgroundColor: 'transparent', color: '#ffffff' }}
                value={edu.honors}
                onChange={(e) => updateArrayItem('education', index, 'honors', e.target.value)}
                placeholder="Magna Cum Laude, Dean's List"
              />
            </div>
          </div>
        </div>
      ))}
      <button
        onClick={() => addArrayItem('education', {
          degree: '',
          school: '',
          location: '',
          graduationYear: '',
          gpa: '',
          honors: ''
        })}
        style={{
          background: '#3b82f6',
          color: '#ffffff',
          border: 'none',
          padding: '12px 24px',
          borderRadius: '8px',
          fontSize: '14px',
          cursor: 'pointer',
          marginTop: '16px'
        }}
      >
        + Add Education
      </button>
    </div>
  );

  const renderSkills = () => (
    <div style={{ padding: '20px 0' }}>
      <h2 style={{ fontSize: '24px', fontWeight: 'bold', color: '#ffffff', marginBottom: '24px' }}>Skills & Expertise</h2>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '16px' }}>
        <div>
          <label style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: '#b0b0b0', marginBottom: '4px' }}>Hard Skills (Technical Skills)</label>
          <textarea
            style={{ width: '100%', padding: '12px', border: '1px solid #ffffff', borderRadius: '8px', fontSize: '14px', height: '100px', resize: 'vertical', backgroundColor: 'transparent', color: '#ffffff' }}
            value={resumeData.hardSkills}
            onChange={(e) => updateData('hardSkills', e.target.value)}
            placeholder="JavaScript, Python, React, Node.js, AWS, Docker, Git, SQL, MongoDB, REST APIs"
          />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: '#b0b0b0', marginBottom: '4px' }}>Soft Skills</label>
          <textarea
            style={{ width: '100%', padding: '12px', border: '1px solid #ffffff', borderRadius: '8px', fontSize: '14px', height: '100px', resize: 'vertical', backgroundColor: 'transparent', color: '#ffffff' }}
            value={resumeData.softSkills}
            onChange={(e) => updateData('softSkills', e.target.value)}
            placeholder="Leadership, Communication, Problem Solving, Team Collaboration, Time Management, Adaptability"
          />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: '#b0b0b0', marginBottom: '4px' }}>Top Skills (Most Important)</label>
          <input
            type="text"
            style={{ width: '100%', padding: '12px', border: '1px solid #ffffff', borderRadius: '8px', fontSize: '14px', backgroundColor: 'transparent', color: '#ffffff' }}
            value={resumeData.topSkills}
            onChange={(e) => updateData('topSkills', e.target.value)}
            placeholder="React, Python, AWS, Leadership"
          />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: '#b0b0b0', marginBottom: '4px' }}>Certifications</label>
          <input
            type="text"
            style={{ width: '100%', padding: '12px', border: '1px solid #ffffff', borderRadius: '8px', fontSize: '14px', backgroundColor: 'transparent', color: '#ffffff' }}
            value={resumeData.certifications}
            onChange={(e) => updateData('certifications', e.target.value)}
            placeholder="AWS Certified Developer, Google Cloud Professional, PMP"
          />
        </div>
      </div>
    </div>
  );

  const renderCertifications = () => (
    <div style={{ padding: '20px 0' }}>
      <h2 style={{ fontSize: '24px', fontWeight: 'bold', color: '#ffffff', marginBottom: '24px' }}>Certifications & Awards</h2>
      {resumeData.awards.map((award, index) => (
        <div key={index} style={{ marginBottom: '24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 style={{ fontWeight: '600', fontSize: '18px', color: '#ffffff' }}>Award/Certification {index + 1}</h3>
            {resumeData.awards.length > 1 && (
              <button
                onClick={() => removeArrayItem('awards', index)}
                style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', fontSize: '16px' }}
              >
                ×
              </button>
            )}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '16px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: '#b0b0b0', marginBottom: '4px' }}>Title *</label>
              <input
                type="text"
                style={{ width: '100%', padding: '12px', border: '1px solid #ffffff', borderRadius: '8px', fontSize: '14px', backgroundColor: 'transparent', color: '#ffffff' }}
                value={award.title}
                onChange={(e) => updateArrayItem('awards', index, 'title', e.target.value)}
                placeholder="AWS Certified Solutions Architect"
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: '#b0b0b0', marginBottom: '4px' }}>Issuing Organization</label>
              <input
                type="text"
                style={{ width: '100%', padding: '12px', border: '1px solid #ffffff', borderRadius: '8px', fontSize: '14px', backgroundColor: 'transparent', color: '#ffffff' }}
                value={award.organization}
                onChange={(e) => updateArrayItem('awards', index, 'organization', e.target.value)}
                placeholder="Amazon Web Services"
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: '#b0b0b0', marginBottom: '4px' }}>Issue Date</label>
              <input
                type="month"
                style={{ width: '100%', padding: '12px', border: '1px solid #ffffff', borderRadius: '8px', fontSize: '14px', backgroundColor: 'transparent', color: '#ffffff' }}
                value={award.issueDate}
                onChange={(e) => updateArrayItem('awards', index, 'issueDate', e.target.value)}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: '#b0b0b0', marginBottom: '4px' }}>Expiry Date</label>
              <input
                type="month"
                style={{ width: '100%', padding: '12px', border: '1px solid #ffffff', borderRadius: '8px', fontSize: '14px', backgroundColor: 'transparent', color: '#ffffff' }}
                value={award.expiryDate}
                onChange={(e) => updateArrayItem('awards', index, 'expiryDate', e.target.value)}
              />
            </div>
          </div>
        </div>
      ))}
      <button
        onClick={() => addArrayItem('awards', {
          title: '',
          organization: '',
          issueDate: '',
          expiryDate: ''
        })}
        style={{
          background: '#3b82f6',
          color: '#ffffff',
          border: 'none',
          padding: '12px 24px',
          borderRadius: '8px',
          fontSize: '14px',
          cursor: 'pointer',
          marginTop: '16px'
        }}
      >
        + Add Certification/Award
      </button>
    </div>
  );

  const renderLanguages = () => (
    <div style={{ padding: '20px 0' }}>
      <h2 style={{ fontSize: '24px', fontWeight: 'bold', color: '#ffffff', marginBottom: '24px' }}>Languages</h2>
      {resumeData.languages.map((lang, index) => (
        <div key={index} style={{ marginBottom: '24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 style={{ fontWeight: '600', fontSize: '18px', color: '#ffffff' }}>Language {index + 1}</h3>
            {resumeData.languages.length > 1 && (
              <button
                onClick={() => removeArrayItem('languages', index)}
                style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', fontSize: '16px' }}
              >
                ×
              </button>
            )}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '16px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: '#b0b0b0', marginBottom: '4px' }}>Language *</label>
              <input
                type="text"
                style={{ width: '100%', padding: '12px', border: '1px solid #ffffff', borderRadius: '8px', fontSize: '14px', backgroundColor: 'transparent', color: '#ffffff' }}
                value={lang.language}
                onChange={(e) => updateArrayItem('languages', index, 'language', e.target.value)}
                placeholder="Spanish, French, Mandarin"
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: '#b0b0b0', marginBottom: '4px' }}>Proficiency Level</label>
              <select
                style={{ width: '100%', padding: '12px', border: '1px solid #ffffff', borderRadius: '8px', fontSize: '14px', backgroundColor: 'transparent', color: '#ffffff' }}
                value={lang.proficiency}
                onChange={(e) => updateArrayItem('languages', index, 'proficiency', e.target.value)}
              >
                <option value="basic">Basic</option>
                <option value="conversational">Conversational</option>
                <option value="fluent">Fluent</option>
                <option value="native">Native</option>
              </select>
            </div>
          </div>
        </div>
      ))}
      <button
        onClick={() => addArrayItem('languages', {
          language: '',
          proficiency: 'conversational'
        })}
        style={{
          background: '#3b82f6',
          color: '#ffffff',
          border: 'none',
          padding: '12px 24px',
          borderRadius: '8px',
          fontSize: '14px',
          cursor: 'pointer',
          marginTop: '16px'
        }}
      >
        + Add Language
      </button>
    </div>
  );

  const renderSummary = () => (
    <div style={{ padding: '20px 0' }}>
      <h2 style={{ fontSize: '24px', fontWeight: 'bold', color: '#ffffff', marginBottom: '24px' }}>Personal Statement & Summary</h2>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <input
            type="checkbox"
            id="wantsSummary"
            style={{ marginRight: '8px' }}
            checked={resumeData.wantsSummary}
            onChange={(e) => updateData('wantsSummary', e.target.checked)}
          />
          <label htmlFor="wantsSummary" style={{ fontSize: '14px', color: '#b0b0b0' }}>
            Include professional summary
          </label>
        </div>
        
        {resumeData.wantsSummary && (
          <>
            <div>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: '#b0b0b0', marginBottom: '4px' }}>Summary Tone</label>
              <select
                style={{ width: '100%', padding: '12px', border: '1px solid #ffffff', borderRadius: '8px', fontSize: '14px', backgroundColor: 'transparent', color: '#ffffff' }}
                value={resumeData.summaryTone}
                onChange={(e) => updateData('summaryTone', e.target.value)}
              >
                <option value="professional">Professional</option>
                <option value="creative">Creative</option>
                <option value="technical">Technical</option>
                <option value="leadership">Leadership-focused</option>
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: '#b0b0b0', marginBottom: '4px' }}>Personal Statement</label>
              <textarea
                style={{ width: '100%', padding: '12px', border: '1px solid #ffffff', borderRadius: '8px', fontSize: '14px', height: '120px', resize: 'vertical', backgroundColor: 'transparent', color: '#ffffff' }}
                value={resumeData.personalInfo}
                onChange={(e) => updateData('personalInfo', e.target.value)}
                placeholder="Write a compelling professional summary that highlights your key strengths, experience, and career goals..."
              />
            </div>
          </>
        )}
      </div>
    </div>
  );

  const renderFormatStyle = () => (
    <div style={{ padding: '20px 0' }}>
      <h2 style={{ fontSize: '24px', fontWeight: 'bold', color: '#ffffff', marginBottom: '24px' }}>Format & Style</h2>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '16px' }}>
        <div>
          <label style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: '#b0b0b0', marginBottom: '4px' }}>Resume Format</label>
          <select
            style={{ width: '100%', padding: '12px', border: '1px solid #ffffff', borderRadius: '8px', fontSize: '14px', backgroundColor: 'transparent', color: '#ffffff' }}
            value={resumeData.format}
            onChange={(e) => updateData('format', e.target.value)}
          >
            <option value="chronological">Chronological (Traditional)</option>
            <option value="functional">Functional (Skills-based)</option>
            <option value="combination">Combination (Hybrid)</option>
            <option value="modern">Modern (Creative)</option>
            <option value="targeted">Targeted (Job-specific)</option>
            <option value="executive">Executive (Senior Level)</option>
            <option value="academic">Academic (Research/Education)</option>
            <option value="creative">Creative (Portfolio-style)</option>
          </select>
        </div>
        <div>
          <label style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: '#b0b0b0', marginBottom: '4px' }}>Resume Length</label>
          <select
            style={{ width: '100%', padding: '12px', border: '1px solid #ffffff', borderRadius: '8px', fontSize: '14px', backgroundColor: 'transparent', color: '#ffffff' }}
            value={resumeData.length}
            onChange={(e) => updateData('length', e.target.value)}
          >
            <option value="auto">Auto (Recommended)</option>
            <option value="1-page">1 Page</option>
            <option value="2-page">2 Pages</option>
            <option value="3-page">3 Pages</option>
          </select>
        </div>
        <div>
          <label style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: '#b0b0b0', marginBottom: '4px' }}>Theme Style</label>
          <select
            style={{ width: '100%', padding: '12px', border: '1px solid #ffffff', borderRadius: '8px', fontSize: '14px', backgroundColor: 'transparent', color: '#ffffff' }}
            value={resumeData.theme}
            onChange={(e) => updateData('theme', e.target.value)}
          >
            <option value="modern">Modern (Clean & Professional)</option>
            <option value="classic">Classic (Traditional & Elegant)</option>
            <option value="creative">Creative (Bold & Innovative)</option>
            <option value="minimalist">Minimalist (Simple & Focused)</option>
            <option value="corporate">Corporate (Business & Formal)</option>
            <option value="tech">Tech (Modern & Dynamic)</option>
            <option value="elegant">Elegant (Sophisticated & Refined)</option>
            <option value="bold">Bold (Confident & Impactful)</option>
          </select>
        </div>
        
        {/* Additional Template Options */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '16px', marginTop: '24px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: '#b0b0b0', marginBottom: '4px' }}>Color Scheme</label>
            <select
              style={{ width: '100%', padding: '12px', border: '1px solid #ffffff', borderRadius: '8px', fontSize: '14px', backgroundColor: 'transparent', color: '#ffffff' }}
              value={resumeData.colorScheme || 'professional'}
              onChange={(e) => updateData('colorScheme', e.target.value)}
            >
              <option value="professional">Professional (Blue & Gray)</option>
              <option value="creative">Creative (Purple & Orange)</option>
              <option value="corporate">Corporate (Dark & Gold)</option>
              <option value="modern">Modern (Teal & White)</option>
              <option value="elegant">Elegant (Burgundy & Cream)</option>
              <option value="tech">Tech (Green & Black)</option>
            </select>
          </div>
          
          <div>
            <label style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: '#b0b0b0', marginBottom: '4px' }}>Font Style</label>
            <select
              style={{ width: '100%', padding: '12px', border: '1px solid #ffffff', borderRadius: '8px', fontSize: '14px', backgroundColor: 'transparent', color: '#ffffff' }}
              value={resumeData.fontStyle || 'inter'}
              onChange={(e) => updateData('fontStyle', e.target.value)}
            >
              <option value="inter">Inter (Modern & Clean)</option>
              <option value="roboto">Roboto (Professional & Readable)</option>
              <option value="opensans">Open Sans (Friendly & Approachable)</option>
              <option value="lato">Lato (Elegant & Versatile)</option>
              <option value="montserrat">Montserrat (Contemporary & Bold)</option>
              <option value="playfair">Playfair Display (Classic & Sophisticated)</option>
            </select>
          </div>
          
          <div>
            <label style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: '#b0b0b0', marginBottom: '4px' }}>Layout Density</label>
            <select
              style={{ width: '100%', padding: '12px', border: '1px solid #ffffff', borderRadius: '8px', fontSize: '14px', backgroundColor: 'transparent', color: '#ffffff' }}
              value={resumeData.layoutDensity || 'balanced'}
              onChange={(e) => updateData('layoutDensity', e.target.value)}
            >
              <option value="compact">Compact (More content, less space)</option>
              <option value="balanced">Balanced (Standard spacing)</option>
              <option value="spacious">Spacious (Generous spacing)</option>
              <option value="minimal">Minimal (Maximum whitespace)</option>
            </select>
          </div>
          
          <div>
            <label style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: '#b0b0b0', marginBottom: '4px' }}>Section Order</label>
            <select
              style={{ width: '100%', padding: '12px', border: '1px solid #ffffff', borderRadius: '8px', fontSize: '14px', backgroundColor: 'transparent', color: '#ffffff' }}
              value={resumeData.sectionOrder || 'standard'}
              onChange={(e) => updateData('sectionOrder', e.target.value)}
            >
              <option value="standard">Standard (Contact → Summary → Experience → Education → Skills)</option>
              <option value="skills-first">Skills-First (Skills → Experience → Education → Summary)</option>
              <option value="experience-focused">Experience-Focused (Experience → Skills → Education → Summary)</option>
              <option value="education-focused">Education-Focused (Education → Experience → Skills → Summary)</option>
              <option value="custom">Custom (User-defined order)</option>
            </select>
          </div>
        </div>
        
        {/* Template Preview Section */}
        <div style={{ marginTop: '32px', padding: '24px', background: 'rgba(255,255,255,0.05)', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.1)' }}>
          <h3 style={{ fontSize: '18px', fontWeight: '600', color: '#ffffff', marginBottom: '16px' }}>Template Preview</h3>
          <div style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', 
            gap: '16px',
            padding: '16px',
            background: 'rgba(0,0,0,0.3)',
            borderRadius: '8px'
          }}>
            <div style={{ 
              padding: '16px', 
              background: resumeData.theme === 'modern' ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' : 'rgba(255,255,255,0.1)',
              borderRadius: '8px',
              textAlign: 'center',
              color: '#fff',
              fontSize: '14px',
              fontWeight: '600',
              cursor: 'pointer',
              transition: 'all 0.3s ease'
            }}
            onClick={() => updateData('theme', 'modern')}
            onMouseEnter={(e) => e.target.style.transform = 'scale(1.05)'}
            onMouseLeave={(e) => e.target.style.transform = 'scale(1)'}
            >
              Modern
            </div>
            
            <div style={{ 
              padding: '16px', 
              background: resumeData.theme === 'classic' ? 'linear-gradient(135deg, #2c3e50 0%, #34495e 100%)' : 'rgba(255,255,255,0.1)',
              borderRadius: '8px',
              textAlign: 'center',
              color: '#fff',
              fontSize: '14px',
              fontWeight: '600',
              cursor: 'pointer',
              transition: 'all 0.3s ease'
            }}
            onClick={() => updateData('theme', 'classic')}
            onMouseEnter={(e) => e.target.style.transform = 'scale(1.05)'}
            onMouseLeave={(e) => e.target.style.transform = 'scale(1)'}
            >
              Classic
            </div>
            
            <div style={{ 
              padding: '16px', 
              background: resumeData.theme === 'creative' ? 'linear-gradient(135deg, #ff6b6b 0%, #feca57 100%)' : 'rgba(255,255,255,0.1)',
              borderRadius: '8px',
              textAlign: 'center',
              color: '#fff',
              fontSize: '14px',
              fontWeight: '600',
              cursor: 'pointer',
              transition: 'all 0.3s ease'
            }}
            onClick={() => updateData('theme', 'creative')}
            onMouseEnter={(e) => e.target.style.transform = 'scale(1.05)'}
            onMouseLeave={(e) => e.target.style.transform = 'scale(1)'}
            >
              Creative
            </div>
            
            <div style={{ 
              padding: '16px', 
              background: resumeData.theme === 'minimalist' ? 'linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%)' : 'rgba(255,255,255,0.1)',
              borderRadius: '8px',
              textAlign: 'center',
              color: resumeData.theme === 'minimalist' ? '#000' : '#fff',
              fontSize: '14px',
              fontWeight: '600',
              cursor: 'pointer',
              transition: 'all 0.3s ease',
              border: resumeData.theme === 'minimalist' ? '1px solid #dee2e6' : 'none'
            }}
            onClick={() => updateData('theme', 'minimalist')}
            onMouseEnter={(e) => e.target.style.transform = 'scale(1.05)'}
            onMouseLeave={(e) => e.target.style.transform = 'scale(1)'}
            >
              Minimalist
            </div>
            
            <div style={{ 
              padding: '16px', 
              background: resumeData.theme === 'corporate' ? 'linear-gradient(135deg, #1e3c72 0%, #2a5298 100%)' : 'rgba(255,255,255,0.1)',
              borderRadius: '8px',
              textAlign: 'center',
              color: '#fff',
              fontSize: '14px',
              fontWeight: '600',
              cursor: 'pointer',
              transition: 'all 0.3s ease'
            }}
            onClick={() => updateData('theme', 'corporate')}
            onMouseEnter={(e) => e.target.style.transform = 'scale(1.05)'}
            onMouseLeave={(e) => e.target.style.transform = 'scale(1)'}
            >
              Corporate
            </div>
            
            <div style={{ 
              padding: '16px', 
              background: resumeData.theme === 'tech' ? 'linear-gradient(135deg, #00b894 0%, #00cec9 100%)' : 'rgba(255,255,255,0.1)',
              borderRadius: '8px',
              textAlign: 'center',
              color: '#fff',
              fontSize: '14px',
              fontWeight: '600',
              cursor: 'pointer',
              transition: 'all 0.3s ease'
            }}
            onClick={() => updateData('theme', 'tech')}
            onMouseEnter={(e) => e.target.style.transform = 'scale(1.05)'}
            onMouseLeave={(e) => e.target.style.transform = 'scale(1)'}
            >
              Tech
            </div>
            
            <div style={{ 
              padding: '16px', 
              background: resumeData.theme === 'elegant' ? 'linear-gradient(135deg, #6c5ce7 0%, #a29bfe 100%)' : 'rgba(255,255,255,0.1)',
              borderRadius: '8px',
              textAlign: 'center',
              color: '#fff',
              fontSize: '14px',
              fontWeight: '600',
              cursor: 'pointer',
              transition: 'all 0.3s ease'
            }}
            onClick={() => updateData('theme', 'elegant')}
            onMouseEnter={(e) => e.target.style.transform = 'scale(1.05)'}
            onMouseLeave={(e) => e.target.style.transform = 'scale(1)'}
            >
              Elegant
            </div>
            
            <div style={{ 
              padding: '16px', 
              background: resumeData.theme === 'bold' ? 'linear-gradient(135deg, #fd79a8 0%, #fdcb6e 100%)' : 'rgba(255,255,255,0.1)',
              borderRadius: '8px',
              textAlign: 'center',
              color: '#fff',
              fontSize: '14px',
              fontWeight: '600',
              cursor: 'pointer',
              transition: 'all 0.3s ease'
            }}
            onClick={() => updateData('theme', 'bold')}
            onMouseEnter={(e) => e.target.style.transform = 'scale(1.05)'}
            onMouseLeave={(e) => e.target.style.transform = 'scale(1)'}
            >
              Bold
            </div>
          </div>
        </div>
        
        {/* Quick Template Presets */}
        <div style={{ marginTop: '24px', padding: '20px', background: 'rgba(255,255,255,0.03)', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.08)' }}>
          <h3 style={{ fontSize: '16px', fontWeight: '600', color: '#ffffff', marginBottom: '16px' }}>Quick Template Presets</h3>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
            <button
              onClick={() => {
                updateData('theme', 'modern');
                updateData('colorScheme', 'professional');
                updateData('fontStyle', 'inter');
                updateData('layoutDensity', 'balanced');
              }}
              style={{
                padding: '8px 16px',
                background: 'rgba(102, 126, 234, 0.2)',
                color: '#667eea',
                border: '1px solid rgba(102, 126, 234, 0.3)',
                borderRadius: '20px',
                fontSize: '12px',
                fontWeight: '500',
                cursor: 'pointer',
                transition: 'all 0.2s ease'
              }}
              onMouseEnter={(e) => e.target.style.background = 'rgba(102, 126, 234, 0.3)'}
              onMouseLeave={(e) => e.target.style.background = 'rgba(102, 126, 234, 0.2)'}
            >
              Professional
            </button>
            
            <button
              onClick={() => {
                updateData('theme', 'creative');
                updateData('colorScheme', 'creative');
                updateData('fontStyle', 'montserrat');
                updateData('layoutDensity', 'spacious');
              }}
              style={{
                padding: '8px 16px',
                background: 'rgba(255, 107, 107, 0.2)',
                color: '#ff6b6b',
                border: '1px solid rgba(255, 107, 107, 0.3)',
                borderRadius: '20px',
                fontSize: '12px',
                fontWeight: '500',
                cursor: 'pointer',
                transition: 'all 0.2s ease'
              }}
              onMouseEnter={(e) => e.target.style.background = 'rgba(255, 107, 107, 0.3)'}
              onMouseLeave={(e) => e.target.style.background = 'rgba(255, 107, 107, 0.2)'}
            >
              Creative
            </button>
            
            <button
              onClick={() => {
                updateData('theme', 'classic');
                updateData('colorScheme', 'corporate');
                updateData('fontStyle', 'roboto');
                updateData('layoutDensity', 'compact');
              }}
              style={{
                padding: '8px 16px',
                background: 'rgba(44, 62, 80, 0.2)',
                color: '#2c3e50',
                border: '1px solid rgba(44, 62, 80, 0.3)',
                borderRadius: '20px',
                fontSize: '12px',
                fontWeight: '500',
                cursor: 'pointer',
                transition: 'all 0.2s ease'
              }}
              onMouseEnter={(e) => e.target.style.background = 'rgba(44, 62, 80, 0.3)'}
              onMouseLeave={(e) => e.target.style.background = 'rgba(44, 62, 80, 0.2)'}
            >
              Corporate
            </button>
            
            <button
              onClick={() => {
                updateData('theme', 'minimalist');
                updateData('colorScheme', 'modern');
                updateData('fontStyle', 'opensans');
                updateData('layoutDensity', 'minimal');
              }}
              style={{
                padding: '8px 16px',
                background: 'rgba(248, 249, 250, 0.2)',
                color: '#f8f9fa',
                border: '1px solid rgba(248, 249, 250, 0.3)',
                borderRadius: '20px',
                fontSize: '12px',
                fontWeight: '500',
                cursor: 'pointer',
                transition: 'all 0.2s ease'
              }}
              onMouseEnter={(e) => e.target.style.background = 'rgba(248, 249, 250, 0.3)'}
              onMouseLeave={(e) => e.target.style.background = 'rgba(248, 249, 250, 0.2)'}
            >
              Minimalist
            </button>
            
            <button
              onClick={() => {
                updateData('theme', 'tech');
                updateData('colorScheme', 'tech');
                updateData('fontStyle', 'roboto');
                updateData('layoutDensity', 'balanced');
              }}
              style={{
                padding: '8px 16px',
                background: 'rgba(0, 184, 148, 0.2)',
                color: '#00b894',
                border: '1px solid rgba(0, 184, 148, 0.3)',
                borderRadius: '20px',
                fontSize: '12px',
                fontWeight: '500',
                cursor: 'pointer',
                transition: 'all 0.2s ease'
              }}
              onMouseEnter={(e) => e.target.style.background = 'rgba(0, 184, 148, 0.3)'}
              onMouseLeave={(e) => e.target.style.background = 'rgba(0, 184, 148, 0.2)'}
            >
              Tech
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  const stepComponents = [
    renderBasicInfo,
    renderResumeGoal,
    renderExperience,
    renderEducation,
    renderSkills,
    renderCertifications,
    renderLanguages,
    renderSummary,
    renderFormatStyle
  ];

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #0f1419 0%, #1a2332 100%)', color: '#ffffff' }}>
      {/* Header */}
      <header style={{ 
        position: 'relative', 
        zIndex: 10, 
        padding: '20px 40px', 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center' 
      }}>
        {/* Logo */}
        <div
          style={{
            textAlign: 'left',
            cursor: 'pointer',
            transition: 'transform 0.2s ease'
          }}
          onClick={onBack}
          onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.05)'}
          onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
          title="Back to Homepage"
        >
          <div style={{ 
            fontSize: 32, 
            fontWeight: 800, 
            color: '#ec4899',
            textTransform: 'uppercase', 
            letterSpacing: -1, 
            marginBottom: '4px' 
          }}>
            Resume Maker
          </div>
          <div style={{ fontSize: 14, color: '#a0aec0', fontStyle: 'italic', fontWeight: 600, fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif", letterSpacing: 0, textTransform: 'uppercase' }}>
          by Formatt77
          </div>
        </div>

        {/* Back Button */}
        <button 
          onClick={onBack}
          style={{ 
            padding: '10px 24px', 
            fontSize: 16, 
            fontWeight: 700, 
            background: '#ec4899', 
            color: '#fff', 
            border: 'none', 
            borderRadius: 8, 
            cursor: 'pointer', 
            zIndex: 10, 
            boxShadow: '0 4px 20px rgba(236, 72, 153, 0.3)',
            transition: 'transform 0.2s'
          }}
          onMouseEnter={(e) => e.target.style.transform = 'translateY(-2px)'}
          onMouseLeave={(e) => e.target.style.transform = 'translateY(0)'}
        >
          Back to Home
        </button>
      </header>

      <div style={{ maxWidth: '1400px', margin: '0 auto', padding: '0px 16px', marginTop: '-120px' }}>
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <h1 style={{ fontSize: 64, fontWeight: 800, marginBottom: 16, color: '#ec4899', textAlign: 'center', letterSpacing: -2 }}>Resume Builder</h1>
          <p style={{ color: '#b0b0b0' }}>Create a stunning resume in minutes with our step-by-step guide</p>
        </div>

        <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '32px' }}>
            {/* Form Panel */}
            <div>
              <div style={{ backgroundColor: 'transparent', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.3)', border: 'none' }}>
                {/* Progress Bar */}
                <div style={{ padding: '24px', borderBottom: '1px solid #333' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                    <span style={{ fontSize: '14px', color: '#b0b0b0' }}>Step {currentStep + 1} of {steps.length}</span>
                    <span style={{ fontSize: '14px', color: '#b0b0b0' }}>{Math.round(((currentStep + 1) / steps.length) * 100)}% Complete</span>
                  </div>
                  <div style={{ width: '100%', backgroundColor: '#333', borderRadius: '4px', height: '8px' }}>
                    <div 
                      style={{ 
                        backgroundColor: '#ec4899', 
                        height: '8px', 
                        borderRadius: '4px', 
                        transition: 'width 0.3s',
                        width: `${((currentStep + 1) / steps.length) * 100}%` 
                      }}
                    />
                  </div>
                </div>

                {/* Step Navigation */}
                <div style={{ padding: '24px' }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                    {steps.map((step, index) => (
                      <div
                        key={index}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          padding: '8px 12px',
                          borderRadius: '8px',
                          fontSize: '14px',
                          border: '1px solid',
                          cursor: 'default',
                          transition: 'all 0.2s',
                          ...(index === currentStep
                            ? { backgroundColor: '#1e3a8a', color: '#ffffff', borderColor: '#1e3a8a' }
                            : index < currentStep
                            ? { backgroundColor: '#059669', color: '#ffffff', borderColor: '#059669' }
                            : { backgroundColor: '#2a2a2a', color: '#b0b0b0', borderColor: '#333' }
                          )
                        }}
                      >
                        <span>{step.icon}</span>
                        {step.title}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Form Content */}
                <div style={{ padding: '24px' }}>
                  {stepComponents[currentStep]()}
                </div>

                {/* Navigation Buttons */}
                <div style={{ padding: '24px', display: 'flex', justifyContent: 'space-between' }}>
                  <button
                    onClick={prevStep}
                    disabled={currentStep === 0}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      padding: '12px 24px',
                      backgroundColor: '#2a2a2a',
                      color: '#b0b0b0',
                      border: 'none',
                      borderRadius: '8px',
                      fontSize: '14px',
                      cursor: currentStep === 0 ? 'not-allowed' : 'pointer',
                      opacity: currentStep === 0 ? 0.5 : 1,
                      transition: 'all 0.2s'
                    }}
                  >
                    Previous
                  </button>
                  
                  {currentStep === steps.length - 1 ? (
                    <button
                      onClick={generateResume}
                      disabled={isGenerating}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        padding: '12px 24px',
                        backgroundColor: isGenerating ? '#6b7280' : '#ec4899',
                        color: 'white',
                        border: 'none',
                        borderRadius: '8px',
                        fontSize: '14px',
                        cursor: isGenerating ? 'not-allowed' : 'pointer',
                        transition: 'all 0.2s'
                      }}
                    >
                      {isGenerating ? '⏳ Generating...' : 'Generate Resume'}
                    </button>
                  ) : (
                    <button
                      onClick={nextStep}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        padding: '12px 24px',
                        backgroundColor: '#ec4899',
                        color: 'white',
                        border: 'none',
                        borderRadius: '8px',
                        fontSize: '14px',
                        cursor: 'pointer',
                        transition: 'all 0.2s'
                      }}
                    >
                      Next
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// YouTubePage component
// Script AI Page component
function YouTubePage({ onBack }) {
  const [videoId, setVideoId] = useState('');
  const [urlInput, setUrlInput] = useState('');
  const [transcript, setTranscript] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [transcriptHistory, setTranscriptHistory] = useState(() => {
    try {
      const saved = localStorage.getItem('transcriptHistory');
      return saved ? JSON.parse(saved) : [];
    } catch (error) {
      console.error('Error loading transcript history:', error);
      return [];
    }
  });
  const [historySearch, setHistorySearch] = useState('');
  const [videoTitle, setVideoTitle] = useState('');
  const [channelName, setChannelName] = useState('');
  const [showTranscript, setShowTranscript] = useState(true);
  const [isSummarizing, setIsSummarizing] = useState(false);
  const [summaryProgress, setSummaryProgress] = useState(0);
  const [aiSummary, setAiSummary] = useState('');
  const [summaryError, setSummaryError] = useState('');
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const transcriptRefs = useRef([]);
  const [transcriptProgress, setTranscriptProgress] = useState(0);
  const [transcriptStatus, setTranscriptStatus] = useState('');
  const [overallProgress, setOverallProgress] = useState(0);
  const [processingStep, setProcessingStep] = useState('');
  const [retryCount, setRetryCount] = useState(0);
  const [youtubeConnected, setYoutubeConnected] = useState(false);
  const [youtubeChannel, setYoutubeChannel] = useState({});
  const [showModal, setShowModal] = useState(false);
  const [currentClip, setCurrentClip] = useState(null);
  const [youtubeChannelId, setYoutubeChannelId] = useState('');
  const [youtubeApiKey, setYoutubeApiKey] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [cacheStatus, setCacheStatus] = useState(null);
  const [isCached, setIsCached] = useState(false);

  // Load transcript history from localStorage on component mount
  useEffect(() => {
    const savedHistory = localStorage.getItem('transcriptHistory');
    if (savedHistory) {
      try {
        const history = JSON.parse(savedHistory);
        
        // Remove duplicates based on videoId (keep the most recent one)
        const uniqueHistory = history.reduce((acc, current) => {
          const existingIndex = acc.findIndex(item => item.videoId === current.videoId);
          if (existingIndex === -1) {
            acc.push(current);
          } else {
            // Keep the more recent entry
            if (current.timestamp > acc[existingIndex].timestamp) {
              acc[existingIndex] = current;
            }
          }
          return acc;
        }, []);
        
        // Update localStorage with cleaned history if duplicates were found
        if (uniqueHistory.length !== history.length) {
          localStorage.setItem('transcriptHistory', JSON.stringify(uniqueHistory));
          console.log(`Removed ${history.length - uniqueHistory.length} duplicate transcript entries`);
        }
        
        setTranscriptHistory(uniqueHistory);
    } catch (error) {
        console.error('Error loading transcript history:', error);
      }
    }
  }, []);

  // Check cache status when videoId changes
  const checkCacheStatus = async (videoId) => {
    if (!videoId || !videoId.trim()) return;
    
    try {
      const response = await fetch(`${API_URL}/api/script_ai/cache/check/${videoId}`);
      if (response.ok) {
        const data = await response.json();
        setCacheStatus(data);
        setIsCached(data.cached);
        console.log('Cache status:', data);
      }
    } catch (error) {
      console.error('Error checking cache status:', error);
      setCacheStatus(null);
      setIsCached(false);
    }
  };

  // Auto-fetch transcript when videoId is set
  useEffect(() => {
    if (videoId && videoId.trim() && !loading && !isProcessing) {
      console.log('VideoId detected, auto-fetching transcript:', videoId);
      setIsProcessing(true);
      // Check cache status first
      checkCacheStatus(videoId);
      // Use a timeout to prevent immediate execution and potential loops
      const timeoutId = setTimeout(() => {
        handleSubmit({ preventDefault: () => {} });
      }, 100);
      
      return () => clearTimeout(timeoutId);
    }
  }, [videoId]);

  // Filter transcript history based on search
  const filteredTranscriptHistory = transcriptHistory.filter(item =>
    item.videoTitle?.toLowerCase().includes(historySearch.toLowerCase()) ||
    item.channelName?.toLowerCase().includes(historySearch.toLowerCase()) ||
    item.transcriptPreview?.toLowerCase().includes(historySearch.toLowerCase())
  );

  // Debug scroll behavior
  useEffect(() => {
    console.log('Transcript history count:', transcriptHistory.length);
    console.log('Filtered history count:', filteredTranscriptHistory.length);
    console.log('Should show scroll:', filteredTranscriptHistory.length > 5);
  }, [transcriptHistory.length, filteredTranscriptHistory.length]);

  // Enhanced transcript history functions are defined later in the component

  // AI Summarization function
  const handleAISummarize = async () => {
    if (transcript.length === 0) return;
    
    setIsSummarizing(true);
    setSummaryProgress(0);
    setSummaryError('');
    setAiSummary('');
    
    try {
      // Simulate progress steps
      const progressSteps = [20, 40, 60, 80, 100];
      const transcriptText = transcript.map(item => item.text).join(' ');
      
      for (let i = 0; i < progressSteps.length; i++) {
        await new Promise(resolve => setTimeout(resolve, 300));
        setSummaryProgress(progressSteps[i]);
      }
      
      // Call AI summarization API
      const response = await fetch(`${API_URL}/api/summarize`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: transcriptText,
          max_length: 200,
          style: 'concise'
        })
      });
      
      if (response.ok) {
        const data = await response.json();
        setAiSummary(data.summary || 'Summary generated successfully');
      } else {
        throw new Error('Failed to generate summary');
      }
    } catch (error) {
      setSummaryError('Failed to generate AI summary. Please try again.');
      console.error('AI Summarization error:', error);
    } finally {
      setIsSummarizing(false);
      setSummaryProgress(0);
    }
  };

  // Download transcript function
  const downloadTranscript = () => {
    if (transcript.length === 0) return;
    
    const transcriptText = transcript.map(item => 
      `[${formatTime(item.start)}] ${item.text}`
    ).join('\n\n');
    
    const blob = new Blob([transcriptText], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `transcript_${videoTitle || videoId || 'video'}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Interactive transcript functions
  const navigateToTime = (time) => {
    setCurrentTime(time);
    setActiveSegment(transcript.findIndex(item => item.start >= time));
    
    // Send message to YouTube iframe to seek to time
    const iframe = document.querySelector('iframe[src*="youtube.com"]');
    if (iframe && iframe.contentWindow) {
      iframe.contentWindow.postMessage(JSON.stringify({
        event: 'command',
        func: 'seekTo',
        args: [time, true]
      }), '*');
    }
  };

  const handleSegmentClick = (index) => {
    const segment = transcript[index];
    if (segment) {
      navigateToTime(segment.start);
      
      // Auto-scroll to the clicked segment
      if (transcriptRefs.current[index]) {
        transcriptRefs.current[index].scrollIntoView({
          behavior: 'smooth',
          block: 'center'
        });
      }
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = (seconds % 60).toFixed(2);
    return `${mins}:${secs.padStart(5, '0')}`;
  };


  // Retry transcript processing
  const retryTranscriptProcessing = () => {
    setRetryCount(prev => prev + 1);
    setError('');
    setTranscriptStatus('');
    setOverallProgress(0);
    setProcessingStep('');
    
    // Auto-retry with exponential backoff
    const backoffDelay = Math.min(1000 * Math.pow(2, retryCount), 10000);
    
    setTimeout(() => {
      handleSubmit({ preventDefault: () => {} });
    }, backoffDelay);
  };

  // Get error recovery suggestions based on error type
  const getErrorRecoverySuggestions = (errorMessage) => {
    if (errorMessage.includes('404') || errorMessage.includes('Not Found')) {
      return [
        'Check if the YouTube video URL is correct',
        'Ensure the video is publicly available',
        'Try copying the URL directly from YouTube'
      ];
    } else if (errorMessage.includes('403') || errorMessage.includes('Forbidden')) {
      return [
        'This video may be restricted or private',
        'Try a different YouTube video',
        'Check if the video has age restrictions'
      ];
    } else if (errorMessage.includes('Network') || errorMessage.includes('fetch')) {
      return [
        'Check your internet connection',
        'Try refreshing the page',
        'Check if our servers are accessible',
        'Try again in a few moments'
      ];
    } else if (errorMessage.includes('500') || errorMessage.includes('Internal')) {
      return [
        'Our servers may be experiencing issues',
        'Try again in a few minutes',
        'Check our status page for updates',
        'Contact support if the issue persists'
      ];
    } else {
      return [
        'Try refreshing the page',
        'Check your internet connection',
        'Ensure the video URL is valid',
        'Try a different YouTube video'
      ];
    }
  };

  // Enhanced YouTube channel subscription handler
  const handleChannelSubscription = () => {
    if (!videoId) return;
    
    try {
      // Try to extract channel ID from video metadata
      if (channelName && channelName !== 'Unknown Channel') {
        // For better channel subscription, we'd need the actual channel ID
        // For now, we'll open the video page where users can subscribe
        const videoUrl = `https://www.youtube.com/watch?v=${videoId}`;
        window.open(videoUrl, '_blank');
        
        // Show success message
        setTranscriptStatus('Opening YouTube for channel subscription...');
        setTimeout(() => setTranscriptStatus(''), 3000);
      } else {
        // Fallback to video page
        const videoUrl = `https://www.youtube.com/watch?v=${videoId}`;
        window.open(videoUrl, '_blank');
      }
    } catch (error) {
      console.error('Subscription error:', error);
      // Fallback to video page
      const videoUrl = `https://www.youtube.com/watch?v=${videoId}`;
      window.open(videoUrl, '_blank');
    }
  };

  // Responsive layout handler
  const handleLayoutToggle = () => {
    const currentMode = localStorage.getItem('layoutMode') || 'default';
    const newMode = currentMode === 'default' ? 'compact' : 'default';
    localStorage.setItem('layoutMode', newMode);
    
    // Show layout change message
    setTranscriptStatus(`Switched to ${newMode} layout mode`);
    setTimeout(() => setTranscriptStatus(''), 2000);
    
    // For demo purposes, we'll just show a message
    // In a real app, you'd update the layout state
    console.log(`Layout mode changed to: ${newMode}`);
  };

  const handleSubmit = async (e) => {
    console.log('handleSubmit called with videoId:', videoId);
    e.preventDefault();
    if (!videoId) {
      console.log('No videoId provided, returning early');
      return;
    }

    setLoading(true);
    setError('');
    setTranscript([]);
    setTranscriptProgress(0);
    setOverallProgress(0);
    setProcessingStep('');
    setRetryCount(0);

    try {
      // Step 1: Initializing (10%)
      setProcessingStep('Initializing transcript processing...');
      setOverallProgress(10);
      await new Promise(resolve => setTimeout(resolve, 500));

      // Step 2: Validating video ID (20%)
      setProcessingStep('Validating YouTube video ID...');
      setOverallProgress(20);
      await new Promise(resolve => setTimeout(resolve, 300));

      // Step 3: Check cache or fetch transcript (40%)
      if (isCached) {
        setProcessingStep('Loading transcript from cache...');
        setTranscriptStatus('Found cached transcript - loading instantly!');
      } else {
        setProcessingStep('Fetching transcript from YouTube...');
        setTranscriptStatus('Connecting to YouTube servers...');
      }
      setOverallProgress(40);
      
      let response;
      try {
        response = await fetch(`${API_URL}/api/transcript?video_id=${videoId}`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
          },
          signal: AbortSignal.timeout(300000) // 5 minute timeout
        });
      } catch (networkError) {
        console.error('Network error fetching transcript:', networkError);
        if (networkError.name === 'TimeoutError') {
          throw new Error('Request timeout: The transcript service is taking too long to respond. Please try again.');
        } else if (networkError.name === 'AbortError') {
          throw new Error('Request cancelled: The transcript request was cancelled.');
        } else {
          throw new Error(`Network error: Unable to connect to transcript service. Please ensure the backend server is running on ${API_URL}`);
        }
      }
      
      if (response.ok) {
        // Step 4: Processing transcript data (60%)
        setProcessingStep('Processing transcript data...');
        setOverallProgress(60);
        setTranscriptStatus('Organizing transcript segments...');
        await new Promise(resolve => setTimeout(resolve, 400));

        const data = await response.json();
        console.log('Transcript response data:', data);
        
        // Check if this is a cached response
        if (data.cached) {
          console.log('Transcript loaded from cache:', data);
          setCacheStatus(data);
          setIsCached(true);
        } else {
          setIsCached(false);
        }
        
        // Validate and process transcript data
        let transcriptData = [];
        if (data && typeof data === 'object') {
          if (Array.isArray(data.transcript)) {
            transcriptData = data.transcript;
          } else if (Array.isArray(data)) {
            transcriptData = data;
          } else if (data.text && typeof data.text === 'string') {
            // Handle single text response
            transcriptData = [{
              start: 0,
              end: 0,
              text: data.text
            }];
          }
        }
        
        console.log('Processed transcript data:', transcriptData);
        
        // Debug: Log timestamp ranges
        if (transcriptData.length > 0) {
          const minStart = Math.min(...transcriptData.map(item => item.start));
          const maxEnd = Math.max(...transcriptData.map(item => item.end));
          console.log(`Timestamp range: ${formatTime(minStart)} to ${formatTime(maxEnd)}`);
          console.log(`Total duration: ${formatTime(maxEnd - minStart)}`);
          
          // Check for suspiciously long timestamps (likely backend error)
          if (maxEnd > 3600) { // More than 1 hour
            console.warn('⚠️ Suspicious timestamps detected - likely backend error');
            console.warn('Timestamps exceed 1 hour, this may be a backend processing error');
          }
        }
        
        // Validate and normalize transcript segments
        transcriptData = transcriptData.filter(item => 
          item && 
          typeof item === 'object' && 
          typeof item.text === 'string' && 
          item.text.trim().length > 0
        ).map(item => {
          // Normalize timestamps to ensure they're numbers and in seconds
          let start = item.start;
          let end = item.end;
          
          // Convert to numbers if they're strings
          if (typeof start === 'string') {
            start = parseFloat(start);
          }
          if (typeof end === 'string') {
            end = parseFloat(end);
          }
          
          // Ensure timestamps are valid numbers
          if (isNaN(start) || isNaN(end)) {
            console.warn('Invalid timestamp found:', item);
            return null;
          }
          
          // Detect and fix common timestamp issues
          // If timestamps are suspiciously large (likely milliseconds), convert to seconds
          if (start > 3600 || end > 3600) { // More than 1 hour
            console.warn('⚠️ Large timestamps detected, attempting to convert from milliseconds to seconds');
            start = start / 1000;
            end = end / 1000;
          }
          
          // If timestamps are still too large, try other common conversions
          if (start > 3600 || end > 3600) {
            console.warn('⚠️ Timestamps still large, trying alternative conversion');
            // Sometimes timestamps might be in different units
            start = start / 60; // Try converting from minutes to seconds
            end = end / 60;
          }
          
          // Final check - if still too large, cap at reasonable values
          if (start > 3600 || end > 3600) {
            console.warn('⚠️ Timestamps still too large, capping at reasonable values');
            start = Math.min(start, 3600); // Cap at 1 hour
            end = Math.min(end, 3600);
          }
          
          // Ensure start is not negative and end is greater than start
          if (start < 0) start = 0;
          if (end <= start) end = start + 1;
          
          // Clean up text content using enhanced cleaning function
          let cleanedText = cleanTranscriptText(item.text);
          
          return {
            ...item,
            start: start,
            end: end,
            text: cleanedText
          };
        }).filter(item => item !== null);
        
        // Apply additional timestamp normalization with video duration
        transcriptData = normalizeTimestamps(transcriptData, videoPlayerDuration);
        
        // Log final timestamp ranges after normalization
        if (transcriptData.length > 0) {
          const minStart = Math.min(...transcriptData.map(item => item.start));
          const maxEnd = Math.max(...transcriptData.map(item => item.end));
          console.log(`Final timestamp range: ${formatTime(minStart)} to ${formatTime(maxEnd)}`);
          console.log(`Final duration: ${formatTime(maxEnd - minStart)}`);
        }
        
        // Step 5: Setting transcript (80%)
        setProcessingStep('Setting up transcript display...');
        setOverallProgress(80);
        setTranscriptStatus('Preparing interactive features...');
        await new Promise(resolve => setTimeout(resolve, 300));
        
        setTranscript(transcriptData);
        
        // Step 6: Fetching video metadata (90%)
        setProcessingStep('Fetching video metadata...');
        setOverallProgress(90);
        setTranscriptStatus('Getting video information...');
        
        // Fetch video metadata and store in variables for immediate use
        let fetchedVideoTitle = 'Untitled Video';
        let fetchedChannelName = 'Unknown Channel';
        
        try {
          // Try multiple methods to get video metadata
          
          // Method 1: Try YouTube oEmbed API
          try {
            const metadataResponse = await fetch(`https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoId}&format=json`);
            if (metadataResponse.ok) {
              const metadata = await metadataResponse.json();
              fetchedVideoTitle = metadata.title || fetchedVideoTitle;
              fetchedChannelName = metadata.author_name || fetchedChannelName;
              console.log('✅ Video metadata fetched via oEmbed:', { fetchedVideoTitle, fetchedChannelName });
            }
          } catch (oembedError) {
            console.log('oEmbed API failed, trying alternative method:', oembedError);
          }
          
          // Method 2: Try YouTube Data API v3 if oEmbed fails
          if (fetchedVideoTitle === 'Untitled Video' || fetchedChannelName === 'Unknown Channel') {
            try {
              // This would require a YouTube API key, but we can try a public endpoint
              const dataApiResponse = await fetch(`https://www.youtube.com/watch?v=${videoId}`);
              if (dataApiResponse.ok) {
                const html = await dataApiResponse.text();
                
                // Extract title from HTML
                const titleMatch = html.match(/<title>([^<]+)<\/title>/);
                if (titleMatch && titleMatch[1]) {
                  fetchedVideoTitle = titleMatch[1].replace(' - YouTube', '').trim();
                }
                
                // Extract channel name from HTML
                const channelMatch = html.match(/"ownerText":\s*"([^"]+)"/);
                if (channelMatch && channelMatch[1]) {
                  fetchedChannelName = channelMatch[1].trim();
                }
                
                console.log('✅ Video metadata extracted from HTML:', { fetchedVideoTitle, fetchedChannelName });
              }
            } catch (htmlError) {
              console.log('HTML parsing failed:', htmlError);
            }
          }
          
          // Method 3: Try to extract from video ID if all else fails
          if (fetchedVideoTitle === 'Untitled Video') {
            fetchedVideoTitle = `Video ${videoId.substring(0, 8)}...`;
          }
          if (fetchedChannelName === 'Unknown Channel') {
            fetchedChannelName = 'YouTube Channel';
          }
          
          // Update state for UI display
          setVideoTitle(fetchedVideoTitle);
          setChannelName(fetchedChannelName);
          
        } catch (metadataError) {
          console.log('All metadata fetching methods failed:', metadataError);
          fetchedVideoTitle = `Video ${videoId.substring(0, 8)}...`;
          fetchedChannelName = 'YouTube Channel';
          setVideoTitle(fetchedVideoTitle);
          setChannelName(fetchedChannelName);
        }
        
        // Step 7: Finalizing (100%)
        setProcessingStep('Finalizing...');
        setOverallProgress(100);
        setTranscriptStatus('Saving to history...');
        await new Promise(resolve => setTimeout(resolve, 200));
        
        // Save to history if transcript is successful
        if (transcriptData.length > 0) {
          saveTranscriptToHistory({
            videoId,
            transcript: transcriptData,
            videoTitle: fetchedVideoTitle,
            channelName: fetchedChannelName,
            timestamp: Date.now()
          });
        } else {
          console.warn('No valid transcript data received');
          setError('No transcript data available for this video. The video may not have captions.');
        }
        
        // Success completion
        setTranscriptStatus('Transcript ready!');
        
      } else {
        let errorMessage = 'Failed to fetch transcript';
        if (response.status === 404) {
          errorMessage = `Transcript not found: The video "${videoId}" may not have captions available. Please try a different video.`;
        } else if (response.status === 500) {
          errorMessage = `Server error: The transcript service encountered an internal error. Please try again later.`;
        } else if (response.status === 403) {
          errorMessage = `Access denied: The video may be private or restricted. Please try a different video.`;
        } else if (response.status === 429) {
          errorMessage = `Rate limit exceeded: Too many requests. Please wait a moment and try again.`;
        } else {
          errorMessage = `HTTP ${response.status}: ${response.statusText}`;
        }
        throw new Error(errorMessage);
      }
    } catch (error) {
      console.error('Transcript processing error:', error);
      
      // Check if it's a network/backend error and try fallback
      if (error.message.includes('Network error') || error.message.includes('Unable to connect')) {
        console.log('Backend unavailable, trying fallback transcript generation...');
        try {
          // Fallback: Generate a mock transcript for demonstration
          const mockTranscript = generateMockTranscript(videoId);
          setTranscript(mockTranscript);
          
          // Fetch video metadata for fallback mode
          let fallbackVideoTitle = `Demo Video ${videoId.substring(0, 8)}`;
          let fallbackChannelName = 'Demo Channel';
          
          try {
            const metadataResponse = await fetch(`https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoId}&format=json`);
            if (metadataResponse.ok) {
              const metadata = await metadataResponse.json();
              fallbackVideoTitle = metadata.title || fallbackVideoTitle;
              fallbackChannelName = metadata.author_name || fallbackChannelName;
            }
          } catch (metadataError) {
            console.log('Metadata fetch failed in fallback mode:', metadataError);
          }
          
          // Update state for UI display
          setVideoTitle(fallbackVideoTitle);
          setChannelName(fallbackChannelName);
          
          // Save to history with proper metadata
          saveTranscriptToHistory({
            videoId,
            transcript: mockTranscript,
            videoTitle: fallbackVideoTitle,
            channelName: fallbackChannelName,
            timestamp: Date.now()
          });
          
          setTranscriptStatus('Using demo transcript (backend unavailable)');
          setTimeout(() => {
            setTranscriptStatus('');
          }, 2000);
          return;
        } catch (fallbackError) {
          console.error('Fallback also failed:', fallbackError);
        }
      }
      
      setError(`Failed to fetch transcript: ${error.message}`);
      setTranscriptStatus('Processing failed');
      
      // Show error recovery suggestions
    } finally {
      setLoading(false);
      setIsProcessing(false);
    }
  };

  // YouTube API Integration - Enhanced video player functionality
  const [playerReady, setPlayerReady] = useState(false);
  const [videoPlayerTime, setVideoPlayerTime] = useState(0);
  const [videoPlayerDuration, setVideoPlayerDuration] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);
  const [volume, setVolume] = useState(1);
  const [quality, setQuality] = useState('auto');
  const [captionsEnabled, setCaptionsEnabled] = useState(false);
  const [captionsLanguage, setCaptionsLanguage] = useState('en');

  // YouTube Player API integration
  useEffect(() => {
    if (videoId && window.YT) {
      const loadYouTubeAPI = () => {
        if (window.YT && window.YT.Player) {
          const player = new window.YT.Player('youtube-player', {
            height: '100%',
            width: '100%',
            videoId: videoId,
            playerVars: {
              autoplay: 0,
              controls: 1,
              modestbranding: 1,
              rel: 0,
              showinfo: 0,
              cc_load_policy: 1,
              cc_lang_pref: captionsLanguage,
              iv_load_policy: 3,
              fs: 1,
              playsinline: 1,
              origin: window.location.origin
            },
            events: {
              onReady: (event) => {
                setPlayerReady(true);
                const duration = event.target.getDuration();
                setVideoPlayerDuration(duration);
                setVolume(event.target.getVolume());
                console.log('YouTube Player Ready - Duration:', duration);
                
                // Re-normalize transcript timestamps if they exist and exceed video duration
                if (transcript && transcript.length > 0) {
                  const maxTimestamp = Math.max(...transcript.map(item => item.end));
                  if (maxTimestamp > duration * 1.1) {
                    console.warn('⚠️ Re-normalizing transcript timestamps to match video duration');
                    const normalizedTranscript = normalizeTimestamps(transcript, duration);
                    setTranscript(normalizedTranscript);
                  }
                }
              },
              onStateChange: (event) => {
                const state = event.target.getPlayerState();
                setIsVideoPlaying(state === 1);
                if (state === 1) {
                  // Start time tracking when playing
                  startVideoTimeTracking();
                } else {
                  // Stop time tracking when paused/stopped
                  stopVideoTimeTracking();
                }
              },
              onError: (event) => {
                console.error('YouTube Player Error:', event.data);
                setError(`Video playback error: ${getYouTubeErrorMessage(event.data)}`);
              }
            }
          });

          // Store player reference for external control
          window.youtubePlayer = player;
        }
      };

      // Load YouTube API if not already loaded
      if (!window.YT) {
        const tag = document.createElement('script');
        tag.src = 'https://www.youtube.com/iframe_api';
        const firstScriptTag = document.getElementsByTagName('script')[0];
        firstScriptTag.parentNode.insertBefore(tag, firstScriptTag);
        
        window.onYouTubeIframeAPIReady = loadYouTubeAPI;
      } else {
        loadYouTubeAPI();
      }
    }
  }, [videoId, captionsLanguage]);

  // Real-time time tracking for video playback
  let videoTimeTrackingInterval;
  const startVideoTimeTracking = () => {
    if (videoTimeTrackingInterval) clearInterval(videoTimeTrackingInterval);
    videoTimeTrackingInterval = setInterval(() => {
      if (window.youtubePlayer && window.youtubePlayer.getCurrentTime) {
        const time = window.youtubePlayer.getCurrentTime();
        setVideoPlayerTime(time);
        
      }
    }, 500); // Changed to 500ms for better performance
  };

  const stopVideoTimeTracking = () => {
    if (videoTimeTrackingInterval) {
      clearInterval(videoTimeTrackingInterval);
      videoTimeTrackingInterval = null;
    }
  };

  // Auto-scroll transcript to current time
  const autoScrollToCurrentVideoTime = (currentTime) => {
    if (!transcript || transcript.length === 0) return;
    
    // Find the segment that contains the current time
    const currentSegment = transcript.find(segment => 
      currentTime >= segment.start && currentTime <= (segment.end || (segment.start + 3))
    );
    
    if (currentSegment) {
      const segmentElement = document.getElementById(`segment-${currentSegment.start}`);
      if (segmentElement) {
        // Auto-scroll to current segment
        segmentElement.scrollIntoView({
          behavior: 'smooth',
          block: 'center'
        });
        
        // Update active segment state
        const segmentIndex = transcript.findIndex(seg => seg.start === currentSegment.start);
        setActiveSegment(segmentIndex);
        
      }
    }
  };



  // YouTube error message mapping
  const getYouTubeErrorMessage = (errorCode) => {
    const errorMessages = {
      2: 'Invalid video ID or video not found',
      5: 'HTML5 player error - try refreshing the page',
      100: 'Video not found or removed',
      101: 'Video not embeddable',
      150: 'Video not embeddable'
    };
    return errorMessages[errorCode] || 'Unknown playback error';
  };

  // Enhanced Local Storage with compression and error handling
  const [storageQuota, setStorageQuota] = useState(0);
  const [storageUsed, setStorageUsed] = useState(0);

  // Check storage quota and usage
  useEffect(() => {
    if ('storage' in navigator && 'estimate' in navigator.storage) {
      navigator.storage.estimate().then(estimate => {
        setStorageQuota(estimate.quota);
        setStorageUsed(estimate.usage);
      });
    }
  }, []);

  // Enhanced save function with compression and error handling
  const saveTranscriptToHistory = (transcriptData) => {
    try {
      console.log('💾 Saving transcript to history with metadata:', {
        videoId: transcriptData.videoId,
        videoTitle: transcriptData.videoTitle,
        channelName: transcriptData.channelName
      });
      
      const existingHistory = JSON.parse(localStorage.getItem('transcriptHistory') || '[]');
      
      // Compress transcript data to save space
      const compressedData = {
        ...transcriptData,
        transcript: transcriptData.transcript?.slice(0, 1000), // Limit transcript length
        timestamp: Date.now(),
        size: JSON.stringify(transcriptData).length
      };
      
      // Remove any existing entry with the same videoId to prevent duplicates
      const filteredHistory = existingHistory.filter(item => item.videoId !== transcriptData.videoId);
      
      // Add the new entry at the beginning and keep only 50 items
      const newHistory = [compressedData, ...filteredHistory.slice(0, 49)];
      
      // Immediately update local state to show the history card instantly
      setTranscriptHistory(prev => {
        const filteredPrev = prev.filter(item => item.videoId !== transcriptData.videoId);
        return [compressedData, ...filteredPrev.slice(0, 49)];
      });
      
      // Try to save with error handling
      try {
        localStorage.setItem('transcriptHistory', JSON.stringify(newHistory));
        setTranscriptStatus('Transcript saved to history');
        setTimeout(() => setTranscriptStatus(''), 2000);
        
        // Update storage usage
        if ('storage' in navigator && 'estimate' in navigator.storage) {
          navigator.storage.estimate().then(estimate => {
            setStorageUsed(estimate.usage);
          });
        }
      } catch (storageError) {
        if (storageError.name === 'QuotaExceededError') {
          // Clear old items and try again
          const reducedHistory = newHistory.slice(0, 25);
          localStorage.setItem('transcriptHistory', JSON.stringify(reducedHistory));
          
          // Update local state with reduced history
          setTranscriptHistory(prev => {
            const filteredPrev = prev.filter(item => item.videoId !== transcriptData.videoId);
            return [compressedData, ...filteredPrev.slice(0, 24)];
          });
          
          setTranscriptStatus('Storage full - old transcripts cleared');
        } else {
          throw storageError;
        }
      }
    } catch (error) {
      console.error('Error saving transcript:', error);
      setTranscriptStatus('Failed to save transcript');
    }
  };

  // Enhanced load function with error recovery
  const loadTranscriptFromHistory = (item) => {
    try {
      setVideoId(item.videoId);
      setTranscript(item.transcript || []);
      setVideoTitle(item.videoTitle || '');
      setChannelName(item.channelName || '');
      setError('');
      setTranscriptStatus('Transcript loaded from history');
      
      // Update current time if available
      if (item.currentTime) {
        setVideoPlayerTime(item.currentTime);
        // Seek to saved time if player is ready
        if (window.youtubePlayer && window.youtubePlayer.seekTo) {
          window.youtubePlayer.seekTo(item.currentTime);
        }
      }
      
      setTimeout(() => setTranscriptStatus(''), 2000);
    } catch (error) {
      console.error('Error loading transcript:', error);
      setError('Failed to load transcript from history');
    }
  };

  // Enhanced delete function with confirmation
  const deleteTranscriptFromHistory = (index) => {
    try {
      const existingHistory = JSON.parse(localStorage.getItem('transcriptHistory') || '[]');
      const deletedItem = existingHistory[index];
      
      // Remove item from history
      const newHistory = existingHistory.filter((_, i) => i !== index);
      localStorage.setItem('transcriptHistory', JSON.stringify(newHistory));
      
      // Update transcript history state
      setTranscriptHistory(newHistory);
      
      // Show confirmation message
      setTranscriptStatus(`Deleted: ${deletedItem.videoTitle || 'Transcript'}`);
      setTimeout(() => setTranscriptStatus(''), 2000);
      
      // Update storage usage
      if ('storage' in navigator && 'estimate' in navigator.storage) {
        navigator.storage.estimate().then(estimate => {
          setStorageUsed(estimate.usage);
        });
      }
    } catch (error) {
      console.error('Error deleting transcript:', error);
      setTranscriptStatus('Failed to delete transcript');
    }
  };

  // Performance optimization - Debounced search
  const [searchDebounceTimer, setSearchDebounceTimer] = useState(null);
  const debouncedSearch = (searchTerm) => {
    if (searchDebounceTimer) clearTimeout(searchDebounceTimer);
    const timer = setTimeout(() => {
      setHistorySearch(searchTerm);
    }, 300);
    setSearchDebounceTimer(timer);
  };

  // Enhanced error handling with retry logic
  const [retryAttempts, setRetryAttempts] = useState(0);
  const maxRetryAttempts = 3;

  const retryWithBackoff = async (operation, delay = 1000) => {
    try {
      return await operation();
    } catch (error) {
      if (retryAttempts < maxRetryAttempts) {
        setRetryAttempts(prev => prev + 1);
        await new Promise(resolve => setTimeout(resolve, delay * Math.pow(2, retryAttempts)));
        return retryWithBackoff(operation, delay);
      }
      throw error;
    }
  };

  // Real-time performance monitoring
  const [performanceMetrics, setPerformanceMetrics] = useState({
    renderTime: 0,
    memoryUsage: 0,
    networkLatency: 0
  });

  useEffect(() => {
    // Monitor render performance
    const startTime = performance.now();
    const observer = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (entry.entryType === 'measure') {
          setPerformanceMetrics(prev => ({
            ...prev,
            renderTime: entry.duration
          }));
        }
      }
    });
    observer.observe({ entryTypes: ['measure'] });

    // Monitor memory usage
    if ('memory' in performance) {
      const updateMemoryUsage = () => {
        setPerformanceMetrics(prev => ({
          ...prev,
          memoryUsage: performance.memory.usedJSHeapSize / 1024 / 1024 // Convert to MB
        }));
      };
      
      const memoryInterval = setInterval(updateMemoryUsage, 5000);
      updateMemoryUsage(); // Initial call
      
      return () => {
        observer.disconnect();
        clearInterval(memoryInterval);
      };
    }

    return () => observer.disconnect();
  }, []);

  // Enhanced network monitoring
  const [networkStatus, setNetworkStatus] = useState({
    online: navigator.onLine,
    connectionType: 'unknown',
    downlink: 0,
    rtt: 0
  });

  useEffect(() => {
    const updateNetworkInfo = () => {
      if ('connection' in navigator) {
        const connection = navigator.connection;
        setNetworkStatus({
          online: navigator.onLine,
          connectionType: connection.effectiveType || 'unknown',
          downlink: connection.downlink || 0,
          rtt: connection.rtt || 0
        });
      } else {
        setNetworkStatus(prev => ({
          ...prev,
          online: navigator.onLine
        }));
      }
    };

    window.addEventListener('online', updateNetworkInfo);
    window.addEventListener('offline', updateNetworkInfo);
    
    if ('connection' in navigator) {
      navigator.connection.addEventListener('change', updateNetworkInfo);
    }

    updateNetworkInfo(); // Initial call

    return () => {
      window.removeEventListener('online', updateNetworkInfo);
      window.removeEventListener('offline', updateNetworkInfo);
      if ('connection' in navigator) {
        navigator.connection.removeEventListener('change', updateNetworkInfo);
      }
    };
  }, []);

  // Advanced caching and optimization (removed duplicate declaration)

  useEffect(() => {
    // Calculate cache statistics
    const updateCacheStatus = () => {
      try {
        const history = JSON.parse(localStorage.getItem('transcriptHistory') || '[]');
        const totalSize = new Blob([JSON.stringify(history)]).size;
        
        setCacheStatus({
          transcriptsCached: history.length,
          storageUsed: totalSize / 1024 / 1024, // Convert to MB
          cacheHitRate: history.length > 0 ? 85 : 0 // Simulated hit rate
        });
      } catch (error) {
        console.error('Error updating cache status:', error);
      }
    };

    updateCacheStatus();
    const interval = setInterval(updateCacheStatus, 10000); // Update every 10 seconds

    return () => clearInterval(interval);
  }, []);

  // Enhanced scroll optimization
  const [scrollMetrics, setScrollMetrics] = useState({
    scrollPosition: 0,
    scrollDirection: 'none',
    scrollSpeed: 0
  });

  useEffect(() => {
    let lastScrollTop = 0;
    let scrollTimeout;

    const handleScroll = () => {
      const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
      const scrollDirection = scrollTop > lastScrollTop ? 'down' : 'up';
      const scrollSpeed = Math.abs(scrollTop - lastScrollTop);

      setScrollMetrics({
        scrollPosition: scrollTop,
        scrollDirection,
        scrollSpeed
      });

      lastScrollTop = scrollTop;

      // Clear timeout and set new one for scroll end detection
      clearTimeout(scrollTimeout);
      scrollTimeout = setTimeout(() => {
        setScrollMetrics(prev => ({ ...prev, scrollSpeed: 0 }));
      }, 150);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      clearTimeout(scrollTimeout);
    };
  }, []);

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #0f1419 0%, #1a2332 100%)', color: '#fff', position: 'relative', overflow: 'hidden' }}>
      {/* Enhanced Header & Branding */}
      <div className="top-bar" style={{ 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'space-between', 
        width: '100%',
        padding: '20px 40px',
        position: 'relative',
        zIndex: 10
      }}>
        {/* Logo and Branding */}
        <div 
          className="logo" 
          style={{ 
            textAlign: 'left', 
            margin: 0, 
            padding: '0 24px 0 0', 
            position: 'relative',
            cursor: 'pointer',
            transition: 'transform 0.2s ease',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-start'
          }}
          onClick={onBack}
          onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.05)'}
          onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
          title="Click to go to homepage"
        >
          {/* Script AI Title */}
          <div 
            className="script-ai-title"
            style={{ 
            fontSize: 'clamp(24px, 4vw, 32px)',
            fontWeight: 800, 
            color: '#ef4444',
            textTransform: 'uppercase', 
            letterSpacing: -0.5,
            marginBottom: '4px',
            marginLeft: '-20px',
            lineHeight: '1',
            whiteSpace: 'nowrap'
          }}>
            Script AI
          </div>
        </div>

        {/* Back to Home Button */}
        <button 
          className="script-ai-back-button"
          onClick={onBack}
          style={{ 
            padding: '10px 24px', 
            fontSize: 16, 
            fontWeight: 700, 
            background: '#ff4757', 
            color: '#fff', 
            border: 'none', 
            borderRadius: 8, 
            cursor: 'pointer', 
            zIndex: 10, 
            boxShadow: '0 4px 20px rgba(255, 71, 87, 0.3)',
            transition: 'transform 0.2s'
          }}
          onMouseEnter={(e) => e.target.style.transform = 'translateY(-2px)'}
          onMouseLeave={(e) => e.target.style.transform = 'translateY(0)'}
        >
          Back to Home
        </button>
      </div>

      {/* Main Content */}
      <div style={{ maxWidth: '1400px', margin: '0 auto', padding: '0px 16px' }}>
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
        </div>

        <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '32px' }}>
             {/* Form Panel */}
             <div>
               <div style={{ padding: '32px' }}>
                <form 
                  className="script-ai-url-form"
                  onSubmit={(e) => {
                  console.log('Form onSubmit event triggered');
                  console.log('Form data:', e.target);
                  console.log('VideoId from form:', videoId);
                  handleSubmit(e);
                  }} 
                  style={{ marginBottom: '32px' }}>
                  <div style={{ display: 'flex', gap: '16px', alignItems: 'center', marginLeft: '320px', marginTop: '-130px' }}>
                    {/* Enhanced Search Bar */}
                    <input
                      type="text"
                      placeholder="Paste a YouTube video URL..."
                      value={urlInput}
                      onChange={(e) => {
                        console.log('Input changed:', e.target.value);
                        setUrlInput(e.target.value);
                        const extractedId = extractYouTubeId(e.target.value);
                        console.log('Extracted video ID:', extractedId);
                        setVideoId(extractedId);
                      }}
                      onClick={(e) => {
                        console.log('Input clicked');
                        e.target.focus();
                      }}
                      onFocus={(e) => {
                        console.log('Input focused');
                        e.target.style.border = '2px solid rgba(239, 68, 68, 0.8)';
                        e.target.style.backgroundColor = 'rgba(255,255,255,0.12)';
                        e.target.style.boxShadow = '0 8px 30px rgba(239, 68, 68, 0.2)';
                        e.target.style.transform = 'scale(1.02)';
                      }}
                      onBlur={(e) => {
                        console.log('Input blurred');
                        e.target.style.border = '2px solid rgba(255,255,255,0.2)';
                        e.target.style.backgroundColor = 'rgba(255,255,255,0.08)';
                        e.target.style.boxShadow = '0 4px 20px rgba(0,0,0,0.1)';
                        e.target.style.transform = 'scale(1)';
                      }}
                      style={{
                        flex: 0.5,
                        padding: '10px 24px',
                        border: '2px solid rgba(255,255,255,0.2)',
                        borderRadius: '16px',
                        fontSize: '18px',
                        backgroundColor: 'rgba(255,255,255,0.08)',
                        color: '#fff',
                        outline: 'none',
                        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                        minHeight: '32px',
                        boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
                        zIndex: 10,
                        position: 'relative'
                      }}
                    />
                  </div>
                  
                </form>


                      {error && (
                        <div style={{
                          backgroundColor: 'rgba(239, 68, 68, 0.1)',
                    border: '1px solid rgba(239, 68, 68, 0.3)',
                    color: '#ef4444',
                    padding: '16px',
                    borderRadius: '12px',
                    marginBottom: '24px',
                    textAlign: 'left'
                  }}>
                    {error}
                  </div>
                )}

                {/* Enhanced Video Player Interface */}
                <div style={{ 
                  marginBottom: '32px',
                  padding: '24px'
                }}>
                  
                  <div 
                    className="script-ai-video-transcript-container"
                    style={{
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    width: '100%',
                    maxWidth: 'clamp(640px, 90vw, 1440px)',
                    margin: '0 auto',
                    padding: '16px',
                    gap: '20px'
                  }}>
                    {/* Video Box */}
                    <div 
                      className="script-ai-video-box"
                      style={{
                      flex: 1,
                      maxWidth: 'clamp(370px, 45vw, 770px)',
                      height: 'clamp(180px, 56.25vw, 405px)',
                      borderRadius: '16px',
                      border: 'none',
                      padding: '16px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}>
                      {console.log('Current videoId state:', videoId)}
                      {videoId ? (
                        <div style={{
                          width: '100%',
                          height: '100%',
                          overflow: 'hidden',
                          position: 'relative',
                          transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
                          transform: 'scale(1)',
                          borderRadius: '12px'
                        }}
                        >
                          <iframe
                            src={`https://www.youtube.com/embed/${videoId}?rel=0&modestbranding=1&showinfo=0&controls=1&autoplay=0`}
                            width="100%"
                            height="100%"
                            frameBorder="0"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen
                            style={{
                              backgroundColor: '#000',
                              borderRadius: '12px'
                            }}
                            title="YouTube Video Player"
                          />
                        </div>
                      ) : (
                        <div style={{
                          width: '100%',
                          height: '100%',
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'center',
                          alignItems: 'center',
                          gap: '16px',
                          transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
                          borderRadius: '12px',
                          background: 'linear-gradient(135deg, rgba(255, 71, 87, 0.1) 0%, rgba(255, 71, 87, 0.05) 100%)',
                          border: '2px dashed rgba(255, 71, 87, 0.4)'
                        }}
                        >
                          <div style={{
                            fontSize: 'clamp(48px, 8vw, 64px)',
                            color: '#ff4757',
                            marginBottom: '12px',
                            filter: 'drop-shadow(0 4px 8px rgba(255, 71, 87, 0.3))',
                            transition: 'all 0.3s ease'
                          }}>
                            ▶
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Right Box - Transcript Display */}
                    <div 
                      className="script-ai-transcript-box"
                      style={{
                      flex: 0.5,
                      maxWidth: 'clamp(160px, 22.5vw, 360px)',
                      height: 'clamp(180px, 56.25vw, 405px)',
                      borderRadius: '16px',
                      padding: '16px',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'flex-start',
                      gap: '16px',
                      overflow: 'hidden',
                      border: '2px solid rgba(255, 71, 87, 0.8)',
                      background: 'linear-gradient(135deg, rgba(255, 71, 87, 0.1) 0%, rgba(255, 71, 87, 0.05) 100%)'
                    }}>
                      {videoId ? (
                        <>
                      
                      
                          {loading ? (
                      <div style={{
                              display: 'flex',
                              flexDirection: 'column',
                              alignItems: 'center',
                              gap: '12px',
                              color: '#a0aec0'
                            }}>
                              <div style={{
                                width: '24px',
                                height: '24px',
                                border: '2px solid #ef4444',
                                borderTop: '2px solid transparent',
                                borderRadius: '50%',
                                animation: 'spin 1s linear infinite'
                              }}></div>
                              <div style={{ fontSize: '14px', textAlign: 'center' }}>
                                Loading transcript...
                              </div>
                            </div>
                          ) : transcript.length > 0 ? (
                            <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column' }}>
                              
                              <div 
                                className="transcript-scrollbar"
                                style={{
                                  width: '100%',
                                  flex: 1,
                                  overflowY: 'auto',
                                  padding: '8px',
                                  backgroundColor: 'rgba(0, 0, 0, 0.2)',
                                  borderRadius: '8px',
                                  border: 'none'
                                }}>
                              {transcript.map((item, index) => (
                                <div 
                                  key={index} 
                                  id={`segment-compact-${item.start}`}
                                  style={{
                                    marginBottom: '8px',
                                    padding: '6px 8px',
                                    backgroundColor: 'rgba(255, 255, 255, 0.05)',
                                    borderRadius: '6px',
                                    fontSize: '12px',
                                    lineHeight: '1.4',
                                    color: '#e2e8f0',
                                    cursor: 'pointer',
                                    transition: 'all 0.2s ease'
                                  }}
                                onClick={() => {
                                  setCurrentTime(item.start);
                                  setActiveSegment(index);
                                }}>
                                  <div style={{
                                    fontSize: '10px',
                                    color: '#94a3b8',
                                    marginBottom: '2px'
                                  }}>
                                    {formatTime(item.start)}
                                  </div>
                                  <div>{cleanTranscriptText(item.text)}</div>
                                </div>
                              ))}
                              </div>
                            </div>
                          ) : error ? (
                            <div style={{
                              color: '#ef4444',
                        fontSize: '14px',
                            textAlign: 'center',
                              padding: '12px'
                            }}>
                              {error}
                            </div>
                          ) : (
                            <div style={{
                        color: '#a0aec0',
                              fontSize: '14px',
                        textAlign: 'center',
                              padding: '12px'
                      }}>
                              No transcript available
                      </div>
                          )}
                        </>
                      ) : (
                        <>
                      <div style={{
                        fontSize: '16px',
                        color: '#ff6b6b',
                        textAlign: 'center',
                        fontWeight: '600',
                        textShadow: '0 2px 4px rgba(0, 0, 0, 0.3)'
                      }}>
                        Transcripts will appear here
                      </div>
                        </>
                      )}
                    </div>
                  </div>
                      </div>
                      
                {/* Copy and Download Buttons - Outside transcript display */}
                {videoId && transcript.length > 0 && (
                      <div 
                        className="script-ai-copy-download-buttons"
                        style={{
                          display: 'flex',
                    gap: '12px',
                    marginTop: '-59px',
                    marginLeft: '0px',
                          justifyContent: 'center'
                        }}>
                          <button
                            onClick={async () => {
                              try {
                                const transcriptText = transcript.map(item => item.text).join(' ');
                                await navigator.clipboard.writeText(transcriptText);
                                setTranscriptStatus('Transcript copied to clipboard!');
                                setTimeout(() => setTranscriptStatus(''), 2000);
                              } catch (err) {
                                console.error('Failed to copy transcript:', err);
                                setTranscriptStatus('Failed to copy transcript');
                                setTimeout(() => setTranscriptStatus(''), 2000);
                              }
                            }}
                            style={{
                              background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
                              color: '#ffffff',
                              border: 'none',
                        borderRadius: '8px',
                        padding: '10px 20px',
                        fontSize: '14px',
                              fontWeight: '600',
                              cursor: 'pointer',
                              transition: 'all 0.2s ease',
                              display: 'flex',
                              alignItems: 'center',
                        gap: '6px'
                            }}
                            onMouseEnter={(e) => {
                              e.target.style.background = 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)';
                              e.target.style.transform = 'scale(1.05)';
                            }}
                            onMouseLeave={(e) => {
                              e.target.style.background = 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)';
                              e.target.style.transform = 'scale(1)';
                            }}
                          >
                            Copy
                          </button>
                          
                          <button
                            onClick={() => {
                              try {
                                const transcriptText = transcript.map(item => item.text).join(' ');
                                
                                // Set global variables for PDF generation
                                window.videoTitle = videoTitle;
                                window.channelName = channelName;
                                window.setTranscriptStatus = setTranscriptStatus;
                                
                                // Create PDF content using jsPDF
                                const { jsPDF } = window.jspdf || {};
                                if (!jsPDF) {
                                  // Fallback: Load jsPDF dynamically
                                  const script = document.createElement('script');
                                  script.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
                                  script.onload = () => {
                                    const { jsPDF: PDF } = window.jspdf;
                                    generatePDF(PDF, transcriptText);
                                  };
                                  document.head.appendChild(script);
                                  return;
                                }
                                
                                generatePDF(jsPDF, transcriptText);
                                
                              } catch (err) {
                                console.error('Failed to download transcript:', err);
                                setTranscriptStatus('Failed to download transcript');
                                setTimeout(() => setTranscriptStatus(''), 2000);
                              }
                            }}
                            style={{
                              background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                              color: '#ffffff',
                              border: 'none',
                        borderRadius: '8px',
                        padding: '10px 20px',
                        fontSize: '14px',
                              fontWeight: '600',
                              cursor: 'pointer',
                              transition: 'all 0.2s ease',
                              display: 'flex',
                              alignItems: 'center',
                        gap: '6px'
                            }}
                            onMouseEnter={(e) => {
                              e.target.style.background = 'linear-gradient(135deg, #059669 0%, #047857 100%)';
                              e.target.style.transform = 'scale(1.05)';
                            }}
                            onMouseLeave={(e) => {
                              e.target.style.background = 'linear-gradient(135deg, #10b981 0%, #059669 100%)';
                              e.target.style.transform = 'scale(1)';
                            }}
                          >
                            Download
                          </button>
                        </div>
                      )}

                {/* Enhanced Transcript History System */}
                <div 
                  className="script-ai-history-box"
                  style={{ 
                  marginBottom: '32px',
                  padding: '24px'
                }}>
                  <h3 style={{ 
                    fontSize: 'clamp(20px, 4vw, 28px)', 
                    fontWeight: '700', 
                    color: '#ef4444', 
                    marginBottom: '24px',
                    marginTop: '-80px',
                    textAlign: 'left',
                    fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                    textShadow: '0 2px 4px rgba(0, 0, 0, 0.3)',
                    letterSpacing: '0.5px'
                  }}>
                    History
                  </h3>
                  
                  {/* History Cards Container */}
                  <div style={{
                    width: '100%',
                    minHeight: '200px',
                    borderRadius: '16px',
                    marginBottom: '24px',
                    padding: '20px',
                    border: '2px solid rgba(239, 68, 68, 0.3)',
                    background: 'linear-gradient(135deg, rgba(255,255,255,0.05) 0%, rgba(255,255,255,0.02) 100%)',
                    boxShadow: '0 4px 16px rgba(0, 0, 0, 0.1), inset 0 1px 0 rgba(255,255,255,0.1)'
                  }}>
                    {transcriptHistory.length > 0 ? (
                      <div 
                        className={`transcript-history-scroll ${filteredTranscriptHistory.length > 5 ? 'scrollable' : 'no-scroll'}`}
                        style={{
                        display: 'flex',
                        gap: '20px',
                        overflowX: filteredTranscriptHistory.length > 5 ? 'auto' : 'visible',
                        paddingBottom: '16px',
                        scrollbarWidth: 'thin',
                        scrollbarColor: 'rgba(239, 68, 68, 0.6) rgba(0,0,0,0.1)',
                        width: filteredTranscriptHistory.length > 5 ? 'calc(5 * 220px)' : '100%',
                        minWidth: '0'
                      }}
                      >
                        {filteredTranscriptHistory.map((item, index) => (
                          <div
                            key={index}
                            style={{
                              width: '200px',
                              minWidth: '200px',
                              flexShrink: 0,
                              padding: '12px',
                              transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
                              cursor: 'pointer',
                              position: 'relative',
                              border: '2px solid #ef4444',
                              borderRadius: '8px',
                              outline: 'none'
                            }}
                            onClick={() => loadTranscriptFromHistory(item)}
                          >
                            {/* Delete Button */}
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                deleteTranscriptFromHistory(index);
                              }}
                              style={{
                                position: 'absolute',
                                top: '8px',
                                right: '8px',
                                background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
                                color: '#fff',
                                border: 'none',
                                borderRadius: '50%',
                                width: '20px',
                                height: '20px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                cursor: 'pointer',
                                fontSize: '12px',
                                fontWeight: '600',
                                transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                                zIndex: 10,
                                boxShadow: '0 2px 8px rgba(239, 68, 68, 0.4)'
                              }}
                              onMouseEnter={(e) => {
                                e.target.style.background = 'linear-gradient(135deg, #dc2626 0%, #b91c1c 100%)';
                                e.target.style.transform = 'scale(1.15) rotate(90deg)';
                                e.target.style.boxShadow = '0 6px 16px rgba(239, 68, 68, 0.6)';
                              }}
                              onMouseLeave={(e) => {
                                e.target.style.background = 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)';
                                e.target.style.transform = 'scale(1) rotate(0deg)';
                                e.target.style.boxShadow = '0 4px 12px rgba(239, 68, 68, 0.4)';
                              }}
                            >
                              ×
                            </button>

                            {/* Video Title */}
                            <h4 style={{
                              fontSize: 'clamp(13px, 2.2vw, 16px)',
                              fontWeight: '800',
                              color: '#ffffff',
                              marginBottom: '6px',
                              lineHeight: '1.3',
                              paddingRight: '24px',
                              fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                              textShadow: '0 2px 4px rgba(0, 0, 0, 0.4)',
                              letterSpacing: '0.2px',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap'
                            }}>
                              {(() => {
                                const title = item.videoTitle || `Video ${item.videoId?.substring(0, 8)}...` || 'Untitled Video';
                                const words = title.split(' ');
                                return words.length > 3 ? words.slice(0, 3).join(' ') + '...' : title;
                              })()}
                            </h4>

                            {/* Author/Channel Name */}
                            <div style={{
                              fontSize: 'clamp(11px, 1.8vw, 13px)',
                              color: '#ff6b6b',
                              marginBottom: '4px',
                              fontWeight: '700',
                              fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '4px',
                              textShadow: '0 1px 2px rgba(0, 0, 0, 0.3)',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap'
                            }}>
                              <span style={{ color: '#94a3b8', fontSize: '10px' }}>by</span>
                              {item.channelName || 'YouTube Channel'}
                            </div>

                            {/* Script AI Badge */}
                            <div style={{
                              fontSize: 'clamp(9px, 1.2vw, 10px)',
                              color: '#ef4444',
                              fontWeight: '600',
                              fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                              textTransform: 'uppercase',
                              letterSpacing: '0.5px',
                              marginBottom: '8px',
                              opacity: '0.8'
                            }}>
                              Script AI
                            </div>


                            {/* Load Video Button */}
                            <div
                              onClick={(e) => {
                                e.stopPropagation();
                                console.log('Loading video and transcript from history:', item);
                                // Load the video and transcript
                                setVideoId(item.videoId);
                                setTranscript(item.transcript || []);
                                setVideoTitle(item.videoTitle || '');
                                setChannelName(item.channelName || '');
                                setError('');
                                setTranscriptStatus('Video and transcript loaded from history');
                                setTimeout(() => setTranscriptStatus(''), 2000);
                              }}
                              style={{
                                background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
                                color: '#ffffff',
                                padding: '6px 10px',
                                borderRadius: '6px',
                                cursor: 'pointer',
                                textAlign: 'center',
                                fontSize: '11px',
                                fontWeight: '600',
                                transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                                boxShadow: '0 2px 8px rgba(239, 68, 68, 0.4)',
                                border: '1px solid rgba(255, 255, 255, 0.1)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '4px',
                                position: 'relative',
                                overflow: 'hidden',
                                marginTop: '4px',
                                outline: 'none'
                              }}
                              onMouseEnter={(e) => {
                                e.target.style.background = 'linear-gradient(135deg, #dc2626 0%, #b91c1c 100%)';
                                e.target.style.transform = 'scale(1.02)';
                                e.target.style.boxShadow = '0 6px 16px rgba(239, 68, 68, 0.6)';
                                // Trigger shimmer effect
                                const shimmer = e.target.querySelector('div');
                                if (shimmer) {
                                  shimmer.style.left = '100%';
                                }
                              }}
                              onMouseLeave={(e) => {
                                e.target.style.background = 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)';
                                e.target.style.transform = 'scale(1)';
                                e.target.style.boxShadow = '0 4px 12px rgba(239, 68, 68, 0.4)';
                                // Reset shimmer effect
                                const shimmer = e.target.querySelector('div');
                                if (shimmer) {
                                  shimmer.style.left = '-100%';
                                }
                              }}
                            >
                              <span>Load Video & Transcript</span>
                            <div style={{
                                position: 'absolute',
                                top: 0,
                                left: '-100%',
                                width: '100%',
                                height: '100%',
                                background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.2), transparent)',
                                transition: 'left 0.5s ease'
                              }}></div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div style={{
                        textAlign: 'center',
                        padding: '40px 20px',
                        color: 'rgba(255,255,255,0.6)'
                      }}>
                      </div>
                    )}
                  </div>
                </div>

                {/* Enhanced Transcript Display & Controls - REMOVED */}
                {false && transcript.length > 0 && (
                  <div style={{ 
                    display: 'flex', 
                    gap: '24px', 
                    alignItems: 'flex-start',
                    marginBottom: '32px'
                  }}>
                    {/* Main Content Area */}
                    <div style={{ flex: 1 }}>
                      {/* Control Buttons */}
                      <div style={{ 
                        display: 'flex', 
                        gap: '16px', 
                        marginBottom: '20px',
                        flexWrap: 'wrap'
                      }}>
                        {/* Hide/Show Transcript Toggle */}
                        <button
                          onClick={() => setShowTranscript(!showTranscript)}
                          style={{
                            padding: '12px 20px',
                            background: showTranscript ? '#ff4757' : 'rgba(255,255,255,0.1)',
                            color: '#fff',
                            border: '1px solid rgba(255,255,255,0.2)',
                            borderRadius: '10px',
                            fontSize: '14px',
                            fontWeight: '600',
                            cursor: 'pointer',
                            transition: 'all 0.3s ease',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px'
                          }}
                          onMouseEnter={(e) => {
                            e.target.style.transform = 'translateY(-2px)';
                            e.target.style.boxShadow = '0 4px 15px rgba(0,0,0,0.2)';
                          }}
                          onMouseLeave={(e) => {
                            e.target.style.transform = 'translateY(0)';
                            e.target.style.boxShadow = 'none';
                          }}
                        >
                          {showTranscript ? '👁️ Hide Transcript' : '👁️ Show Transcript'}
                        </button>

                        {/* Download Transcript Button */}
                        <button
                          onClick={downloadTranscript}
                          style={{
                            padding: '12px 20px',
                            background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                            color: '#fff',
                            border: 'none',
                            borderRadius: '10px',
                            fontSize: '14px',
                            fontWeight: '600',
                            cursor: 'pointer',
                            transition: 'all 0.3s ease',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px'
                          }}
                          onMouseEnter={(e) => {
                            e.target.style.transform = 'translateY(-2px)';
                            e.target.style.boxShadow = '0 4px 15px rgba(10, 185, 129, 0.3)';
                          }}
                          onMouseLeave={(e) => {
                            e.target.style.transform = 'translateY(0)';
                            e.target.style.boxShadow = 'none';
                          }}
                        >
                          Download
                        </button>

                      </div>

                      {/* Progress Tracking */}
                      {isSummarizing && (
                        <div style={{ marginBottom: '20px' }}>
                          <div style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            marginBottom: '8px'
                          }}>
                            <span style={{ fontSize: '14px', color: '#a0aec0', fontWeight: '500' }}>
                              Generating AI Summary...
                            </span>
                            <span style={{ fontSize: '14px', color: '#ff4757', fontWeight: '600' }}>
                              {summaryProgress}%
                            </span>
                          </div>
                          <div style={{
                            width: '100%',
                            height: '8px',
                            backgroundColor: 'rgba(255,255,255,0.1)',
                            borderRadius: '4px',
                            overflow: 'hidden'
                          }}>
                            <div style={{
                              width: `${summaryProgress}%`,
                              height: '100%',
                              background: 'linear-gradient(90deg, #ff4757 0%, #ff6b81 100%)',
                              borderRadius: '4px',
                              transition: 'width 0.3s ease'
                            }}></div>
                          </div>
                        </div>
                      )}

                      {/* AI Summary Display */}
                      {aiSummary && (
                        <div style={{ marginBottom: '20px' }}>
                          <h4 style={{
                            fontSize: '20px',
                            fontWeight: '600',
                            color: '#ffffff',
                            marginBottom: '12px',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px'
                          }}>
                            🤖 AI Summary
                          </h4>
                          <div style={{
                            padding: '16px',
                            backgroundColor: 'rgba(255, 71, 87, 0.1)',
                            borderRadius: '12px',
                            border: '1px solid rgba(255, 71, 87, 0.2)',
                            color: '#ffffff',
                            lineHeight: '1.6'
                          }}>
                            {aiSummary}
                          </div>
                        </div>
                      )}

                      {/* Error Handling */}
                      {summaryError && (
                        <div style={{
                          backgroundColor: 'rgba(239, 68, 68, 0.1)',
                          border: '1px solid rgba(239, 68, 68, 0.3)',
                          color: '#ef4444',
                          padding: '16px',
                          borderRadius: '12px',
                          marginBottom: '20px',
                          textAlign: 'left'
                        }}>
                          <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            marginBottom: '8px',
                            fontWeight: '600'
                          }}>
                            ⚠️ Summary Error
                          </div>
                          <div style={{ marginBottom: '12px' }}>
                            {summaryError}
                          </div>
                          <div style={{
                            fontSize: '14px',
                            color: 'rgba(239, 68, 68, 0.8)',
                            lineHeight: '1.5'
                          }}>
                            <strong>Troubleshooting Tips:</strong>
                            <ul style={{ marginTop: '8px', paddingLeft: '20px' }}>
                              <li>Check your internet connection</li>
                              <li>Ensure the transcript is not too long</li>
                              <li>Try again in a few moments</li>
                              <li>Contact support if the issue persists</li>
                            </ul>
                          </div>
                        </div>
                      )}

                      {/* Transcript Content */}
                      {showTranscript && (
                        <div>
                          <h3 style={{ 
                            fontSize: '24px', 
                            fontWeight: '600', 
                            color: '#ffffff', 
                            marginBottom: '16px' 
                          }}>
                            Transcript
                          </h3>
                          <div style={{ 
                            maxHeight: '500px', 
                            overflowY: 'auto', 
                            padding: '20px',
                            scrollbarWidth: 'thin',
                            scrollbarColor: '#ff4757 rgba(0,0,0,0.3)'
                          }}
                          className="transcript-scrollbar"
                          >
                            {transcript.map((item, index) => (
                              <div 
                                key={index} 
                                ref={el => transcriptRefs.current[index] = el}
                                id={`segment-${item.start}`}
                                style={{
                                  padding: '16px',
                                  backgroundColor: 'rgba(255,255,255,0.05)',
                                  borderRadius: '12px',
                                  marginBottom: '12px',
                                  border: '1px solid rgba(255,255,255,0.1)',
                                  transition: 'all 0.3s ease',
                                  cursor: 'pointer',
                                  position: 'relative'
                                }}
                                onClick={() => handleSegmentClick(index)}
                              >
                                
                                {/* Clickable timestamp */}
                                <div 
                                  style={{ 
                                    fontSize: '14px', 
                                    color: '#ff4757', 
                                    marginBottom: '8px', 
                                    fontWeight: '600',
                                    fontFamily: 'monospace',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '8px',
                                    transition: 'all 0.2s ease'
                                  }}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    navigateToTime(item.start);
                                  }}
                                  onMouseEnter={(e) => {
                                    e.target.style.color = '#ffffff';
                                    e.target.style.transform = 'scale(1.05)';
                                  }}
                                  onMouseLeave={(e) => {
                                    e.target.style.color = '#ff4757';
                                    e.target.style.transform = 'scale(1)';
                                  }}
                                >
                                  <span>⏱️</span>
                                  [{formatTime(item.start)}]
                                </div>
                                
                                {/* Transcript text */}
                                <div style={{ 
                                  color: '#e2e8f0', 
                                  lineHeight: '1.7',
                                  fontSize: '15px',
                                  fontWeight: '400'
                                }}>
                                  {cleanTranscriptText(item.text)}
                                </div>
                                
                                {/* Segment duration indicator */}
                                <div style={{
                                  fontSize: '11px',
                                  color: 'rgba(255,255,255,0.5)',
                                  marginTop: '8px',
                                  textAlign: 'right',
                                  fontStyle: 'italic'
                                }}>
                                  Duration: {item.duration ? formatTime(item.duration) : '~3s'}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Main App component
function App() {
  const [page, setPage] = useState('homepage');
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('auth_token'));
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState('login');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  // Inject custom scrollbar styles
  useEffect(() => {
    const styleElement = document.createElement('style');
    styleElement.textContent = customScrollbarStyle;
    document.head.appendChild(styleElement);
    
    return () => {
      document.head.removeChild(styleElement);
    };
  }, []);

  // Browser back button handling
  useEffect(() => {
    const handlePopState = (event) => {
      // When user clicks browser back button, go to homepage
      if (page !== 'homepage') {
        setPage('homepage');
      }
    };

    // Listen for browser back/forward events
    window.addEventListener('popstate', handlePopState);

    // Add current page to browser history when navigating to a new page
    if (page !== 'homepage') {
      window.history.pushState({ page }, '', `#${page}`);
    } else {
      window.history.pushState({ page }, '', `#Homepage`);
    }

    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, [page]);

  // Handle initial page load from URL hash
  useEffect(() => {
    const hash = window.location.hash.substring(1); // Remove the # symbol
    if (hash === 'enigma') {
      setPage('enigma');
    } else if (hash === 'sonic') {
      setPage('sonic');
    } else if (hash === 'script') {
      setPage('script');
    } else if (hash === 'Harmony') {
      setPage('Harmony');
    } else if (hash === 'Homepage') {
      setPage('homepage');
    } else {
      // Always go to homepage on page load/refresh, regardless of hash
      setPage('homepage');
      // Set the hash to Homepage for clean URL
      window.history.replaceState(null, '', window.location.pathname + '#Homepage');
    }
  }, []);

  const handleLogin = async (email, password) => {
    setAuthLoading(true);
    setAuthError('');
    
    try {
      const response = await fetch(`${API_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      
      if (response.ok) {
        const data = await response.json();
        localStorage.setItem('auth_token', data.token);
        setToken(data.token);
        setUser(data.user);
        setShowAuthModal(false);
      } else {
        const errorData = await response.json();
        setAuthError(errorData.message || 'Login failed');
      }
    } catch (error) {
      setAuthError('Network error. Please try again.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleRegister = async (email, username, password) => {
    setAuthLoading(true);
    setAuthError('');
    
    try {
      const response = await fetch(`${API_URL}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, username, password })
      });
      
      if (response.ok) {
        const data = await response.json();
        localStorage.setItem('auth_token', data.token);
        setToken(data.token);
        setUser(data.user);
        setShowAuthModal(false);
      } else {
        const errorData = await response.json();
        setAuthError(errorData.message || 'Registration failed');
      }
    } catch (error) {
      setAuthError('Network error. Please try again.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('auth_token');
    setToken(null);
    setUser(null);
  };

  const openAuthModal = (mode) => {
    setAuthMode(mode);
    setShowAuthModal(true);
    setAuthError('');
  };

  // Routing logic
  if (page === 'audio-to-text') {
    return <AudioToTextPage onBack={() => setPage('homepage')} setPage={setPage} />;
  }

  if (page === 'voice-to-text') {
    return <VoiceToTextPage onBack={() => setPage('homepage')} setPage={setPage} />;
  }

  if (page === 'Harmony') {
    return <VoiceToTextPage onBack={() => setPage('homepage')} setPage={setPage} />;
  }

  if (page === 'sonic') {
    return <AudioToTextPage onBack={() => setPage('homepage')} setPage={setPage} />;
  }

  if (page === 'history') {
    return <HistoryPage onBack={() => setPage('homepage')} />;
  }

  if (page === 'enigma') {
    return <FlashcardsPage onBack={() => setPage('homepage')} />;
  }

  if (page === 'short-video') {
    return <ShortVideoPage 
      onBack={() => setPage('homepage')} 
      setPage={setPage}
    />;
  }


  if (page === 'video-editor') {
    // Get the current clip from localStorage
    let currentEditingClip = null;
    let currentEditingProject = null;
    
    try {
      const clipData = localStorage.getItem('currentEditingClip');
      const projectData = localStorage.getItem('currentEditingProject');
      console.log('📋 Raw localStorage data:', { clipData, projectData });
      if (clipData) {
        currentEditingClip = JSON.parse(clipData);
        console.log('✅ Parsed clip data:', currentEditingClip);
      }
      if (projectData) {
        currentEditingProject = JSON.parse(projectData);
        console.log('✅ Parsed project data:', currentEditingProject);
      }
    } catch (error) {
      console.error('❌ Error parsing clip data from localStorage:', error);
    }
    
    // If no clip data is available, redirect back to short-video page
    if (!currentEditingClip) {
      console.warn('⚠️ No clip data found, redirecting to short-video page');
      // Show a brief error message before redirecting
      alert('No clip data found. Please select a clip to edit.');
      setPage('short-video');
      return null;
    }

    // Validate clip data structure - check for required properties
    
    // Check if clip has the required properties for editing
    const hasRequiredProperties = currentEditingClip.clip_url || currentEditingClip.title || currentEditingClip.start_time !== undefined;
    
    if (!hasRequiredProperties) {
      console.error('❌ Invalid clip data structure - missing required properties:', currentEditingClip);
      alert('Invalid clip data. Please select a valid clip to edit.');
      setPage('short-video');
      return null;
    }
    
    console.log('✅ Clip data validation passed');
    
    console.log('🎬 Rendering VideoEditor component...');
    console.log('🎬 Clip data being passed:', currentEditingClip);
    console.log('🎬 Project data being passed:', currentEditingProject);
    
    try {
      console.log('🎬 About to render VideoEditor component');
      const videoEditorComponent = <VideoEditor 
        onBack={() => setPage('short-video')} 
        clip={currentEditingClip}
        project={currentEditingProject}
      />;
      console.log('🎬 VideoEditor component created successfully');
      return videoEditorComponent;
    } catch (error) {
      console.error('❌ Error rendering VideoEditor:', error);
      alert('Error loading video editor. Please try again.');
      setPage('short-video');
      return null;
    }
  }

  if (page === 'resume-maker') {
    return <ResumeMakerPage onBack={() => setPage('homepage')} />;
  }

  if (page === 'youtube') {
    return <YouTubePage onBack={() => setPage('homepage')} />;
  }

  if (page === 'script') {
    return <YouTubePage onBack={() => setPage('homepage')} />;
  }

  // Homepage
  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #0f1419 0%, #1a2332 100%)', color: '#fff', position: 'relative', overflow: 'hidden' }}>
      {/* Header */}
      <header style={{ position: 'relative', zIndex: 10, padding: '20px 40px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        {/* Logo and Tagline */}
        <div style={{ textAlign: 'left', marginLeft: '-20px' }}>
          <div className="homepage-logo" style={{ 
            fontSize: 32, 
            fontWeight: 800, 
                background: 'linear-gradient(45deg, #3b82f6, #8b5cf6, #ec4899, #ef4444, #f97316, #eab308)',
                backgroundClip: 'text',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                textTransform: 'uppercase', 
                letterSpacing: -1 
          }}>
            FORMATT77
          </div>
            </div>
            
        {/* Navigation Links */}
        <nav style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
        </nav>
            
        {/* User Actions */}
        <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
              {user ? (
                <>
              <div style={{ 
                display: 'flex', 
                alignItems: 'center', 
                gap: '8px',
                color: '#fff',
                fontSize: '14px'
              }}>
                <span>👤 {user.username}</span>
                <span style={{ color: '#888' }}>•</span>
                <span style={{ color: '#4ade80' }}>{user.subscription_tier}</span>
              </div>
                  <button
                    onClick={handleLogout}
                    style={{
                      color: '#fff',
                  background: 'none', 
                  border: '1px solid #666', 
                  fontSize: '14px', 
                  fontWeight: '500', 
                      cursor: 'pointer',
                  padding: '8px 16px',
                  borderRadius: '6px',
                  transition: 'all 0.2s'
                    }}
                onMouseEnter={(e) => e.target.style.borderColor = '#ff6b35'}
                onMouseLeave={(e) => e.target.style.borderColor = '#666'}
                  >
                    Logout
                  </button>
                </>
              ) : (
                <></>
              )}
        </div>
      </header>

      {/* Main Content */}
      <main style={{ position: 'relative', zIndex: 10, padding: '80px 40px 40px', textAlign: 'center' }}>
        {/* Welcome Heading */}
        <h1 className="homepage-title" style={{ 
          fontSize: 72, 
          fontWeight: 800, 
            color: '#fff',
          marginBottom: 10, 
          textShadow: '0 4px 8px rgba(0,0,0,0.3)',
          letterSpacing: -2
        }}>
          Welcome to Formatt77
        </h1>
        <h2 className="homepage-subtitle" style={{ 
          fontSize: 24, 
          fontWeight: 400, 
            color: '#b0b0b0',
          marginBottom: 40, 
          textShadow: '0 2px 4px rgba(0,0,0,0.3)',
          letterSpacing: 0.5
        }}>
          What do you wanna know?
        </h2>

        {/* Feature Cards */}
        <div className="homepage-cards-container" style={{
          display: 'flex', 
          gap: 24, 
          alignItems: 'stretch', 
          flexWrap: 'nowrap', 
          marginBottom: 64, 
          overflowX: 'auto', 
          paddingTop: 8, 
          paddingBottom: 8,
          paddingLeft: '20px',
          paddingRight: '20px',
          scrollbarWidth: 'thin',
          scrollbarColor: '#ff4757 #23272f',
          WebkitOverflowScrolling: 'touch',
          msOverflowStyle: '-ms-autohiding-scrollbar',
          maxWidth: '1200px',
          margin: '0 auto 64px auto'
        }}>
          {/* URL to Flashcards Card - Enigma AI */}
          <div 
            className="homepage-card"
            onClick={() => setPage('enigma')}
            style={{ 
              background: 'transparent',
              color: '#fff', 
              padding: '24px 20px', 
              borderRadius: 16,
              cursor: 'pointer', 
              width: 260,
              height: 200,
            transition: 'all 0.3s ease',
              border: '2px solid #3498db',
              position: 'relative',
              overflow: 'hidden',
              userSelect: 'none',
              WebkitUserSelect: 'none',
              MozUserSelect: 'none',
              msUserSelect: 'none',
              outline: 'none',
              WebkitTapHighlightColor: 'transparent',
              WebkitFocusRingColor: 'transparent',
              focusRing: 'none'
          }}
          onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-4px)';
          }}
          onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
            }}
          >
            <div style={{ marginBottom: 15 }}>
              <div style={{ fontSize: 18, fontWeight: 700, color: '#3498db', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 15, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 20 20"
              style={{
                    filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.3))'
                  }}
                >
                  {/* Lightbulb glass - blue tinted */}
                  <path d="M10 2 C6 2 4 4 4 7 C4 10 6 12 8 13 C8 14 9 15 10 15 C11 15 12 14 12 13 C14 12 16 10 16 7 C16 4 14 2 10 2 Z" fill="#e3f2fd" stroke="#bbdefb" strokeWidth="0.5"/>
                  
                  {/* Lightbulb base/screw - blue themed */}
                  <rect x="8" y="15" width="4" height="2" fill="#1976d2" rx="0.5"/>
                  <rect x="7.5" y="17" width="5" height="1.5" fill="#1565c0" rx="0.3"/>
                  
                  {/* Lightbulb filament - blue glow */}
                  <path d="M10 4 L8 6 L12 6 L10 4" stroke="#64b5f6" strokeWidth="1.5" fill="none"/>
                  <path d="M8 6 L10 8 L12 6" stroke="#64b5f6" strokeWidth="1.5" fill="none"/>
                  <path d="M10 8 L8 10 L12 10 L10 8" stroke="#64b5f6" strokeWidth="1.5" fill="none"/>
                  <path d="M8 10 L10 12 L12 10" stroke="#64b5f6" strokeWidth="1.5" fill="none"/>
                  
                  {/* Support wires */}
                  <line x1="7" y1="5" x2="7" y2="11" stroke="#90caf9" strokeWidth="0.5"/>
                  <line x1="13" y1="5" x2="13" y2="11" stroke="#90caf9" strokeWidth="0.5"/>
                  
                  {/* Light glow effect - blue light */}
                  <ellipse cx="10" cy="8" rx="3" ry="4" fill="#e1f5fe" opacity="0.7"/>
                  <ellipse cx="10" cy="8" rx="1.5" ry="2" fill="#81d4fa" opacity="0.9"/>
                  
                  {/* Glass reflection - blue */}
                  <ellipse cx="8" cy="6" rx="1" ry="1.5" fill="#bbdefb" opacity="0.8"/>
                </svg>
                Enigma AI
              </div>
              <h3 style={{ fontSize: 13, fontWeight: 400, color: '#3498db', textTransform: 'uppercase', letterSpacing: 0.5, whiteSpace: 'nowrap', marginBottom: 15 }}>URL to Flashcards</h3>
            </div>
            <p style={{ fontSize: 13, color: '#b0b0b0', lineHeight: 1.4, fontWeight: 400 }}>
              Convert YouTube videos into study flashcards
            </p>
          </div>

          {/* Audio to Text Card - Sonic AI */}
          <div 
            className="homepage-card"
            onClick={() => setPage('sonic')}
            style={{ 
              background: 'transparent',
              color: '#fff', 
              padding: '24px 20px', 
              borderRadius: 16,
              cursor: 'pointer', 
              width: 260,
              height: 200,
            transition: 'all 0.3s ease',
              border: '2px solid #8f4fff',
              position: 'relative',
              overflow: 'hidden',
              userSelect: 'none',
              WebkitUserSelect: 'none',
              MozUserSelect: 'none',
              msUserSelect: 'none',
              outline: 'none',
              WebkitTapHighlightColor: 'transparent',
              WebkitFocusRingColor: 'transparent',
              focusRing: 'none'
          }}
          onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-4px)';
          }}
          onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
            }}
          >
            <div style={{ marginBottom: 15 }}>
              <div style={{ fontSize: 18, fontWeight: 700, color: '#8f4fff', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 15, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                <svg
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
              style={{
                    filter: 'drop-shadow(0 1px 2px rgba(143, 79, 255, 0.2))'
                  }}
                >
                  {/* Simple sound wave bars */}
                  <rect x="4" y="10" width="2" height="4" fill="#8f4fff" rx="1"/>
                  <rect x="7" y="8" width="2" height="8" fill="#8f4fff" rx="1"/>
                  <rect x="10" y="6" width="2" height="12" fill="#8f4fff" rx="1"/>
                  <rect x="13" y="9" width="2" height="6" fill="#8f4fff" rx="1"/>
                  <rect x="16" y="7" width="2" height="10" fill="#8f4fff" rx="1"/>
                  <rect x="19" y="11" width="2" height="2" fill="#8f4fff" rx="1"/>
                </svg>
                Sonic AI
              </div>
              <h3 style={{ fontSize: 13, fontWeight: 400, color: '#8f4fff', textTransform: 'uppercase', letterSpacing: 0.5, whiteSpace: 'nowrap', marginBottom: 15 }}>Audio to Text</h3>
            </div>
            <p style={{ fontSize: 13, color: '#b0b0b0', lineHeight: 1.4, fontWeight: 400 }}>
              Upload audio files for accurate transcription
            </p>
          </div>


          {/* URL to Text Card - Script AI */}
          <div 
            className="homepage-card"
            onClick={() => setPage('script')}
            style={{ 
              background: 'linear-gradient(135deg, rgba(139, 0, 0, 0.1) 0%, rgba(139, 0, 0, 0.05) 50%, transparent 100%)',
              color: '#fff',
              padding: '24px 20px', 
              borderRadius: 16,
              cursor: 'pointer', 
              width: 260,
              height: 200,
            transition: 'all 0.3s ease',
              border: '3px solid #8B0000',
              position: 'relative',
              overflow: 'hidden',
              userSelect: 'none',
              WebkitUserSelect: 'none',
              MozUserSelect: 'none',
              msUserSelect: 'none',
              outline: 'none',
              WebkitTapHighlightColor: 'transparent',
              WebkitFocusRingColor: 'transparent',
              focusRing: 'none'
          }}
          onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-4px)';
          }}
          onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
            }}
          >
            <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 15, color: '#B22222', textTransform: 'uppercase', letterSpacing: 0.5, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
              <div style={{
                width: '24px',
                height: '24px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                position: 'relative'
              }}>
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 20 20"
              style={{
                    filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.3))'
                  }}
                >
                  {/* Book spine/binding */}
                  <rect x="8" y="2" width="4" height="16" fill="#8B0000" rx="1"/>
                  
                  {/* Book pages - left side */}
                  <rect x="2" y="3" width="6" height="14" fill="white" rx="0.5"/>
                  <rect x="2.5" y="3.5" width="5" height="13" fill="#f8f8f8" rx="0.3"/>
                  
                  {/* Book pages - right side */}
                  <rect x="12" y="3" width="6" height="14" fill="white" rx="0.5"/>
                  <rect x="12.5" y="3.5" width="5" height="13" fill="#f8f8f8" rx="0.3"/>
                  
                  {/* Book cover - left */}
                  <rect x="1" y="2" width="7" height="16" fill="#B22222" rx="1"/>
                  
                  {/* Book cover - right */}
                  <rect x="12" y="2" width="7" height="16" fill="#B22222" rx="1"/>
                  
                  {/* Page lines for text effect */}
                  <line x1="3" y1="6" x2="6" y2="6" stroke="#ddd" strokeWidth="0.5"/>
                  <line x1="3" y1="8" x2="6" y2="8" stroke="#ddd" strokeWidth="0.5"/>
                  <line x1="3" y1="10" x2="6" y2="10" stroke="#ddd" strokeWidth="0.5"/>
                  <line x1="3" y1="12" x2="6" y2="12" stroke="#ddd" strokeWidth="0.5"/>
                  <line x1="3" y1="14" x2="6" y2="14" stroke="#ddd" strokeWidth="0.5"/>
                  
                  <line x1="13" y1="6" x2="16" y2="6" stroke="#ddd" strokeWidth="0.5"/>
                  <line x1="13" y1="8" x2="16" y2="8" stroke="#ddd" strokeWidth="0.5"/>
                  <line x1="13" y1="10" x2="16" y2="10" stroke="#ddd" strokeWidth="0.5"/>
                  <line x1="13" y1="12" x2="16" y2="12" stroke="#ddd" strokeWidth="0.5"/>
                  <line x1="13" y1="14" x2="16" y2="14" stroke="#ddd" strokeWidth="0.5"/>
                </svg>
              </div>
              Script AI
            </h3>
            <p style={{ fontSize: 13, color: '#B22222', lineHeight: 1.4, fontWeight: 400, textTransform: 'uppercase', letterSpacing: 0.5, whiteSpace: 'nowrap', marginBottom: 15 }}>
              URL to Text
            </p>
            <p style={{ fontSize: 13, color: '#b0b0b0', lineHeight: 1.4, fontWeight: 400 }}>
              Convert YouTube videos to accurate text transcriptions
            </p>
          </div>

          {/* Voice Recording to Text Card - Harmony AI */}
          <div 
            className="homepage-card"
            onClick={() => setPage('Harmony')}
            style={{ 
              background: 'transparent',
              color: '#fff',
              padding: '24px 20px', 
              borderRadius: 16,
              cursor: 'pointer', 
              width: 260,
              height: 200,
            transition: 'all 0.3s ease',
              border: '2px solid #e67e22',
              position: 'relative',
              overflow: 'hidden',
              userSelect: 'none',
              WebkitUserSelect: 'none',
              MozUserSelect: 'none',
              msUserSelect: 'none',
              outline: 'none',
              WebkitTapHighlightColor: 'transparent',
              WebkitFocusRingColor: 'transparent',
              focusRing: 'none'
          }}
          onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-4px)';
          }}
          onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
            }}
          >
            <div style={{ marginBottom: 15 }}>
              <div style={{ fontSize: 18, fontWeight: 700, color: '#e67e22', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 15, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 20 20"
              style={{
                    filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.3))'
                  }}
                >
                  {/* Sound wave bars */}
                  <rect x="2" y="8" width="2" height="4" fill="#e67e22" rx="1"/>
                  <rect x="5" y="6" width="2" height="8" fill="#e67e22" rx="1"/>
                  <rect x="8" y="4" width="2" height="12" fill="#e67e22" rx="1"/>
                  <rect x="11" y="7" width="2" height="6" fill="#e67e22" rx="1"/>
                  <rect x="14" y="5" width="2" height="10" fill="#e67e22" rx="1"/>
                  <rect x="17" y="8" width="2" height="4" fill="#e67e22" rx="1"/>
                </svg>
                Harmony AI
              </div>
              <h3 style={{ fontSize: 13, fontWeight: 400, color: '#e67e22', textTransform: 'uppercase', letterSpacing: 0.5, whiteSpace: 'nowrap', marginBottom: 15 }}>Voice to Text</h3>
            </div>
            <p style={{ fontSize: 13, color: '#b0b0b0', lineHeight: 1.4, fontWeight: 400 }}>
              Record audio directly for real-time transcription
            </p>
          </div>





        </div>






        {/* Footer Section with Copywriting and SEO */}
        <footer style={{ 
          background: 'rgba(0,0,0,0.3)', 
          padding: '60px 40px 40px', 
          marginTop: 80,
          borderTop: '1px solid rgba(255,255,255,0.1)'
        }}>
          <div style={{ maxWidth: '1200px', margin: '0 auto' }}>

        {/* AI Tools Grid */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: 30, 
              marginBottom: 60 
        }}>
          <div style={{
            background: 'rgba(255,255,255,0.05)',
            borderRadius: 12,
            padding: 24,
            border: '1px solid rgba(255,255,255,0.1)'
          }}>
                <h3 style={{ fontSize: 22, fontWeight: 600, color: '#ff6b6b', marginBottom: 12 }}>
              🔗 Enigma AI - URL to Flashcards
            </h3>
                <p style={{ fontSize: 15, color: '#b0b0b0', lineHeight: 1.6 }}>
              Transform any URL into interactive flashcards instantly. Perfect for students and professionals 
              who want to convert web content into study materials with AI-powered intelligence.
            </p>
          </div>
          
          <div style={{
            background: 'rgba(255,255,255,0.05)',
            borderRadius: 12,
            padding: 24,
            border: '1px solid rgba(255,255,255,0.1)'
          }}>
                <h3 style={{ fontSize: 22, fontWeight: 600, color: '#4ecdc4', marginBottom: 12 }}>
              📝 Script AI - URL to Transcripts
            </h3>
                <p style={{ fontSize: 15, color: '#b0b0b0', lineHeight: 1.6 }}>
              Convert any URL content into accurate text transcripts. Extract and transcribe text from 
              web pages, articles, and documents with advanced AI processing.
            </p>
          </div>
          
          <div style={{
            background: 'rgba(255,255,255,0.05)',
            borderRadius: 12,
            padding: 24,
            border: '1px solid rgba(255,255,255,0.1)'
          }}>
                <h3 style={{ fontSize: 22, fontWeight: 600, color: '#45b7d1', marginBottom: 12 }}>
              🎵 Sonic AI - File to Transcript
            </h3>
                <p style={{ fontSize: 15, color: '#b0b0b0', lineHeight: 1.6 }}>
              Upload audio and video files to get precise text transcriptions. Supports multiple formats 
              and languages with high accuracy AI-powered speech recognition.
            </p>
          </div>
          
          <div style={{
            background: 'rgba(255,255,255,0.05)',
            borderRadius: 12,
            padding: 24,
            border: '1px solid rgba(255,255,255,0.1)'
          }}>
                <h3 style={{ fontSize: 22, fontWeight: 600, color: '#96ceb4', marginBottom: 12 }}>
              🎤 Harmony AI - Voice to Text
            </h3>
                <p style={{ fontSize: 15, color: '#b0b0b0', lineHeight: 1.6 }}>
              Real-time voice recording and transcription. Speak naturally and watch your words transform 
              into text with our advanced voice recognition technology.
            </p>
          </div>
            </div>

            {/* AI Tools Features Section */}
            <div style={{ 
              background: 'rgba(0,0,0,0.2)', 
              borderRadius: 12, 
              padding: 24, 
              marginBottom: 40 
            }}>
              <h4 style={{ fontSize: 20, fontWeight: 600, color: '#fff', marginBottom: 16 }}>
                Our AI-Powered Features:
              </h4>
              <div style={{ 
                display: 'flex', 
                flexWrap: 'wrap', 
                gap: 12, 
                justifyContent: 'center' 
              }}>
                <span style={{ 
                  background: 'rgba(255,107,107,0.2)', 
                  padding: '8px 16px', 
                  borderRadius: 20, 
                  fontSize: 14, 
                  color: '#ff6b6b',
                  border: '1px solid rgba(255,107,107,0.3)'
                }}>URL to Flashcards</span>
                <span style={{ 
                  background: 'rgba(78,205,196,0.2)', 
                  padding: '8px 16px', 
                  borderRadius: 20, 
                  fontSize: 14, 
                  color: '#4ecdc4',
                  border: '1px solid rgba(78,205,196,0.3)'
                }}>URL to Transcripts</span>
                <span style={{ 
                  background: 'rgba(69,183,209,0.2)', 
                  padding: '8px 16px', 
                  borderRadius: 20, 
                  fontSize: 14, 
                  color: '#45b7d1',
                  border: '1px solid rgba(69,183,209,0.3)'
                }}>File to Transcript</span>
                <span style={{ 
                  background: 'rgba(150,206,180,0.2)', 
                  padding: '8px 16px', 
                  borderRadius: 20, 
                  fontSize: 14, 
                  color: '#96ceb4',
                  border: '1px solid rgba(150,206,180,0.3)'
                }}>Voice to Text</span>
              </div>
            </div>

            {/* Final CTA */}
            <div style={{ textAlign: 'center' }}>
              <p style={{ 
                fontSize: 20, 
                color: '#fff', 
                marginBottom: 24, 
                fontWeight: 500 
              }}>
                Ready to transform your content with our AI tools?
              </p>
              <p style={{ 
                fontSize: 16, 
                color: '#b0b0b0', 
                lineHeight: 1.6 
              }}>
                Experience the power of Enigma AI, Script AI, Sonic AI, and Harmony AI. 
                Join thousands of users who trust Formatt77 for their content transformation needs. 
                Start converting, transcribing, and learning smarter today.
              </p>
            </div>
          </div>
        </footer>
      </main>

      {/* Authentication Modal */}
      <AuthModal
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        mode={authMode}
        onLogin={handleLogin}
        onRegister={handleRegister}
        loading={authLoading}
        error={authError}
      />
      
      {/* CSS Animations for Crop Handles */}
      <style>{`
        @keyframes cropHandlePulse {
          0%, 100% {
            opacity: 1;
            transform: translateX(-50%) scale(1);
          }
          50% {
            opacity: 0.8;
            transform: translateX(-50%) scale(1.05);
          }
        }
      `}</style>
      
    </div>
  );
}

export default App;

