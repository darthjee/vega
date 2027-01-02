import ChannelsClient from '../../../../../client/ChannelsClient.js';
import ChannelNameForm from '../ChannelNameForm.jsx';

/**
 * Create a channel.
 *
 * @param {string} name - The trimmed channel name.
 * @returns {Promise<object|undefined>} The created channel.
 */
function createChannel(name) {
  return ChannelsClient.create(name);
}

/**
 * Render the create form, only once the list has loaded (so the new row can join it).
 *
 * @param {Array<object>|null} channels - The channels, `null` while loading.
 * @param {Function} onCreated - Receives the created channel.
 * @returns {React.ReactElement|null} The form, or `null`.
 */
function renderCreateForm(channels, onCreated) {
  if (!channels) {
    return null;
  }

  return (
    <ChannelNameForm
      idPrefix="new-channel"
      submitLabel="Create channel"
      request={createChannel}
      onSuccess={onCreated}
      clearOnSuccess
    />
  );
}

/**
 * Render the table of channels.
 *
 * @param {Array<object>} channels - The channels.
 * @returns {React.ReactElement} The table.
 */
function renderTable(channels) {
  return (
    <table className="table">
      <thead>
        <tr>
          <th>Name</th>
          <th>Created</th>
        </tr>
      </thead>
      <tbody>
        {channels.map((channel) => (
          <tr key={channel.id}>
            <td className="text-break">
              <a href={`#/channels/${channel.id}`}>{channel.name}</a>
            </td>
            <td>{new Date(channel.createdAt).toLocaleString()}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/**
 * Render the body: an error, a loading notice, the empty state or the table.
 *
 * @param {{channels: (Array<object>|null), loadError: (string|null)}} state - Page state.
 * @returns {React.ReactElement} The page body.
 */
function renderBody({ channels, loadError }) {
  if (loadError) {
    return <div className="alert alert-danger">{loadError}</div>;
  }

  if (!channels) {
    return <p className="text-muted">Loading…</p>;
  }

  if (channels.length === 0) {
    return <p className="text-muted">No channels yet.</p>;
  }

  return renderTable(channels);
}

/**
 * Rendering helper for the channel list page.
 */
const ChannelsHelper = {
  /**
   * Render the channel list and the create form.
   *
   * @param {{channels: (Array<object>|null), loadError: (string|null)}} state - The channels
   *   (`null` while loading) and the load error.
   * @param {{onCreated: Function}} handlers - The page handlers.
   * @returns {React.ReactElement} The page.
   */
  render(state, handlers) {
    return (
      <div className="container mt-4">
        <h1>Channels</h1>
        {renderCreateForm(state.channels, handlers.onCreated)}
        {renderBody(state)}
      </div>
    );
  },
};

export default ChannelsHelper;
