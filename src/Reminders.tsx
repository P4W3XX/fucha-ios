import { View } from 'react-native'
import { reminderText, type Alerts } from './alerts'
import { tr } from './lang'
import { allowReminders, useAllowed } from './notify'
import { Moment, s, Toggle } from './ui'

const nextHour = () => { const date = new Date(); return date.setHours(date.getHours() + 2, 0, 0, 0) }

/** Wiersze z przypomnieniami zadania. Bez zgody są wyłączone, a włączenie o nią pyta. place: zadanie ma miejsce, którego pilnuje ten telefon */
export function Reminders({ value, place, onChange }: { value?: Alerts[string]; place: boolean; onChange: (change: Alerts[string]) => void }) {
  const allowed = useAllowed()
  const at = allowed.time && reminderText(value?.at) ? value!.at : undefined // minione przypomnienie już nie działa
  const setNear = async (on: boolean) => { if (!on || (await allowReminders(true))) onChange({ near: on ? undefined : false }) }
  const setTime = async (on: boolean) => { if (!on || (await allowReminders())) onChange({ at: on ? nextHour() : undefined }) }
  return (
    <>
      {place && <><Toggle label={tr('Przypomnij, gdy będę blisko')} on={allowed.place && value?.near !== false} onChange={setNear} /><View style={s.line} /></>}
      <Toggle label={tr('Przypomnij o godzinie')} on={!!at} onChange={setTime} />
      {at && <><View style={s.line} /><Moment at={at} onChange={(at) => onChange({ at })} /></>}
    </>
  )
}
