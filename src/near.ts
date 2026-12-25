import { requireNativeModule } from 'expo'
import * as Location from 'expo-location'
import type { Nearby } from './alerts'

const Near = requireNativeModule<{ schedule(id: string, title: string, body: string, lng: number, lat: number, radius: number): Promise<void> }>('Near')
const RADIUS = 200 // metry; przy mniejszym kole iPhone potrafi nie zauważyć wejścia

/** Przypomnienia przy miejscach. Pilnuje ich sam iPhone, a poprzednie znikają razem z innymi zaplanowanymi powiadomieniami. */
export const watchPlaces = async (places: Nearby[]) => { for (const { id, title, body, at } of places) await Near.schedule(id, title, body, at[0], at[1], RADIUS) }

/** Przy położeniu przybliżonym iPhone nie pilnuje miejsc, więc sama zgoda na lokalizację nie wystarcza. */
const exact = ({ granted, ios }: Location.LocationPermissionResponse) => ({ granted, exact: granted && ios?.accuracy !== 'reduced', refused: false })
export const placeAccess = async () => exact(await Location.getForegroundPermissionsAsync())
export const askPlaceAccess = async () => exact(await Location.requestForegroundPermissionsAsync())
