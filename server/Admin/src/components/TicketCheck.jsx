import { useEffect, useRef, useState } from 'react';
import { api } from '../api';
import { dateTime, longDate } from '../format';
import { useAction } from '../useAction';
import Facts from './Facts';
import Field from './Field';
import Icon from './Icon';
import PageHead from './PageHead';

const SCAN_EVERY_MS = 300;
// Chrome on Android has this. Elsewhere people type the ticket number.
const canScan = 'BarcodeDetector' in window && Boolean(navigator.mediaDevices?.getUserMedia);

const Scanner = ({ onCode, onError }) => {
  const videoRef = useRef(null);
  useEffect(() => {
    let stream;
    let timer;
    let isStopped = false;
    const start = async () => {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      if (isStopped) return stream.getTracks().forEach((track) => track.stop());
      videoRef.current.srcObject = stream;
      await videoRef.current.play();
      const detector = new window.BarcodeDetector({ formats: ['qr_code'] });
      timer = setInterval(async () => {
        const [code] = await detector.detect(videoRef.current).catch(() => []);
        if (code && !isStopped) onCode(code.rawValue);
      }, SCAN_EVERY_MS);
      return undefined;
    };
    start().catch(() => !isStopped && onError());
    return () => {
      isStopped = true;
      clearInterval(timer);
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, [onCode, onError]);
  return <video ref={videoRef} muted playsInline aria-label="Camera" className="aspect-square w-full rounded-xl bg-black object-cover" />;
};

const TicketCheck = () => {
  const [code, setCode] = useState('');
  const [result, setResult] = useState(null);
  const [isScanning, setIsScanning] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const { run, isBusy } = useAction();

  const check = (value, checkIn = false) => run(async () => {
    setResult(null);
    const { data } = await api('/api/admin/tickets/verify', { method: 'POST', body: { code: value, checkIn } });
    setResult({ ...data, code: value, isBoarded: checkIn && data.valid });
  });

  // The scanner keeps one function for its whole life.
  const handlers = useRef({});
  handlers.current = {
    onCode: (value) => {
      setIsScanning(false);
      check(value);
    },
    onError: () => {
      setIsScanning(false);
      setCameraError('The camera could not be opened. Type the ticket number instead.');
    },
  };
  const [scan] = useState(() => ({ onCode: (value) => handlers.current.onCode(value), onError: () => handlers.current.onError() }));

  return (
    <>
      <PageHead title="Check tickets" intro="Type the ticket number, or scan the code on the ticket." />
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        <section aria-label="Ticket" className="card space-y-4 p-5 sm:p-6">
          <form
            onSubmit={(event) => {
              event.preventDefault();
              check(code.trim());
            }}
            className="flex flex-wrap items-end gap-3"
          >
            <Field label="Ticket number" placeholder="TK-..." required maxLength={100} autoComplete="off" autoCapitalize="characters" spellCheck={false} value={code} onChange={(event) => setCode(event.target.value)} className="min-w-[12rem] flex-1" />
            <button type="submit" disabled={isBusy} className="btn-brand">Check</button>
          </form>
          {canScan && (
            <button type="button" onClick={() => { setCameraError(''); setIsScanning(!isScanning); }} className="btn-plain w-full"><Icon name="camera" />{isScanning ? 'Stop the camera' : 'Scan with the camera'}</button>
          )}
          {cameraError && <p role="alert" className="text-danger">{cameraError}</p>}
          {isScanning && <Scanner {...scan} />}
        </section>

        <div aria-live="assertive">
          {result && (
            <section aria-label="Result" className={`card glide-in overflow-hidden border-2 ${result.valid ? 'border-accent' : 'border-danger'}`}>
              <p className={`flex items-center gap-3 px-5 py-4 text-lg font-bold ${result.valid ? 'bg-accent-soft text-accent-ink' : 'bg-danger-soft text-danger'}`}>
                <Icon name={result.valid ? 'check' : 'xmark'} className="text-2xl" />{result.reason}
              </p>
              <div className="space-y-5 p-5 sm:p-6">
                <p className="text-3xl font-bold tracking-tight">Seat {result.ticket.seats.join(', ')}</p>
                <Facts
                  className="grid grid-cols-1 gap-4 sm:grid-cols-2"
                  items={[
                    ['Passenger', result.ticket.passengerName], ['Ticket number', result.ticket.ticketNumber], ['Trip', `${result.ticket.from} to ${result.ticket.to}`],
                    ['Departure', `${longDate(result.ticket.date)}, ${result.ticket.time}`], ['Bus', result.ticket.busnumber], ['Gets on at', result.ticket.boardingPoint],
                    ['Boarded', result.ticket.checkedInAt && dateTime(result.ticket.checkedInAt)],
                  ]}
                />
                {result.valid && !result.isBoarded && <button type="button" onClick={() => check(result.code, true)} disabled={isBusy} className="btn-primary w-full">Let them board</button>}
              </div>
            </section>
          )}
        </div>
      </div>
    </>
  );
};

export default TicketCheck;
