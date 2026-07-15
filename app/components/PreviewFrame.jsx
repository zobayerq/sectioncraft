import React, { useRef, useEffect } from 'react';

export function PreviewFrame({ liquid, css, js, width = '100%' }) {
  const iframeRef = useRef(null);

  // Extremely basic liquid tag stripper for preview purposes.
  // In a real app, you might use a more robust parser or Shopify's section rendering API.
  const stripLiquidTags = (str) => {
    if (!str) return '';
    return str
      .replace(/{{.*?}}/g, 'Sample Text')
      .replace(/{%.*?%}/g, '');
  };

  useEffect(() => {
    if (iframeRef.current) {
      const doc = iframeRef.current.contentDocument;
      if (doc) {
        doc.open();
        doc.write(`
          <!DOCTYPE html>
          <html>
            <head>
              <meta charset="utf-8">
              <meta name="viewport" content="width=device-width,initial-scale=1">
              <style>
                body { margin: 0; padding: 0; overflow-x: hidden; font-family: -apple-system, sans-serif; }
                ${css || ''}
              </style>
            </head>
            <body>
              ${stripLiquidTags(liquid)}
              <script>${js || ''}</script>
            </body>
          </html>
        `);
        doc.close();
      }
    }
  }, [liquid, css, js]);

  return (
    <div style={{
      width: '100%',
      display: 'flex',
      justifyContent: 'center',
      background: '#f1f5f9',
      padding: '20px',
      borderRadius: '8px',
      overflow: 'hidden'
    }}>
      <div style={{
        width: width,
        transition: 'width 0.3s ease',
        boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)',
        background: '#fff',
        borderRadius: '8px',
        overflow: 'hidden'
      }}>
        <iframe
          ref={iframeRef}
          style={{ width: '100%', minHeight: '600px', border: 'none', display: 'block' }}
          title="Section Preview"
        />
      </div>
    </div>
  );
}
