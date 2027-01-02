'use client';

import { useEffect, useRef, useState } from 'react';

export default function Template16Page() {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [iframeSrc, setIframeSrc] = useState('/template-16.html');

  useEffect(() => {
    const query = window.location.search || '';
    if (query) {
      setIframeSrc(`/template-16.html${query}`);
    }

    const handleMessage = (event: MessageEvent) => {
      if (event.data && event.data.type === 'INK_IVORY_CUSTOM_UPDATE') {
        try {
          sessionStorage.setItem('inkIvoryCustomData', JSON.stringify(event.data.payload));
        } catch {}
        if (iframeRef.current?.contentWindow) {
          iframeRef.current.contentWindow.postMessage(event.data, '*');
        }
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  return (
    <div style={{ width: '100vw', height: '100vh', overflow: 'hidden', background: '#3a0d19' }}>
      <iframe
        ref={iframeRef}
        src={iframeSrc}
        title="My Teddy Buddy - Teddy Day"
        style={{ width: '100%', height: '100%', border: 'none', display: 'block' }}
        allow="autoplay; fullscreen"
      />
    </div>
  );
}
