import { useEffect, useState } from 'react'
import { Share, View } from 'react-native'
import { atlas, nativeInviteLink } from './atlas.js'
import { Button, Card, Copy, ErrorText, Heading, Subtitle, styles, useAction } from './ui.jsx'
import { displayDays } from './workout-draft.js'

export default function Trainer({ user, withSession, onChoose }) {
  const [data, setData] = useState(null)
  const [invite, setInvite] = useState(null)
  const load = useAction()
  const sharing = useAction()
  const creating = useAction()
  const refresh = () => load.run(async () => {
    const [students, workouts] = await withSession((token) => Promise.all([atlas.students(token), atlas.workouts(token)]))
    setData({ students, workouts })
  })
  useEffect(() => { refresh() }, [])

  return <View style={styles.stack}>
    <Heading>Seus alunos</Heading>
    <Copy>{user.name} · Treinador</Copy>
    <Card>
      <Subtitle>Convidar aluno</Subtitle>
      <Copy>Gere um link válido por sete dias para vincular um aluno ao seu perfil.</Copy>
      <ErrorText>{creating.error || sharing.error}</ErrorText>
      <Button title={invite ? 'Gerar outro convite' : 'Gerar link de convite'} busy={creating.busy}
        disabled={sharing.busy} onPress={() => creating.run(async () => {
          setInvite(await withSession((token) => atlas.createInvite(token)))
        })} />
      {invite && <Button title="Compartilhar convite" secondary busy={sharing.busy}
        onPress={() => sharing.run(async () => {
          const native = nativeInviteLink(invite.inviteUrl)
          const message = native
            ? `Convite para treinar comigo no Atlas.\n\nAbrir no app Atlas: ${native}\nAbrir no navegador: ${invite.inviteUrl}`
            : `Convite para treinar comigo no Atlas: ${invite.inviteUrl}`
          await Share.share({ message, title: 'Convite Atlas' })
        })} />}
    </Card>
    <ErrorText>{load.error}</ErrorText>
    <Button title="Atualizar alunos e treinos" secondary busy={load.busy} onPress={refresh} />
    {data?.students.length === 0 && <Copy>Nenhum aluno vinculado. Convide seu primeiro aluno pelo link.</Copy>}
    {data?.students.map((student) => <Card key={student.id}>
      <Subtitle>{student.name}</Subtitle>
      <Copy>{student.availability?.length ? displayDays(student.availability) : 'Aguardando a disponibilidade do aluno.'}</Copy>
      <Button title="Montar treino" disabled={!student.availability?.length} onPress={() => onChoose(student)} />
    </Card>)}
    {data && <Subtitle>Treinos prescritos</Subtitle>}
    {data?.workouts.length === 0 && <Copy>Nenhum treino prescrito.</Copy>}
    {data?.workouts.map((workout) => <Card key={workout.id}>
      <Subtitle>{workout.name}</Subtitle>
      <Copy>{workout.studentName} · {displayDays(workout.scheduledDays)}</Copy>
    </Card>)}
  </View>
}
