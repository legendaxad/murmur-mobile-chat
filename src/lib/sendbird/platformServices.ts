import {
  createExpoClipboardService,
  createExpoFileService,
  createExpoMediaService,
  createExpoNotificationService,
  createExpoPlayerService,
  createExpoRecorderService,
  type SendbirdUIKitContainerProps,
} from '@sendbird/uikit-react-native';
import * as ExpoAudio from 'expo-audio';
import * as ExpoClipboard from 'expo-clipboard';
import * as ExpoDocumentPicker from 'expo-document-picker';
import * as ExpoFS from 'expo-file-system';
import * as ExpoImageManipulator from 'expo-image-manipulator';
import * as ExpoImagePicker from 'expo-image-picker';
import * as ExpoMediaLibrary from 'expo-media-library';
import * as ExpoNotifications from 'expo-notifications';
import * as ExpoVideo from 'expo-video';
import * as ExpoVideoThumbnails from 'expo-video-thumbnails';

type PlatformServices = SendbirdUIKitContainerProps['platformServices'];

let services: PlatformServices | null = null;

/**
 * UIKit's Expo adapters. expo-audio / expo-video are used (expo-av is no longer part of the SDK).
 * Created once and reused across sign-ins.
 */
export function getPlatformServices(): PlatformServices {
  services ??= {
    file: createExpoFileService({
      fsModule: ExpoFS,
      imagePickerModule: ExpoImagePicker,
      mediaLibraryModule: ExpoMediaLibrary,
      documentPickerModule: ExpoDocumentPicker,
    }),
    notification: createExpoNotificationService(ExpoNotifications),
    clipboard: createExpoClipboardService(ExpoClipboard),
    media: createExpoMediaService({
      avModule: ExpoVideo,
      thumbnailModule: ExpoVideoThumbnails,
      imageManipulator: ExpoImageManipulator,
      fsModule: ExpoFS,
    }),
    player: createExpoPlayerService({ avModule: ExpoAudio }),
    recorder: createExpoRecorderService({ avModule: ExpoAudio }),
  };
  return services;
}
