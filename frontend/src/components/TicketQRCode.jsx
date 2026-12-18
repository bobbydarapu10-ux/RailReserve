import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { buildTicketQrPayload } from '../utils/generateTicketPDF';

const TicketQRCode = ({ booking, size = 136, label = 'Scan QR for Ticket Info' }) => {
  const [qrUrl, setQrUrl] = useState('');

  useEffect(() => {
    let active = true;

    const generate = async () => {
      if (!booking) return;
      try {
        const payload = buildTicketQrPayload(booking);
        const dataUrl = await QRCode.toDataURL(payload, {
          width: size * 2,
          margin: 2,
          errorCorrectionLevel: 'M',
          color: {
            dark: '#0f172a',
            light: '#ffffff'
          }
        });
        if (active) setQrUrl(dataUrl);
      } catch (err) {
        console.error('Failed to generate QR code:', err);
      }
    };

    generate();
    return () => {
      active = false;
    };
  }, [booking, size]);

  if (!booking) return null;

  return (
    <div className="flex flex-col items-center rounded-2xl border border-slate-700/80 bg-slate-900/75 p-3.5 text-center">
      <div className="rounded-xl bg-white p-2 shadow-md">
        {qrUrl ? (
          <img
            src={qrUrl}
            alt={`QR code for PNR ${booking.pnr}`}
            width={size}
            height={size}
            className="block rounded-md"
          />
        ) : (
          <div
            style={{ width: size, height: size }}
            className="flex items-center justify-center text-xs text-slate-500"
          >
            Loading QR...
          </div>
        )}
      </div>
      {label && (
        <p className="mt-2 text-[11px] font-medium text-slate-400">{label}</p>
      )}
    </div>
  );
};

export default TicketQRCode;
