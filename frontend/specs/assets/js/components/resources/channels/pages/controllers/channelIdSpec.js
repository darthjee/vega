import channelIdFrom from '../../../../../../../../assets/js/components/resources/channels/pages/controllers/channelId.js';
import { installFakeWindow, uninstallFakeWindow } from '../../../../../../../support/fakeWindow.js';

describe('channelIdFrom', () => {
  afterEach(uninstallFakeWindow);

  it('reads the id, ignoring a query string', () => {
    expect(channelIdFrom('#/channels/7?x=1')).toBe(7);
  });

  ['#/channels/abc', '#/channels/0', '#/channels/07', '#/channels/2147483648', '#/channels', '']
    .forEach((hash) => {
      it(`answers null for ${JSON.stringify(hash)}`, () => {
        expect(channelIdFrom(hash)).toBeNull();
      });
    });

  it('defaults to the location hash', () => {
    installFakeWindow({ location: { hash: '#/channels/3' } });

    expect(channelIdFrom()).toBe(3);
  });

  it('answers null without a window', () => {
    expect(channelIdFrom()).toBeNull();
  });
});
