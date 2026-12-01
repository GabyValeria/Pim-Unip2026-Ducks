import { Stack } from 'expo-router';
import { useTema } from '../../lib/tema';

export default function LayoutAuthRotas() {
  const { cores } = useTema();
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: cores.fundo } }} />;
}
