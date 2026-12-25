import { View } from './react-native';
export type Edge = 'top' | 'bottom' | 'left' | 'right';
export function SafeAreaView({ edges, ...props }: any) { return <View {...props} />; }
