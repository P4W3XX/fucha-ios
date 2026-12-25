/** Powrót z Google odbiera googleSignIn. Na Androidzie ten sam adres trafia też tutaj i otworzyłby drugi ekran logowania. */
export const redirectSystemPath = ({ path, initial }: { path: string; initial: boolean }) => (!initial && /login\/?\?(code|error)=/.test(path) ? '' : path)
