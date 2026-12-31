'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';

export default function Template12Page() {
  const searchParams = useSearchParams();
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [src, setSrc] = useState('/template-12.html');

  useEffect(() => {
    const qs = searchParams.toString();
    setSrc(qs ? `/template-12.html?${qs}` : '/template-12.html');
  }, [searchParams]);

  useEffect(() => {
    const forwardMsg = (e: MessageEvent) => {
      if (e.origin === window.location.origin && e.data && iframeRef.current?.contentWindow) {
        iframeRef.current.contentWindow.postMessage(e.data, window.location.origin);
      }
    };
    window.addEventListener('message', forwardMsg);
    return () => window.removeEventListener('message', forwardMsg);
  }, []);

  return (
    <div className="fixed inset-0 w-full h-full overflow-hidden bg-[#071426]">
      <iframe
        ref={iframeRef}
        src={src}
        onLoad={() => {
          try {
            window.parent?.postMessage({ type: 'INK_IVORY_CHILD_FRAME_READY' }, window.location.origin);
          } catch {}
        }}
        title="Template 12 - A Night to Remember"
        className="w-full h-full border-none [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
        allow="autoplay; encrypted-media"
      />
    </div>
  );
}
