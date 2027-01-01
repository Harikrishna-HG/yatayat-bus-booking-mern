import { useEffect, useRef, useState } from 'react';
import Icon from './Icon';

const secondsUntil = (time) => Math.max(0, Math.ceil((new Date(time) - Date.now()) / 1000));

// Shows how long the seats stay reserved. Calls onEnd once.
const Countdown = ({ until, onEnd }) => {
  const [left, setLeft] = useState(() => secondsUntil(until));
  const ended = useRef(false);

  useEffect(() => {
    ended.current = false;
    const tick = () => {
      const seconds = secondsUntil(until);
      setLeft(seconds);
      if (seconds === 0 && !ended.current) {
        ended.current = true;
        onEnd();
      }
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [until, onEnd]);

  const minutes = Math.floor(left / 60);
  const clock = `${minutes}:${String(left % 60).padStart(2, '0')}`;
  return (
    <p className={`chip text-sm ${left < 60 ? 'bg-danger-soft text-danger' : 'bg-warn-soft text-warn'}`}>
      <Icon name="clock" />
      <span>Seats reserved for <span className="tabular-nums">{clock}</span></span>
      {/* Read out every minute, not every second. */}
      <span className="sr-only" aria-live="polite">{minutes > 0 ? `${minutes} minutes left` : 'Less than a minute left'}</span>
    </p>
  );
};

export default Countdown;
