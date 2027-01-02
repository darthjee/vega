import { useLayoutEffect, useRef } from 'react';
import MessageItem from './MessageItem.jsx';
import { applyScroll, createScrollMemory, trackScroll } from './controllers/messageScroll.js';

const BOX_STYLE = Object.freeze({ maxHeight: '60vh', overflowY: 'auto', overflowAnchor: 'none' });

/**
 * Scrollable box of a channel's messages, oldest first. It starts at the newest message and
 * follows new ones only while the reader is there (see {@link applyScroll}).
 *
 * @param {object} props - Component props.
 * @param {Array<object>} props.messages - The messages, in ascending sequence.
 * @returns {React.ReactElement} The box.
 */
export default function MessageList({ messages }) {
  const box = useRef(null);
  const memory = useRef(createScrollMemory());

  useLayoutEffect(() => applyScroll(box.current, memory.current, messages), [messages]);

  return (
    <div
      ref={box}
      className="position-relative border rounded mb-3"
      style={BOX_STYLE}
      onScroll={() => trackScroll(box.current, memory.current)}
    >
      {messages.length === 0 && <p className="text-muted m-3">No messages yet.</p>}
      <ul className="list-group list-group-flush">
        {messages.map((message) => <MessageItem key={message.sequence} message={message} />)}
      </ul>
    </div>
  );
}
