import { useNavStore } from '../store/navStore';
import { HomeScreen } from '../screens/home/HomeScreen';
import { SettingsScreen } from '../screens/settings/SettingsScreen';
import { SupportScreen } from '../screens/support/SupportScreen';
import { ProScreen } from '../screens/pro/ProScreen';
import { ReservedScreen } from '../screens/ReservedScreen';

export function ScreenHost() {
  const current = useNavStore((s) => s.stack[s.stack.length - 1]);

  switch (current) {
    case 'home':
      return <HomeScreen />;
    case 'settings':
      return <SettingsScreen />;
    case 'support':
      return <SupportScreen />;
    case 'pro':
      return <ProScreen />;
    case 'editor':
      return <ReservedScreen name="Editor" />; // TODO(next recording) future: the editor
  }
}
