// The editor's plain types. No optional package is named here, so an entry that only passes them on does not ask an app to install one.
import type { ReactNode } from "react";

/**
 * Connection state for the Hocuspocus provider.
 */
export type ConnectionState =
  | "disconnected"
  | "connecting"
  | "connected"
  | "synced";

/**
 * User information for presence/awareness.
 */
export interface EditorUser {
  name: string;
  color?: string;
  userId?: string;
}

export interface EditorTokenRefreshResult {
  token: string;
  expiresAt?: number;
}

/**
 * Props for EditorProvider.
 */
export interface EditorProviderProps {
  /** WebSocket URL for the Hocuspocus server */
  websocketUrl: string;
  /** Document name (e.g., "doc:my-document") */
  documentName: string;
  /** JWT token for authentication */
  token: string;
  /** Unix timestamp (seconds) when the current token expires */
  tokenExpiresAt?: number;
  /** Current user information for awareness */
  user: EditorUser;
  /** Auto-connect on mount (default: true) */
  autoConnect?: boolean;
  /** Reconnect on disconnect (default: true) */
  autoReconnect?: boolean;
  /** Max reconnect attempts (default: 5) */
  maxReconnectAttempts?: number;
  /** Callback when connection state changes */
  onConnectionChange?: (state: ConnectionState) => void;
  /** Callback when sync completes */
  onSync?: () => void;
  /** Callback on authentication error */
  onAuthError?: (error: Error) => void;
  /** Optional token refresh callback used before reconnect/auth retry */
  onRefreshToken?: () => Promise<EditorTokenRefreshResult | string>;
  /** Children components */
  children: ReactNode;
}

export type DocumentEditorMode = "preview" | "edit";
export type DocumentEditorBackend = "local" | "collaborative";

export interface DocumentEditorPaneCollaborationConfig
  extends Omit<EditorProviderProps, "children"> {}
