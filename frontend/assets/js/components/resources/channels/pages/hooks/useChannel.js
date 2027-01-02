import { useEffect, useMemo, useState } from 'react';
import buildLoadEffect from '../../../apiTokens/pages/controllers/loadEffect.js';
import ChannelLoader from '../controllers/ChannelLoader.js';
import OlderMessagesController from '../controllers/OlderMessagesController.js';
import { mergeMessages } from '../controllers/messages.js';
import { buildChannelFeedEffect } from '../../../../../utils/polling/ChannelMessagePoller.js';

/**
 * State and actions of the channel page. It lives as long as one channel is shown: the page is
 * remounted for another one.
 *
 * @param {number} channelId - The channel id.
 * @returns {{state: object, handlers: object}} The page state (`notFound`, `channel`,
 *   `messages`, `loadError`, `olderPending`, `olderError`, `connectionLost`) and its handlers.
 */
export default function useChannel(channelId) {
  const [notFound, setNotFound] = useState(false);
  const [channel, setChannel] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loadError, setLoadError] = useState(null);
  const [olderPending, setOlderPending] = useState(false);
  const [olderError, setOlderError] = useState(null);
  const [feed, setFeed] = useState(null);
  const [connectionLost, setConnectionLost] = useState(false);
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
      setFeed({ cursor: loaded.nextCursor, hasMore: loaded.hasMore });
    },
    onNotFound: () => setNotFound(true),
    onError: setLoadError,
  }, isActive))(), [loader, channelId]);

  // The live feed starts only after a successful initial load, and stops once Not-found.
  useEffect(() => {
    if (!feed || notFound) {
      return undefined;
    }

    return buildChannelFeedEffect({
      channelId,
      cursor: feed.cursor,
      onMessages: (read) => setMessages((current) => mergeMessages(current, read)),
      onNotice: setConnectionLost,
      onNotFound: () => setNotFound(true),
    }, feed.hasMore)();
  }, [channelId, feed, notFound]);

  return {
    state: {
      notFound, channel, messages, loadError, olderPending, olderError, connectionLost,
    },
    handlers: {
      onNotFound: () => setNotFound(true),
      onRenamed: ({ name }) => setChannel((current) => ({ ...current, name })),
      onLoadOlder: (oldest) => older.load(channelId, oldest),
    },
  };
}
