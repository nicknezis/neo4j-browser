/*
 * Copyright (c) "Neo4j"
 * Neo4j Sweden AB [http://neo4j.com]
 *
 * This file is part of Neo4j.
 *
 * Neo4j is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with this program.  If not, see <http://www.gnu.org/licenses/>.
 */

import { Frame } from 'shared/modules/frames/framesDuck'
import { Connection } from 'shared/modules/connections/connectionsDuck'

/**
 * Props passed to custom plugin frame components
 */
export interface PluginFrameProps {
  /** The frame data including command, type, and any custom data */
  frame: Frame
  /** Current active database connection data */
  activeConnectionData: Connection | null
  /** Stack of frames (for history) */
  stack: Frame[]
  /** Whether the frame is in fullscreen mode */
  isFullscreen: boolean
  /** Whether the frame is collapsed */
  isCollapsed: boolean
  /** Function to set export items for the frame */
  setExportItems: (exportItems: ExportItem[]) => void
}

/**
 * Export item for frame export functionality
 */
export interface ExportItem {
  name: string
  download: () => Promise<Blob | string>
  type?: string
}

/**
 * Command definition for a plugin
 */
export interface PluginCommand {
  /** The command name without the ":" prefix (e.g., "mycommand" for ":mycommand") */
  name: string
  /** Help text displayed for this command */
  description: string
  /** Optional regex pattern for matching command variations (e.g., /^mycommand\s+\w+$/) */
  pattern?: string
}

/**
 * Plugin manifest definition - loaded from plugin.json
 */
export interface PluginManifest {
  /** Unique identifier for the plugin */
  id: string
  /** Display name of the plugin */
  name: string
  /** Plugin version (semver format recommended) */
  version: string
  /** Description of what the plugin does */
  description: string
  /** Author information */
  author?: string
  /** License type */
  license?: string
  /** Main JavaScript entry file (relative to plugin directory) */
  main: string
  /** Commands registered by this plugin */
  commands: PluginCommand[]
  /** Optional configuration options */
  config?: Record<string, unknown>
}

/**
 * Loaded plugin with its component
 */
export interface LoadedPlugin {
  /** The plugin manifest */
  manifest: PluginManifest
  /** The React component for rendering frames */
  component: React.ComponentType<PluginFrameProps>
  /** Directory path where the plugin is located */
  directory: string
}

/**
 * Plugin execution context passed to command handlers
 */
export interface PluginExecutionContext {
  /** The original command string */
  cmd: string
  /** Parsed command arguments */
  args: string[]
  /** The current database being used */
  useDb: string | null
  /** Redux dispatch function */
  dispatch: (action: unknown) => void
  /** Redux state getter */
  getState: () => unknown
  /** Custom data to be passed to the frame */
  customData?: Record<string, unknown>
}

/**
 * Result from executing a plugin command
 */
export interface PluginCommandResult {
  /** Frame type - uses the plugin's ID prefixed with "plugin:" */
  type: string
  /** Plugin ID that handles this frame */
  pluginId: string
  /** Custom data to pass to the frame component */
  customData?: Record<string, unknown>
  /** Error object if the command failed */
  error?: {
    type: string
    message: string
  }
}

/**
 * Plugin API exposed to plugin components
 */
export interface PluginAPI {
  /** Execute a Neo4j Cypher query */
  executeCypher: (query: string, params?: Record<string, unknown>) => Promise<unknown>
  /** Show a notification/message to the user */
  showMessage: (message: string, type?: 'info' | 'success' | 'warning' | 'error') => void
  /** Get the current theme */
  getTheme: () => string
  /** Get current connection info (without sensitive data) */
  getConnectionInfo: () => {
    host: string
    username: string
    database: string | null
  } | null
  /** Register a cleanup callback when the frame unmounts */
  onCleanup: (callback: () => void) => void
}

/**
 * Plugin initialization function signature
 * This is what plugins export as their main entry
 */
export interface PluginInitFunction {
  (api: PluginAPI): {
    /** The frame component to render */
    component: React.ComponentType<PluginFrameProps>
    /** Optional command handler for pre-processing */
    onCommand?: (context: PluginExecutionContext) => PluginCommandResult | Promise<PluginCommandResult>
  }
}

/**
 * Global plugin registry state
 */
export interface PluginRegistryState {
  /** Map of plugin ID to loaded plugin */
  plugins: Map<string, LoadedPlugin>
  /** Map of command name to plugin ID */
  commandMap: Map<string, string>
  /** Whether plugins have been loaded */
  initialized: boolean
  /** Any errors that occurred during loading */
  errors: PluginLoadError[]
}

/**
 * Error that occurred during plugin loading
 */
export interface PluginLoadError {
  /** Plugin ID or directory if known */
  pluginId?: string
  /** Error message */
  message: string
  /** Stack trace if available */
  stack?: string
}

/**
 * Configuration for the plugin loader
 */
export interface PluginLoaderConfig {
  /** Base path where plugins are located (default: '/plugins') */
  pluginsPath: string
  /** Whether to enable plugin loading (can be disabled for security) */
  enabled: boolean
  /** Timeout for loading plugins in ms (default: 10000) */
  loadTimeout: number
  /** Whether to continue loading other plugins if one fails */
  continueOnError: boolean
}

/**
 * Event emitted when plugins are loaded
 */
export interface PluginsLoadedEvent {
  type: 'PLUGINS_LOADED'
  plugins: string[]
  errors: PluginLoadError[]
}

/**
 * Default plugin loader configuration
 */
export const DEFAULT_PLUGIN_LOADER_CONFIG: PluginLoaderConfig = {
  pluginsPath: '/plugins',
  enabled: true,
  loadTimeout: 10000,
  continueOnError: true
}
