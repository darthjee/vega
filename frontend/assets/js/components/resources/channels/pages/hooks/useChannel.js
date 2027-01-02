import { useEffect, useMemo, useState } from 'react';
import buildLoadEffect from '../../../apiTokens/pages/controllers/loadEffect.js';
import ChannelLoader from '../controllers/ChannelLoader.js';
import OlderMessagesController from '../controllers/OlderMessagesController.js';
import { mergeMessages } from '../controllers/messages.js';

/**
 * State and actions of the channel page. It lives as long as one channel is shown: the page is
 * remounted for another one.
 *
 * @param {number} channelId - The channel id.
 * @returns {{state: object, handlers: object}} The page state (`notFound`, `channel`,
 *   `messages`, `loadError`, `olderPending`, `olderError`) and its handlers.
 */
export default function useChannel(channelId) {
  const [notFound, setNotFound] = useState(false);
  const [channel, setChannel] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loadError, setLoadError] = useState(null);
  const [olderPending, setOlderPending] = useState(false);
  const [olderError, setOlderError] = useState(null);
  const loader = useMemo(() => new ChannelLoader(), []);
  const older = useMemo(() => new OlderMessagesController({
    setPending: setOlderPending,
    setError: setOlderError,
    onLoaded: (read) => setMessages((current) => mergeMessages(current, read)),
  }), []);

  useEffect(() => buildLoadEffect((isActive) => loader.load(channelId, {
    onLoaded: (loaded) => {
      setChannel(loaded.channel);
      setMessages((current) => mergeMessages(current, loaded.messages));
    },
    onNotFound: () => setNotFound(true),
    onError: setLoadError,
  }, isActive))(), [loader, channelId]);

  return {
    state: {
      notFound, channel, messages, loadError, olderPending, olderError,
    },
    handlers: {
      onNotFound: () => setNotFound(true),
      onRenamed: ({ name }) => setChannel((current) => ({ ...current, name })),
      onLoadOlder: (oldest) => older.load(channelId, oldest),
    },
  };
}
