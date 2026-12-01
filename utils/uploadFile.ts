// Expo SDK 58's fetch only accepts Blob-like FormData parts (anything with
// bytes()), not the old React Native { uri, type, name } objects.
// expo-file-system's File implements that, so wrap local URIs with it.
import { File } from 'expo-file-system';

export function fileForUpload(uri: string): Blob {
  return new File(uri) as unknown as Blob;
}
