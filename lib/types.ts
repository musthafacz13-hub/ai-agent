export type ScreenId =
  | 'home'
  | 'new-chat'
  | 'chat'
  | 'search'
  | 'history'
  | 'archived'
  | 'projects'
  | 'project-detail'
  | 'artifacts'
  | 'artifact-viewer'
  | 'models'
  | 'preferences'
  | 'instructions'
  | 'memory'
  | 'tools'
  | 'tool-permissions'
  | 'settings-general'
  | 'settings-appearance'
  | 'settings-notifications'
  | 'settings-privacy'
  | 'settings-account'
  | 'help';

export type ThemeMode = 'light' | 'dark' | 'system';

export type FontScale = 'compact' | 'default' | 'comfortable';

export type ResponseLength = 'concise' | 'balanced' | 'thorough';

export type AssistantTone = 'editorial' | 'direct' | 'analytical' | 'collaborative';

export type ToolPermissionMode = 'ask' | 'allow' | 'disabled';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  isEdited?: boolean;
}

export interface Conversation {
  id: string;
  title: string;
  preview: string;
  updatedAt: string;
  category: 'Today' | 'Yesterday' | 'Past 7 Days' | 'Earlier';
  projectId?: string;
  pinned: boolean;
  archived: boolean;
  messages: ChatMessage[];
}

export interface ProjectFile {
  id: string;
  name: string;
  sizeLabel: string;
  addedAt: string;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  instructions: string;
  updatedAt: string;
  files: ProjectFile[];
}

export interface Artifact {
  id: string;
  title: string;
  type: 'code' | 'document' | 'specification';
  language?: string;
  conversationId: string;
  updatedAt: string;
  version: string;
  content: string;
}

export interface MemoryItem {
  id: string;
  category: 'Writing' | 'Workflow' | 'Technical' | 'Context';
  content: string;
  updatedAt: string;
  enabled: boolean;
}

export interface ConnectedTool {
  id: string;
  name: string;
  category: string;
  description: string;
  enabled: boolean;
  permission: ToolPermissionMode;
}

export interface SettingsState {
  theme: ThemeMode;
  fontScale: FontScale;
  compactSidebar: boolean;
  enterToSend: boolean;
  showTimestamps: boolean;
  streamPresentation: boolean;
  soundEffects: boolean;
  desktopNotifications: boolean;
  digestEmails: boolean;
  quietHoursEnabled: boolean;
  quietHoursRange: string;
  saveHistory: boolean;
  memorySuggestions: boolean;
  reduceMotion: boolean;
  language: string;
  timezone: string;
  responseLength: ResponseLength;
  assistantTone: AssistantTone;
  includeCitations: boolean;
  autoFormatCode: boolean;
  defaultToolPermission: ToolPermissionMode;
}

export interface CustomInstructionsState {
  enabled: boolean;
  roleFocus: string;
  responseStyle: string;
  constraints: string;
}

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant?: 'default' | 'success' | 'warning';
}
