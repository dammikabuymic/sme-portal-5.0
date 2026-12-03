import React from 'react';

export function InvoicePrintStyles() {
  return (
    <style>{`
      @media print {
        body > * {
          display: none !important;
        }
        #root, #root > div {
          display: block !important;
          visibility: visible !important;
          padding: 0 !important;
          margin: 0 !important;
          background: none !important;
          height: auto !important;
        }
        #root > div > *:not(#invoice-print-area-wrapper) {
          display: none !important;
          visibility: hidden !important;
        }
        #invoice-print-area-wrapper {
          display: block !important;
          visibility: visible !important;
          position: absolute !important;
          left: 0 !important;
          top: 0 !important;
          width: 100% !important;
          height: auto !important;
          margin: 0 !important;
          padding: 0 !important;
          background-color: white !important;
          z-index: auto !important;
        }
        #invoice-print-area {
          position: relative !important;
          display: block !important;
          visibility: visible !important;
          width: 100% !important;
          max-width: 100% !important;
          border: none !important;
          box-shadow: none !important;
          margin: 0 !important;
          padding: 10mm !important;
          background: white !important;
          color: black !important;
        }
        .print\\:hidden {
          display: none !important;
          visibility: hidden !important;
        }
        @page {
          size: A4;
          margin: 10mm;
        }
      }
    `}</style>
  );
}
