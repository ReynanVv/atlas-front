import { useRef, useState } from 'react'
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native'

export const colors = { ink: '#0b1b3a', muted: '#526075', line: '#d7dee9', bg: '#f1f4f8', lime: '#b8e400', danger: '#a1283b' }

export function useAction() {
  const pending = useRef(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function run(task) {
    if (pending.current) return
    pending.current = true
    setBusy(true)
    setError('')
    try { await task() } catch (failure) { setError(failure.message || 'Não foi possível concluir a ação.') }
    finally {
      pending.current = false
      setBusy(false)
    }
  }
  return { busy, error, setError, run }
}

export function Button({ title, onPress, busy, disabled, secondary, selected, style }) {
  return <Pressable
    accessibilityRole="button"
    accessibilityState={{ disabled: Boolean(disabled || busy), ...(selected == null ? {} : { selected }) }}
    disabled={disabled || busy}
    onPress={onPress}
    style={({ pressed }) => [styles.button, secondary && !selected && styles.secondary,
      selected && styles.selected, style, (pressed || disabled) && styles.dim]}
  >
    {busy ? <ActivityIndicator color={colors.ink} /> : <Text style={styles.buttonText}>{title}</Text>}
  </Pressable>
}

export function Field({ label, multiline, style, ...props }) {
  return <View style={[styles.field, style]}>
    <Text style={styles.label}>{label}</Text>
    <TextInput accessibilityLabel={label} placeholderTextColor={colors.muted}
      multiline={multiline} style={[styles.input, multiline && styles.multiline]} {...props} />
  </View>
}

export function ErrorText({ children }) {
  return children ? <Text accessibilityRole="alert" style={styles.error}>{children}</Text> : null
}

export function Card({ children, style }) {
  return <View style={[styles.card, style]}>{children}</View>
}
export function Heading({ children }) { return <Text accessibilityRole="header" style={styles.heading}>{children}</Text> }
export function Subtitle({ children }) { return <Text accessibilityRole="header" style={styles.subtitle}>{children}</Text> }
export function Copy({ children }) { return <Text style={styles.copy}>{children}</Text> }

export const styles = StyleSheet.create({
  heading: { fontSize: 32, fontWeight: '800', letterSpacing: -1.2, color: colors.ink },
  subtitle: { fontSize: 19, fontWeight: '800', letterSpacing: -0.3, color: colors.ink },
  copy: { fontSize: 15, color: colors.muted, lineHeight: 22 },
  label: { color: colors.ink, fontSize: 13, fontWeight: '700' },
  field: { gap: 5 },
  card: { padding: 16, gap: 12, backgroundColor: '#fff', borderColor: colors.line, borderWidth: 1, borderRadius: 18 },
  button: { backgroundColor: colors.lime, minHeight: 46, paddingVertical: 9, paddingHorizontal: 12,
    justifyContent: 'center', alignItems: 'center', borderRadius: 11, borderWidth: 1, borderColor: 'transparent' },
  buttonText: { color: colors.ink, textAlign: 'center', fontSize: 14, fontWeight: '800' },
  secondary: { backgroundColor: '#fff', borderColor: colors.line },
  selected: { borderColor: colors.ink },
  dim: { opacity: 0.55 },
  input: { color: colors.ink, backgroundColor: colors.bg, borderWidth: 1, borderColor: colors.line,
    borderRadius: 10, paddingHorizontal: 11, paddingVertical: 9, minHeight: 46, fontSize: 16 },
  multiline: { minHeight: 72, textAlignVertical: 'top' },
  error: { color: colors.danger, borderRadius: 10, backgroundColor: '#fff1f2', padding: 10, fontSize: 14 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  stack: { gap: 10 },
  fill: { flex: 1 },
})
