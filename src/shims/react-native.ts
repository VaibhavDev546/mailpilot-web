export * from 'react-native-web';

type Btn = { text?: string; style?: string; onPress?: () => void };
export const Alert = {
  alert(title: string, message?: string, buttons?: Btn[]) {
    const text = [title, message].filter(Boolean).join('\n\n');
    const action = buttons?.find((b) => b.style !== 'cancel');
    if (!buttons || buttons.length < 2) { window.alert(text); action?.onPress?.(); }
    else if (window.confirm(text)) action?.onPress?.();
    else buttons.find((b) => b.style === 'cancel')?.onPress?.();
  },
};
export const Linking = {
  async openURL(url: string) {
    if (!/^(https?:|mailto:|tel:)/i.test(url)) url = `https://${url}`;
    const w = window.open(url, '_blank');
    if (w) w.opener = null; else window.location.assign(url);
  },
};
