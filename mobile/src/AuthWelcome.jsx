import { Image, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native'
import { colors } from './ui.jsx'

export function AuthHeader() {
  return <View style={styles.top}>
    <Image accessibilityLabel="Atlas" source={require('../../src/img/logo.png')} style={styles.logo} />
    <View accessible={false} importantForAccessibility="no-hide-descendants" style={styles.dots}>
      <View style={[styles.dot, styles.active]} /><View style={styles.dot} /><View style={styles.dot} />
    </View>
  </View>
}

export function AuthWelcome({ onLogin, onRegister, onInvite }) {
  const { width } = useWindowDimensions()
  const fontSize = Math.min(66, Math.max(37, width * 0.123))

  return <View style={styles.screen}>
    <AuthHeader />
    <View style={styles.hero}>
      <Text style={styles.kicker}>TREINE. ACOMPANHE. EVOLUA.</Text>
      <Text accessibilityRole="header" style={[styles.title, { fontSize, lineHeight: fontSize * 1.04 }]}>
        Sustente sua força.{'\n'}<Text style={styles.accent}>Supere seus limites.</Text>
      </Text>
      <Text style={styles.copy}>Treinos, evolução e contato com seu treinador em uma experiência direta e feita para manter sua constância.</Text>
    </View>
    <View style={styles.actions}>
      <WelcomeButton title="Entrar" primary onPress={onLogin} />
      <WelcomeButton title="Criar conta" onPress={onRegister} />
      <WelcomeButton title="Tenho um convite" onPress={onInvite} />
      <Text style={styles.foot}>Atlas · treino conectado</Text>
    </View>
  </View>
}

function WelcomeButton({ title, primary, onPress }) {
  return <Pressable accessibilityRole="button" onPress={onPress}
    style={({ pressed }) => [styles.button, primary && styles.primary, pressed && styles.pressed]}>
    <Text style={[styles.buttonText, primary && { color: colors.ink }]}>{title}</Text>
  </Pressable>
}

const styles = StyleSheet.create({
  screen: { flexGrow: 1 },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  logo: { width: 110, height: 110, resizeMode: 'contain' },
  dots: { flexDirection: 'row', gap: 8 },
  dot: { width: 11, height: 11, borderRadius: 6, backgroundColor: '#e9ecf2' },
  active: { backgroundColor: colors.lime },
  hero: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 8, paddingTop: 35, paddingBottom: 36, gap: 16 },
  kicker: { color: colors.lime, fontSize: 11, fontWeight: '800', letterSpacing: 2 },
  title: { color: '#fff', fontWeight: '900', letterSpacing: -2.5 },
  accent: { color: colors.lime },
  copy: { color: '#b9c0c9', fontSize: 14, lineHeight: 23, maxWidth: 490 },
  actions: { backgroundColor: '#182738', borderTopLeftRadius: 34, borderTopRightRadius: 34,
    marginHorizontal: -18, padding: 28, gap: 18 },
  button: { minHeight: 56, borderRadius: 999, borderWidth: 2, borderColor: '#e9ecf2',
    justifyContent: 'center', alignItems: 'center', paddingHorizontal: 14 },
  primary: { backgroundColor: colors.lime, borderColor: colors.lime },
  pressed: { opacity: 0.75 },
  buttonText: { color: '#fff', fontWeight: '800', fontSize: 16 },
  foot: { color: '#e9ecf2', textAlign: 'center', marginTop: 7 },
})
