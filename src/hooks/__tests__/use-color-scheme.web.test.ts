/**
 * Tests for src/hooks/use-color-scheme.web.ts
 *
 * Imported by its FULL platform-qualified path (.web) so Jest's haste
 * resolver (defaultPlatform: 'ios') doesn't silently resolve to the
 * plain re-export in use-color-scheme.ts instead.
 *
 * NOTE: renderHook in @testing-library/react-native v14 is async —
 * every renderHook call must be awaited.
 *
 * Strategy for the pre-hydration branch:
 *   renderHook flushes useEffect synchronously inside act, so you cannot
 *   observe the initial render value after the call returns.  We spy on
 *   React.useEffect and replace it with a no-op for that block of tests,
 *   preventing setHasHydrated(true) from running and leaving the hook
 *   stuck in the un-hydrated state.
 *
 * Why NOT jest.requireActual('react-native') spread:
 *   The full react-native module pulls in native TurboModules (DevMenu etc.)
 *   that are unavailable in Jest's node environment and throw
 *   "Invariant Violation: TurboModuleRegistry.getEnforcing … could not be found".
 *   We therefore mock only the exports the web hook and expo setup path need.
 *
 * Hoisting note:
 *   jest.mock() calls are hoisted by babel-jest to run before any imports.
 *   Variables declared with `const` outside the factory are NOT hoisted, so
 *   the factory must NOT reference outer `const` variables — it would see
 *   `undefined`.  Instead we reach the mock function via jest.mocked() or
 *   a module-level import after the jest.mock() declaration.
 */

import React from 'react';
import { renderHook, act } from '@testing-library/react-native';

// Must be declared inside the factory to avoid the hoisting trap.
// We retrieve the same jest.fn() reference via the mocked import below.
jest.mock('react-native', () => ({
  useColorScheme: jest.fn(),
  Platform: {
    OS: 'ios',
    select: (specifics: Record<string, unknown>) =>
      specifics['ios'] ?? specifics['native'] ?? specifics['default'],
  },
}));

// Import AFTER jest.mock() so the module cache has our mock in place.
// Babel hoists jest.mock, so by the time these imports are evaluated the
// mock factory has already run.
import { useColorScheme } from '../use-color-scheme.web';
import { useColorScheme as rnUseColorScheme } from 'react-native';

// Cast to jest.Mock so we can call mockReturnValue / mockReset.
const mockUseColorScheme = rnUseColorScheme as jest.Mock;

beforeEach(() => {
  // Clear mock return values and call history between tests.
  mockUseColorScheme.mockReset();
});

// ---------------------------------------------------------------------------
// Pre-hydration behaviour — useEffect blocked so hasHydrated stays false
// ---------------------------------------------------------------------------

describe('before hydration (useEffect blocked)', () => {
  let useEffectSpy: jest.SpyInstance;

  beforeEach(() => {
    // Prevent setHasHydrated(true) from firing so we can assert the
    // initial "not yet hydrated" return value of 'light'.
    useEffectSpy = jest
      .spyOn(React, 'useEffect')
      .mockImplementation(() => {});
  });

  afterEach(() => {
    useEffectSpy.mockRestore();
  });

  it('returns "light" when the system scheme is "dark"', async () => {
    mockUseColorScheme.mockReturnValue('dark');
    const { result } = await renderHook(() => useColorScheme());
    expect(result.current).toBe('light');
  });

  it('returns "light" when the system scheme is "light"', async () => {
    mockUseColorScheme.mockReturnValue('light');
    const { result } = await renderHook(() => useColorScheme());
    expect(result.current).toBe('light');
  });

  it('returns "light" when the system scheme is null', async () => {
    mockUseColorScheme.mockReturnValue(null);
    const { result } = await renderHook(() => useColorScheme());
    expect(result.current).toBe('light');
  });
});

// ---------------------------------------------------------------------------
// Post-hydration behaviour — useEffect runs normally
// ---------------------------------------------------------------------------

describe('after hydration (useEffect runs)', () => {
  it('returns "light" when the system scheme is "light"', async () => {
    mockUseColorScheme.mockReturnValue('light');
    const { result } = await renderHook(() => useColorScheme());
    expect(result.current).toBe('light');
  });

  it('returns "dark" when the system scheme is "dark"', async () => {
    mockUseColorScheme.mockReturnValue('dark');
    const { result } = await renderHook(() => useColorScheme());
    expect(result.current).toBe('dark');
  });

  it('returns null when the system scheme is null (no override post-hydration)', async () => {
    mockUseColorScheme.mockReturnValue(null);
    const { result } = await renderHook(() => useColorScheme());
    expect(result.current).toBeNull();
  });

  it('returns undefined when the system scheme is undefined (no override post-hydration)', async () => {
    mockUseColorScheme.mockReturnValue(undefined);
    const { result } = await renderHook(() => useColorScheme());
    expect(result.current).toBeUndefined();
  });

  it('surfaces the real scheme once the effect fires (transitions from light fallback)', async () => {
    // renderHook wraps the initial render in act, flushing useEffect so
    // hasHydrated becomes true before we first read result.current.
    mockUseColorScheme.mockReturnValue('dark');
    const { result } = await renderHook(() => useColorScheme());
    expect(result.current).toBe('dark');
  });

  it('reflects new system scheme on re-render', async () => {
    mockUseColorScheme.mockReturnValue('light');
    const { result, rerender } = await renderHook(() => useColorScheme());
    expect(result.current).toBe('light');

    mockUseColorScheme.mockReturnValue('dark');
    // Must await act so the HookContainer's useEffect fires and updates
    // result.current before we assert.
    await act(async () => {
      rerender({});
    });

    expect(result.current).toBe('dark');
  });
});
