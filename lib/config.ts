import { CustomInstructionsState, SettingsState } from './types';

export const DEFAULT_SETTINGS: SettingsState = {
  theme: 'light',
  fontScale: 'default',
  compactSidebar: false,
  enterToSend: true,
  showTimestamps: true,
  streamPresentation: true,
  soundEffects: false,
  desktopNotifications: false,
  digestEmails: false,
  quietHoursEnabled: true,
  quietHoursRange: '22:00 – 07:30',
  saveHistory: true,
  memorySuggestions: true,
  reduceMotion: false,
  language: 'English (US)',
  timezone: 'America/Los_Angeles (PST)',
  responseLength: 'balanced',
  assistantTone: 'editorial',
  includeCitations: true,
  autoFormatCode: true,
  defaultToolPermission: 'ask',
};

export const DEFAULT_INSTRUCTIONS: CustomInstructionsState = {
  enabled: false,
  roleFocus: '',
  responseStyle: '',
  constraints: '',
};
