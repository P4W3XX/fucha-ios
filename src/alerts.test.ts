/// <reference types="node" />
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { calls, latest, nearby, reminders, splitAlerts, taskOf } from './alerts.ts'
import type { State, Task } from './logic.ts'

const mine: Task = { id: 't1', title: 'Kwiaty', text: '', at: [21, 52], doer: null, fan: 'mama' }
const kuba: Task = { id: 't2', title: 'Wiertarka', text: '', at: [21, 52], doer: 'kuba', fan: null }
const state: State = {
  me: [21.0122, 52.2297],
  people: [{ id: 'mama', name: 'Mama', relation: 'family', hearts: 2 }, { id: 'kuba', name: 'Kuba', relation: 'friend', hearts: 0 }],
  tasks: [mine, kuba],
}

test('przypomnienia: tylko przyszłe, od najbliższego, z tym czego brakuje', () => {
  const tasks = [kuba, { ...mine, goal: { now: 1, target: 8, unit: 'km' } }, { ...mine, id: 'stare' }, { ...mine, id: 'bez' }]
  assert.deepEqual(reminders({ ...state, tasks }, { t2: { at: 300 }, t1: { at: 200 }, stare: { at: 100 }, usuniete: { at: 400 } }, 100), [
    { id: 't1', title: 'Kwiaty', body: 'Still needed: 7 km · Mama will appreciate it', at: 200 },
    { id: 't2', title: 'Wiertarka', body: 'Assigned to: Kuba', at: 300 },
  ])
})

test('w pobliżu: moje miejsca i sklepy z czymś do kupienia, od najbliższych', () => {
  const item = (id: string, shop: string, done = false) => ({ id, text: id, done, shop })
  const list = { ...mine, id: 'lista', title: 'Zakupy', at: null, fan: null, items: [item('Mleko', 'a'), item('Chleb', 'a', true), item('Ser', 'b', true)],
    shops: [{ id: 'a', name: 'Market', at: [21.0122, 52.23] as [number, number] }, { id: 'b', name: 'Kupione', at: mine.at! }] }
  const now = { ...state, tasks: [mine, kuba, list, { ...mine, id: 'cicho' }] }
  assert.deepEqual(nearby(now, { cicho: { near: false } }), [
    { id: 'lista#a', title: 'Nearby: Market', body: 'Zakupy: Mleko', at: [21.0122, 52.23] },
    { id: 't1#', title: 'Nearby: Kwiaty', body: 'Mama will appreciate it', at: [21, 52] },
  ])
  assert.equal(taskOf(now, 'lista#a')?.id, 'lista')
  assert.equal(taskOf(now, 't1')?.id, 't1')
  assert.equal(nearby({ ...state, tasks: Array.from({ length: 30 }, (_, n) => ({ ...mine, id: `${n}` })) }, {}).length, 20)
  assert.deepEqual(nearby({ ...state, me: undefined }, {}).map((n) => n.id), ['t1#']) // bez lokalizacji miejsca nadal są pilnowane
})

test('przypomnienia z wersji 1.0 wychodzą z zadań, żeby nie poszły na serwer', () => {
  const old = { ...state, tasks: [{ ...mine, remindAt: 5, near: false }, { ...kuba, remindAt: 7 }, { ...mine, id: 'bez' }] } as State
  assert.deepEqual(splitAlerts(old), { state: { ...state, tasks: [mine, kuba, { ...mine, id: 'bez' }] }, alerts: { t1: { at: 5, near: false }, t2: { at: 7 } } })
  assert.equal(splitAlerts(state), undefined)
})

test('powiadomienia: każda nowość ma własne id, więc telefon nie powtórzy jej drugi raz', () => {
  const now: State = {
    ...state,
    people: [...state.people, { id: 'z', name: '@ola', relation: 'friend', hearts: 0, status: 'received' }, { id: 'w', name: '@jan', relation: 'friend', hearts: 0, status: 'sent' }],
    groups: [{ id: 'g', name: 'Dom', by: 'Kuba', members: [] }, { id: 'moja', name: 'Praca', members: [] }],
    tasks: [{ ...mine, from: 'mama', fresh: true }, { ...mine, id: 'grupa', group: { id: 'moja', name: 'Praca' }, fresh: true }, kuba],
  }
  assert.deepEqual(calls(now, [{ id: 't1', kind: 'new', who: 'Mama', title: 'Kwiaty' }, { id: 't8', kind: 'done', who: 'Kuba', title: 'Dom' }, { id: 't9', kind: 'refused', who: 'Mama', title: 'Auto' }]), [
    { id: 't1#nowe', title: 'Mama gave you a task', body: 'Kwiaty' },
    { id: 'grupa#nowe', title: 'New task in Praca', body: 'Kwiaty' },
    { id: 't8#done', title: 'Mission passed', body: 'Kuba: Dom' },
    { id: 't9#refused', title: 'Task declined', body: 'Mama: Auto' },
    { id: 'z#osoba', title: 'New invitation', body: '@ola wants to add you as a friend' },
    { id: 'g#grupa', title: 'New invitation', body: 'Kuba invited you to the group Dom' },
  ])
})

test('pobrania: wcześniejsze kończy się razem z ostatnim, więc obudzona apka nie zaśnie przed pokazaniem nowości', async () => {
  const log: string[] = [], answers: (() => void)[] = []
  const pull = latest(async (stale) => {
    await new Promise<void>((answer) => answers.push(answer))
    log.push(stale() ? 'stare' : 'nowości')
  })
  const first = pull().then(() => log.push('koniec'))
  pull()
  answers[0]()
  await new Promise(setImmediate)
  answers[1]()
  await first
  assert.deepEqual(log, ['stare', 'nowości', 'koniec'])
})
