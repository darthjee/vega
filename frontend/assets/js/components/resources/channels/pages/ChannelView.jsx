import NotFound from '../../../common/notFound/NotFound.jsx';
import useChannel from './hooks/useChannel.js';
import ChannelViewHelper from './helpers/ChannelViewHelper.jsx';

/**
 * View of one channel: rename, history and (after a `404`) Not-found.
 *
 * @param {object} props - Component props.
 * @param {number} props.channelId - The channel id.
 * @returns {React.ReactElement} The view.
 */
export default function ChannelView({ channelId }) {
  const { state, handlers } = useChannel(channelId);

  if (state.notFound) {
    return <NotFound />;
  }

  return ChannelViewHelper.render(state, handlers);
}
