import useOwnerContext from '../../../common/ownerContext/hooks/useOwnerContext.js';
import NotFound from '../../../common/notFound/NotFound.jsx';
import ChannelView from './ChannelView.jsx';
import channelIdFrom from './controllers/channelId.js';

/**
 * Channel page (`#/channels/:id`). A malformed id shows Not-found without any request.
 *
 * @returns {React.ReactElement} The rendered page.
 */
export default function ChannelShow() {
  // The page element is the same for every channel; the context value changes on each route
  // change, so reading it rerenders the page with the new hash.
  useOwnerContext();
  const channelId = channelIdFrom();

  if (channelId === null) {
    return <NotFound />;
  }

  return <ChannelView key={channelId} channelId={channelId} />;
}
