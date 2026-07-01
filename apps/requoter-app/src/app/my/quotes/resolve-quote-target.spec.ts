import { IQuoteSpace, resolveQuoteTarget } from './resolve-quote-target';

const family: IQuoteSpace = { id: 's1', type: 'family', title: 'Family' };
const priv: IQuoteSpace = { id: 's2', type: 'private', title: 'Personal' };

describe('resolveQuoteTarget', () => {
  it('returns no-space when the user has no spaces', () => {
    expect(resolveQuoteTarget([])).toEqual({ action: 'no-space' });
  });

  it('returns no-space even when a stale current space is set but the user has none', () => {
    expect(resolveQuoteTarget([], { id: 's1', type: 'family' })).toEqual({
      action: 'no-space',
    });
  });

  it('onboards straight into the only space when there is exactly one', () => {
    expect(resolveQuoteTarget([priv])).toEqual({
      action: 'onboard',
      space: priv,
    });
  });

  it('asks the user to pick when there are several spaces and none is current', () => {
    expect(resolveQuoteTarget([family, priv])).toEqual({
      action: 'pick',
      spaces: [family, priv],
    });
  });

  it('fast-paths to the current space when it is still one of the user spaces', () => {
    expect(
      resolveQuoteTarget([family, priv], { id: 's2', type: 'private' }),
    ).toEqual({ action: 'onboard', space: priv });
  });

  it('ignores a stale current space that is no longer in the user list', () => {
    expect(
      resolveQuoteTarget([family, priv], { id: 'gone', type: 'company' }),
    ).toEqual({ action: 'pick', spaces: [family, priv] });
  });

  it('carries the user-list brief (type/title), not the bare current ref', () => {
    // current only has {id,type}; the returned space must be the full brief.
    const result = resolveQuoteTarget([family, priv], {
      id: 's1',
      type: 'family',
    });
    expect(result).toEqual({ action: 'onboard', space: family });
  });
});
