import { View } from 'react-native'
import { Button, styles } from './ui.jsx'
import { weekdays } from './workout-draft.js'

export function Days({ value, available, onChange }) {
  return <View style={styles.row}>
    {weekdays.map(({ day, label }) => <Button key={day} title={label} secondary
      disabled={available != null && !available.includes(day)} selected={value.includes(day)}
      onPress={() => onChange(value.includes(day)
        ? value.filter((item) => item !== day)
        : [...value, day].sort((a, b) => a - b))} />)}
  </View>
}
