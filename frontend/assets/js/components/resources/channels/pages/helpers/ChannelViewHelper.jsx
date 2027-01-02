import ChannelsClient from '../../../../../client/ChannelsClient.js';
import ChannelNameForm from '../ChannelNameForm.jsx';
import MessageList from '../MessageList.jsx';

/**
 * Render the "load older" control, only while sequence `1` is not shown.
 *
 * @param {object} state - The page state.
 * @param {Function} onLoadOlder - Receives the lowest sequence shown.
 * @returns {React.ReactElement|null} The control, or `null`.
 */
function renderLoadOlder(state, onLoadOlder) {
  const { messages, olderPending, olderError } = state;
  const oldest = messages.at(0)?.sequence;

  if (!(oldest > 1)) {
    return null;
  }

  return (
    <div className="mb-2">
      {olderError && <div className="alert alert-danger" role="alert">{olderError}</div>}
      <button
        type="button"
        className="btn btn-sm btn-outline-secondary"
        disabled={olderPending}
        onClick={() => onLoadOlder(oldest)}
      >
        Load older
      </button>
    </div>
  );
}

/**
 * Render the notice shown while the live feed is failing.
 *
 * @param {boolean} connectionLost - Whether the last live read failed.
 * @returns {React.ReactElement|null} The notice, or `null`.
 */
function renderConnectionNotice(connectionLost) {
  if (!connectionLost) {
    return null;
  }

  return (
    <div className="alert alert-warning" role="status">
      New messages could not be read. Retrying…
    </div>
  );
}

/**
 * Render the channel: its name, id, token page link, rename form and messages.
 *
 * @param {object} state - The loaded page state.
 * @param {object} handlers - The page handlers.
 * @returns {React.ReactElement} The channel.
 */
function renderChannel(state, handlers) {
  const { channel, messages } = state;
  const rename = (name) => ChannelsClient.rename(channel.id, name);

  return (
    <>
      <h1 className="text-break">{channel.name}</h1>
      <p>
        {`Channel id: ${channel.id} · `}
        <a href="#/api-tokens">API tokens</a>
      </p>
      <ChannelNameForm
        idPrefix="rename-channel"
        submitLabel="Rename"
        initialName={channel.name}
        request={rename}
        onSuccess={handlers.onRenamed}
        onNotFound={handlers.onNotFound}
      />
      {renderLoadOlder(state, handlers.onLoadOlder)}
      {renderConnectionNotice(state.connectionLost)}
      <MessageList messages={messages} />
    </>
  );
}

/**
 * Render the body: an error, a loading notice or the channel.
 *
 * @param {object} state - The page state.
 * @param {object} handlers - The page handlers.
 * @returns {React.ReactElement} The page body.
 */
function renderBody(state, handlers) {
  if (state.loadError) {
    return <div className="alert alert-danger">{state.loadError}</div>;
  }

  if (!state.channel) {
    return <p className="text-muted">Loading…</p>;
  }

  return renderChannel(state, handlers);
}

/**
 * Rendering helper for the channel page. There is no message input: the owner does not post.
 */
const ChannelViewHelper = {
  /**
   * Render the channel page.
   *
   * @param {{channel: (object|null), messages: Array<object>, loadError: (string|null),
   *   olderPending: boolean, olderError: (string|null), connectionLost: boolean}} state - The page state (`channel` is
   *   `null` while loading).
   * @param {{onRenamed: Function, onNotFound: Function, onLoadOlder: Function}} handlers - The
   *   page handlers.
   * @returns {React.ReactElement} The page.
   */
  render(state, handlers) {
    return <div className="container mt-4">{renderBody(state, handlers)}</div>;
  },
};

export default ChannelViewHelper;
