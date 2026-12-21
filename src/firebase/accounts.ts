import {
  type Auth, createUserWithEmailAndPassword, EmailAuthProvider, linkWithCredential,
  reauthenticateWithCredential, signInWithEmailAndPassword,
} from 'firebase/auth';

export type AccountMode = 'login' | 'create' | 'link' | 'reauth';

export async function authenticate(auth: Auth, mode: AccountMode, email: string, password: string) {
  const address = email.trim();
  if (mode === 'login') return signInWithEmailAndPassword(auth, address, password);
  if (mode === 'create') return createUserWithEmailAndPassword(auth, address, password);

  const user = auth.currentUser;
  if (!user) throw new Error('Session expired');
  const credential = EmailAuthProvider.credential(address, password);
  // Preserve ownership of the existing profile and all of its content.
  if (mode === 'link') return linkWithCredential(user, credential);
  return reauthenticateWithCredential(user, credential);
}
