import { ISpaceRef, SpaceType } from '@sneat/core';

/** One of the current user's spaces, reduced to what the quote flow needs. */
export interface IQuoteSpace {
  readonly id: string;
  readonly type: SpaceType;
  readonly title: string;
}

/**
 * Where "Create a new quote" should send the user. The onboarding form is
 * space-scoped (`space/:spaceType/:spaceID/onboarding`), so the space-less
 * quotes dashboard must resolve a space before launching it:
 *  - `onboard` — one unambiguous space; go straight to its onboarding.
 *  - `pick`    — several spaces and none is "current"; let the user choose.
 *  - `no-space`— the user has no spaces; they must create one first.
 */
export type QuoteTarget =
  | { readonly action: 'onboard'; readonly space: IQuoteSpace }
  | { readonly action: 'pick'; readonly spaces: readonly IQuoteSpace[] }
  | { readonly action: 'no-space' };

/**
 * Decide where a "Create a new quote" tap goes, given the user's spaces and the
 * last-active space persisted by `@sneat/core`'s current-space storage.
 *
 * Fast path: if a `current` space is set and still belongs to the user, quote in
 * it — they were just working there. Otherwise a single space is unambiguous;
 * multiple spaces need a picker; no spaces is a dead end the caller must handle.
 * A stale `current` (no longer in the user's spaces) is ignored.
 */
export function resolveQuoteTarget(
  spaces: readonly IQuoteSpace[],
  current?: ISpaceRef,
): QuoteTarget {
  if (spaces.length === 0) {
    return { action: 'no-space' };
  }
  if (current) {
    const match = spaces.find((s) => s.id === current.id);
    if (match) {
      return { action: 'onboard', space: match };
    }
  }
  if (spaces.length === 1) {
    return { action: 'onboard', space: spaces[0] };
  }
  return { action: 'pick', spaces };
}
