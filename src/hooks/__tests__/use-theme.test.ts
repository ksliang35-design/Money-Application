/**
 * Tests for src/hooks/use-theme.ts
 *
 * useTheme delegates to useColorScheme and looks up a colour palette from
 * Colors.  We mock @/hooks/use-color-scheme (the non-web variant) to
 * control the returned scheme without touching react-native internals or
 * Platform.select(), which runs at module-load time inside theme.ts.
 *
 * @/global.css is stubbed via jest.config.js → src/__mocks__/fileMock.js
 * so that importing theme.ts does not crash the Jest transform.
 *
 * NOTE: renderHook in @testing-library/react-native v14 is async —
 * every renderHook call must be awaited.
 */

import { renderHook, act } from '@testing-library/react-native';
import { Colors } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

// Mock the color-scheme hook so tests can control the returned value.
// This avoids any react-native / Platform.select dependency chain from
// being exercised here.
jest.mock('@/hooks/use-color-scheme', () => ({
  useColorScheme: jest.fn(),
}));

import { useColorScheme } from '@/hooks/use-color-scheme';
const mockUseColorScheme = useColorScheme as jest.Mock;

beforeEach(() => {
  mockUseColorScheme.mockReset();
});

// ---------------------------------------------------------------------------
// Scheme → palette mapping
// ---------------------------------------------------------------------------

describe('scheme-to-palette mapping', () => {
  it('returns Colors.light when scheme is "light"', async () => {
    mockUseColorScheme.mockReturnValue('light');
    const { result } = await renderHook(() => useTheme());
    expect(result.current).toBe(Colors.light);
  });

  it('returns Colors.dark when scheme is "dark"', async () => {
    mockUseColorScheme.mockReturnValue('dark');
    const { result } = await renderHook(() => useTheme());
    expect(result.current).toBe(Colors.dark);
  });

  it('returns Colors.light when scheme is "unspecified" (maps to light)', async () => {
    mockUseColorScheme.mockReturnValue('unspecified');
    const { result } = await renderHook(() => useTheme());
    expect(result.current).toBe(Colors.light);
  });
});

// ---------------------------------------------------------------------------
// Palette shape — the returned object must always have every key consumers rely on
// ---------------------------------------------------------------------------

const EXPECTED_KEYS: Array<keyof typeof Colors.light> = [
  'text',
  'background',
  'backgroundElement',
  'backgroundSelected',
  'textSecondary',
];

describe('returned palette shape', () => {
  it.each([
    ['light', Colors.light],
    ['dark', Colors.dark],
  ] as const)('has all required keys for the %s theme', async (scheme, expected) => {
    mockUseColorScheme.mockReturnValue(scheme);
    const { result } = await renderHook(() => useTheme());

    for (const key of EXPECTED_KEYS) {
      expect(result.current).toHaveProperty(key);
      // Verify the value matches the constant exactly (not just its type).
      expect(result.current[key]).toBe(expected[key]);
    }
  });

  it('light palette contains the correct hex values', async () => {
    mockUseColorScheme.mockReturnValue('light');
    const { result } = await renderHook(() => useTheme());

    expect(result.current.text).toBe('#000000');
    expect(result.current.background).toBe('#ffffff');
    expect(result.current.backgroundElement).toBe('#F0F0F3');
    expect(result.current.backgroundSelected).toBe('#E0E1E6');
    expect(result.current.textSecondary).toBe('#60646C');
  });

  it('dark palette contains the correct hex values', async () => {
    mockUseColorScheme.mockReturnValue('dark');
    const { result } = await renderHook(() => useTheme());

    expect(result.current.text).toBe('#ffffff');
    expect(result.current.background).toBe('#000000');
    expect(result.current.backgroundElement).toBe('#212225');
    expect(result.current.backgroundSelected).toBe('#2E3135');
    expect(result.current.textSecondary).toBe('#B0B4BA');
  });
});

// ---------------------------------------------------------------------------
// Re-render behaviour
// ---------------------------------------------------------------------------

describe('re-renders', () => {
  it('returns the updated palette when scheme changes between renders', async () => {
    mockUseColorScheme.mockReturnValue('light');
    const { result, rerender } = await renderHook(() => useTheme());
    expect(result.current).toBe(Colors.light);

    mockUseColorScheme.mockReturnValue('dark');
    // Must await act so the HookContainer's useEffect fires and updates
    // result.current before we assert.
    await act(async () => {
      rerender({});
    });
    expect(result.current).toBe(Colors.dark);
  });
});
