// Web only: react-native-web's Alert.alert does nothing, so route it to the browser dialogs.
import { Alert } from 'react-native';
type Btn = { text?: string; style?: string; onPress?: () => void };
(Alert as unknown as { alert: unknown }).alert = (title: string, message?: string, buttons: Btn[] = []) => {
  const text = [title, message].filter(Boolean).join('\n\n');
  if (buttons.length < 2) { window.alert(text); buttons[0]?.onPress?.(); return; }
  if (window.confirm(text)) buttons.find((b) => b.style !== 'cancel')?.onPress?.();
  else buttons.find((b) => b.style === 'cancel')?.onPress?.();
};
