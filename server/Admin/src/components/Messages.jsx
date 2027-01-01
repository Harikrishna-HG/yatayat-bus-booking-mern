import { useEffect, useState } from 'react';
import { onNotify } from '../notify';
import Icon from './Icon';

const VISIBLE_MS = { good: 4000, bad: 9000 };

// The corner where short messages from notify() appear.
const Messages = () => {
  const [messages, setMessages] = useState([]);

  useEffect(() => {
    let lastId = 0;
    const timers = new Set();
    const remove = (id) => setMessages((list) => list.filter((message) => message.id !== id));
    onNotify((message) => {
      lastId += 1;
      const id = lastId;
      setMessages((list) => [...list.slice(-2), { ...message, id, close: () => remove(id) }]);
      timers.add(setTimeout(() => remove(id), VISIBLE_MS[message.tone]));
    });
    return () => {
      onNotify(() => {});
      timers.forEach(clearTimeout);
    };
  }, []);

  return (
    <div aria-live="polite" className="no-print pointer-events-none fixed inset-x-4 bottom-4 z-50 flex flex-col items-end gap-2">
      {messages.map(({ id, text, tone, close }) => (
        <div key={id} className="glass glide-in pointer-events-auto flex max-w-md items-center gap-3 py-2 pl-4 pr-2">
          <Icon name={tone === 'bad' ? 'triangle-exclamation' : 'check'} className={tone === 'bad' ? 'text-danger' : 'text-accent-ink'} />
          <p className="min-w-0 flex-1">{text}</p>
          <button type="button" onClick={close} aria-label="Close message" className="btn h-10 min-h-0 w-10 px-0 hover:bg-brand-soft"><Icon name="xmark" /></button>
        </div>
      ))}
    </div>
  );
};

export default Messages;
