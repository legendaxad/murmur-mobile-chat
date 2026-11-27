import { Redirect } from 'expo-router';

import { selectIsSignedIn } from '@/features/auth/authSlice';
import { useAppSelector } from '@/store/hooks';

export default function Index() {
  const signedIn = useAppSelector(selectIsSignedIn);
  return <Redirect href={signedIn ? '/chats' : '/login'} />;
}
