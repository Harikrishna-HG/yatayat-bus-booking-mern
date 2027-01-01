// Short messages in the corner of the screen. components/Messages.jsx shows them.
let show = () => {};
export const onNotify = (handler) => {
  show = handler;
};
export const notify = (text, tone = 'good') => show({ text, tone });
