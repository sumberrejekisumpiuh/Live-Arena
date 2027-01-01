// Safe TTS client without missing speakWorker.js asset dependency.
// Uses Android NativeTtsBridge (window.AndroidTts) first, then Web Speech API.
var speakWorker = null;

function speak(text, args) {
  if (text === undefined || text === null) return;
  var cleanText = String(text).trim();
  if (!cleanText) return;

  // 1. Prefer Android native TextToSpeech bridge when running inside the APK WebView
  try {
    if (typeof window !== 'undefined' && window.AndroidTts && typeof window.AndroidTts.speak === 'function') {
      window.AndroidTts.speak(cleanText);
      return;
    }
  } catch (e) {
    console.warn('speak.js: AndroidTts error:', e);
  }

  // 2. Fallback to standard Web Speech API (browsers / WebViews with speechSynthesis)
  try {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance === 'function') {
      var utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.lang = (args && args.lang) ? args.lang : 'id-ID';
      if (args && typeof args.speed === 'number' && args.speed > 0) {
        utterance.rate = Math.min(2, Math.max(0.5, args.speed / 150));
      }
      if (args && typeof args.pitch === 'number' && args.pitch > 0) {
        utterance.pitch = Math.min(2, Math.max(0.5, args.pitch / 100));
      }
      window.speechSynthesis.speak(utterance);
      return;
    }
  } catch (e) {
    console.warn('speak.js: speechSynthesis fallback failed:', e);
  }
}
