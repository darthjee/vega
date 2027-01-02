const PRE_WRAP = Object.freeze({ whiteSpace: 'pre-wrap' });

/**
 * One message of a channel. The author label and the content are untrusted, so they are only
 * rendered as React text: no HTML or Markdown is interpreted and no link is created.
 *
 * @param {object} props - Component props.
 * @param {{sequence: number, author: string, content: string, createdAt: string}} props.message -
 *   The message.
 * @returns {React.ReactElement} The list item.
 */
export default function MessageItem({ message }) {
  const {
    sequence, author, content, createdAt,
  } = message;

  return (
    <li className="list-group-item" data-sequence={sequence}>
      <div className="small text-muted">
        <strong className="text-break" style={PRE_WRAP}>{author}</strong>
        {' (self-chosen, not verified) · '}
        <time dateTime={createdAt}>{new Date(createdAt).toLocaleString()}</time>
      </div>
      <div className="text-break" style={PRE_WRAP}>{content}</div>
    </li>
  );
}
