import { useEffect, useMemo, useState } from 'react';
import buildLoadEffect from '../../apiTokens/pages/controllers/loadEffect.js';
import ChannelListLoader from './controllers/ChannelListLoader.js';
import ChannelsHelper from './helpers/ChannelsHelper.jsx';

/**
 * Channel list page (`#/channels`): the user's channels, fetched on each visit, and the form to
 * create one.
 *
 * @returns {React.ReactElement} The rendered page.
 */
export default function Channels() {
  const [channels, setChannels] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const loader = useMemo(() => new ChannelListLoader(), []);

  useEffect(() => buildLoadEffect((isActive) => loader.load({
    onLoaded: setChannels, onError: setLoadError,
  }, isActive))(), [loader]);

  return ChannelsHelper.render({ channels, loadError }, {
    onCreated: (channel) => setChannels((current) => [...current, channel]),
  });
}
