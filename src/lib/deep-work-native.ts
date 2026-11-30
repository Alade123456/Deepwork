import { requireOptionalNativeModule, type EventSubscription, type NativeModule } from 'expo';

export type InferenceSource = 'ON_DEVICE' | 'IN_CLOUD';
export type InferencePath = 'HYBRID' | 'DEVICE' | 'CLOUD';
export type AiMode = 'hybrid' | 'device';
export type AiTask = 'coachSuggestions' | 'buildGoal' | 'findTasks' | 'planDay' | 'reflectHabits';
export type ModelState = 'UNKNOWN' | 'UNAVAILABLE' | 'DOWNLOADABLE' | 'DOWNLOADING' | 'AVAILABLE';
export type Account = { uid: string; displayName: string | null };

export type AiStatus = {
  configured: boolean;
  status: ModelState;
  modelOption: string | null;
  modelName: string | null;
  downloadOption: string | null;
  downloadStatus: 'DOWNLOADABLE' | 'DOWNLOADING' | null;
  online: boolean;
  cloudModel: string;
  cloudEnabled: boolean;
  preferredModelOption: string;
  retryMax: number;
  aiSdk: string;
  onDeviceSdk: string;
};

export type DownloadProgress = {
  status: 'DOWNLOADING' | 'AVAILABLE' | 'FAILED';
  totalBytes?: number;
  downloadedBytes?: number;
};

type NativeResponse = {
  text: string;
  inferenceSource: InferenceSource;
  latencyMs: number;
  mode: 'PREFER_ON_DEVICE' | 'ONLY_ON_DEVICE' | 'ONLY_IN_CLOUD';
  modelOption: string | null;
  modelName: string | null;
};

type DeepWorkNative = NativeModule<{ onModelDownload: (progress: DownloadProgress) => void }> & {
  addListener(event: 'onModelDownload', callback: (progress: DownloadProgress) => void): EventSubscription;
  getStatus(): Promise<AiStatus>;
  refreshConfig(): Promise<void>;
  downloadModel(): Promise<void>;
  warmUp(): Promise<void>;
  generate(task: AiTask, prompt: string, mode: InferencePath, consent: boolean): Promise<NativeResponse>;
  workspaceSyncUid(guest: boolean): Promise<string>;
  readWorkspaceSync(guest: boolean, uid: string): Promise<Record<string, string>>;
  writeWorkspaceSync(guest: boolean, uid: string, records: Record<string, string>, priorTimer: string, takeover: boolean): Promise<void>;
  currentUser(): Promise<Account | null>;
  signIn(linkGuest?: boolean): Promise<Account>;
  signOut(): Promise<void>;
};

export const deepWorkNative = requireOptionalNativeModule<DeepWorkNative>('DeepWorkAi');
