import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import {
  IsChannelName,
  IsMessageAuthor,
  IsMessageContent,
} from '../../src/channel/dto/channel-field-rules.js';
import { ChannelNameDto } from '../../src/channel/dto/channel-name.dto.js';

class AuthorSample {
  @IsMessageAuthor()
    author!: string;
}

class ContentSample {
  @IsMessageContent()
    content!: string;
}

class NameSample {
  @IsChannelName()
    name!: string;
}

const EMOJI = '\u{1F600}';
const NOT_STRINGS = [undefined, null, 42, true, ['a'], { a: 1 }];
const SURROGATES = ['\ud800', 'a\udc00b', '\ude00\ud83d'];

async function accepts(type: new () => object, field: string, value: unknown): Promise<boolean> {
  const errors = await validate(plainToInstance(type, { [field]: value }));
  return errors.length === 0;
}

describe.each([
  ['name', NameSample, 100],
  ['name', ChannelNameDto, 100],
  ['author', AuthorSample, 64],
] as const)('%s rules (%p)', (field, type, max) => {
  it.each(['a', 'a'.repeat(max), EMOJI.repeat(max), `  ${'a'.repeat(max)}  `, 'Agent \u00e9 \u6f22'])(
    'accepts %p',
    async (value) => {
      await expect(accepts(type, field, value)).resolves.toBe(true);
    },
  );

  it.each(['', '   ', '\n\t', 'a'.repeat(max + 1), EMOJI.repeat(max + 1)])('rejects %p', async (value) => {
    await expect(accepts(type, field, value)).resolves.toBe(false);
  });

  it.each(['a\u0000b', 'a\nb', 'a\tb', 'a\u007fb', 'a\u0085b', ...SURROGATES])('rejects %p', async (value) => {
    await expect(accepts(type, field, value)).resolves.toBe(false);
  });

  it.each(NOT_STRINGS)('rejects a non-string or missing value (%p)', async (value) => {
    await expect(accepts(type, field, value)).resolves.toBe(false);
  });

  it('trims the value without folding or normalizing it', () => {
    const instance = plainToInstance(type, { [field]: '  Ae\u0301  ' });

    expect((instance as unknown as Record<string, string>)[field]).toBe('Ae\u0301');
  });
});

describe('content rules', () => {
  it.each([
    'a',
    'a'.repeat(4000),
    EMOJI.repeat(4000),
    'line one\nline two\tend',
    '  padded  ',
  ])('accepts %p', async (value) => {
    await expect(accepts(ContentSample, 'content', value)).resolves.toBe(true);
  });

  it.each([
    '',
    '   ',
    ' \n\t ',
    'a'.repeat(4001),
    EMOJI.repeat(4001),
    'a\u0000b',
    'a\r\nb',
    'a\u001bb',
    'a\u007fb',
    'a\u0085b',
    ...SURROGATES,
  ])('rejects %p', async (value) => {
    await expect(accepts(ContentSample, 'content', value)).resolves.toBe(false);
  });

  it.each(NOT_STRINGS)('rejects a non-string or missing value (%p)', async (value) => {
    await expect(accepts(ContentSample, 'content', value)).resolves.toBe(false);
  });

  it('keeps the value as sent', () => {
    const content = '  e\u0301\n\t ';

    expect(plainToInstance(ContentSample, { content }).content).toBe(content);
  });
});
