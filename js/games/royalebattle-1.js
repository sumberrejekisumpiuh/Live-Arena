if (typeof gifler === 'undefined') {
    const fallbackScript = document.createElement('script');
    fallbackScript.src = 'https://unpkg.com/gifler@0.1.0/gifler.min.js';
    document.head.appendChild(fallbackScript);
  }
