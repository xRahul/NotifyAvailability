import notifee, {
  AndroidImportance,
  AuthorizationStatus,
} from 'react-native-notify-kit';
import { hostnameOf } from '../domain/hostname';

export const AVAILABILITY_CHANNEL_ID = 'availability';

export async function ensureChannel(): Promise<void> {
  await notifee.createChannel({
    id: AVAILABILITY_CHANNEL_ID,
    name: 'Availability Alerts',
    importance: AndroidImportance.HIGH,
  });
}

export async function ensureNotificationSetup(): Promise<boolean> {
  const settings = await notifee.requestPermission();
  await ensureChannel();
  return settings.authorizationStatus >= AuthorizationStatus.AUTHORIZED;
}

export async function showAvailabilityNotification(
  searchText: string,
  url: string,
  found: boolean,
): Promise<void> {
  await notifee.displayNotification({
    id: 'availability',
    body: `${searchText} was ${found ? 'found' : 'not found'}`,
    android: {
      channelId: AVAILABILITY_CHANNEL_ID,
      smallIcon: 'ic_stat_availability',
      pressAction: { id: 'default' },
      subText: hostnameOf(url),
    } as unknown as Parameters<typeof notifee.displayNotification>[0]['android'],
  });
}
