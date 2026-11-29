import { Redirect } from 'expo-router';

export default function BrainDumpFailedRoute() {
  return <Redirect href={{ pathname: '/brain-dump', params: { failed: '1' } }} />;
}
