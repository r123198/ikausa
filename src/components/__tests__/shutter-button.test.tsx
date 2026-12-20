import * as Haptics from 'expo-haptics';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';

import { ShutterButton } from '@/components/shutter-button';

// Motion isn't under test; a static stand-in avoids Reanimated's native runtime.
jest.mock('react-native-reanimated', () => {
  // jest.mock factories run before imports, so they have to require.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { View } = require('react-native');
  return {
    __esModule: true,
    default: { View },
    Easing: { linear: () => 0 },
    cancelAnimation: () => {},
    useAnimatedStyle: (fn: () => object) => fn(),
    useReducedMotion: () => false,
    useSharedValue: (value: number) => ({ value }),
    withRepeat: (value: number) => value,
    withTiming: (value: number) => value,
  };
});
jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(() => Promise.resolve()),
  ImpactFeedbackStyle: { Medium: 'medium' },
}));
jest.mock('@/global.css', () => ({}));

const impactAsync = jest.mocked(Haptics.impactAsync);

function render(props: { disabled: boolean; isSaving: boolean }) {
  const onPress = jest.fn();
  let tree!: ReactTestRenderer;
  act(() => {
    tree = create(<ShutterButton {...props} onPress={onPress} />);
  });
  // Pressable is memo-wrapped, so it's found by label; the first match is the outermost.
  const [button] = tree.root.findAllByProps({ accessibilityLabel: 'Take photo' });
  return { root: tree.root, button, onPress };
}

beforeEach(() => impactAsync.mockClear());

test('plays a haptic and takes the photo when tapped', () => {
  const { root, button, onPress } = render({ disabled: false, isSaving: false });

  act(() => button.props.onPress());

  expect(impactAsync).toHaveBeenCalledTimes(1);
  expect(onPress).toHaveBeenCalledTimes(1);
  expect(root.findAllByProps({ testID: 'saving-ring' })).toHaveLength(0);
});

test('still takes the photo when the haptic fails', async () => {
  const logged = jest.spyOn(console, 'error').mockImplementation(() => {});
  impactAsync.mockRejectedValueOnce(new Error('unavailable'));
  const { button, onPress } = render({ disabled: false, isSaving: false });

  await act(async () => button.props.onPress());

  expect(onPress).toHaveBeenCalledTimes(1);
  expect(logged).toHaveBeenCalledTimes(1);
  logged.mockRestore();
});

test('shows the ring and stays disabled while a shot is saving', () => {
  const { root, button } = render({ disabled: true, isSaving: true });

  expect(root.findAllByProps({ testID: 'saving-ring' }).length).toBeGreaterThan(0);
  expect(button.props.disabled).toBe(true);
  expect(button.props.accessibilityState).toEqual({ disabled: true, busy: true });
});
