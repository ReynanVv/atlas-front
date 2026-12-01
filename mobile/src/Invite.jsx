import { useEffect, useState } from 'react'
import { atlas, inviteCode } from './atlas.js'
import { Button, Card, Copy, ErrorText, Field, Subtitle, useAction } from './ui.jsx'

export function InviteLookup({ incoming, onConfirm, confirmLabel, action }) {
  const [input, setInput] = useState(incoming || '')
  const [preview, setPreview] = useState(null)
  const lookup = useAction()

  async function find(value) {
    setPreview(null)
    await lookup.run(async () => {
      const code = inviteCode(value)
      if (!code) throw new Error('Cole um link ou código de convite válido do Atlas.')
      const invitation = await atlas.resolveInvite(code)
      setPreview({ ...invitation, code })
    })
  }

  useEffect(() => {
    if (incoming) {
      setInput(incoming)
      find(incoming)
    }
  }, [incoming])

  return <Card>
    <Subtitle>Convite de treinador</Subtitle>
    <Field label="Link ou código de convite" value={input} autoCapitalize="none" autoCorrect={false}
      editable={!lookup.busy && !action?.busy} onChangeText={(value) => {
        setInput(value)
        setPreview(null)
        lookup.setError('')
      }} />
    {preview && <Copy>{preview.trainerName} convidou você para acompanhar seus treinos no Atlas.</Copy>}
    <ErrorText>{lookup.error || action?.error}</ErrorText>
    {preview
      ? <Button title={confirmLabel} busy={action?.busy} onPress={() => onConfirm(preview)} />
      : <Button title="Consultar convite" busy={lookup.busy} onPress={() => find(input)} />}
  </Card>
}
