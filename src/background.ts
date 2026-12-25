import { BackgroundTaskResult, registerTaskAsync, unregisterTaskAsync } from 'expo-background-task'
import { defineTask } from 'expo-task-manager'
import { refresh } from './cloud'

const NAME = 'nowosci'
defineTask(NAME, () => refresh().then(() => BackgroundTaskResult.Success, () => BackgroundTaskResult.Failed))

/** Telefon co jakiś czas budzi zamkniętą apkę, żeby sprawdziła, czy jest coś nowego. */
// shortcut: o porze decyduje iPhone i bywa to dopiero w nocy; powiadomienia od razu wymagają płatnego konta Apple (push)
export const watchNews = (on: boolean) => (on ? registerTaskAsync(NAME, { minimumInterval: 15 }) : unregisterTaskAsync(NAME)).catch(() => {}) // symulator nie budzi apek, a wyrejestrować można tylko raz
