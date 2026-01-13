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

import {
  DEFAULT_PLUGIN_LOADER_CONFIG,
  LoadedPlugin,
  PluginFrameProps,
  PluginLoaderConfig,
  PluginManifest
} from './pluginTypes'
import { pluginRegistry } from './pluginRegistry'

/**
 * Validates a plugin manifest
 */
function validateManifest(manifest: unknown): PluginManifest {
  if (!manifest || typeof manifest !== 'object') {
    throw new Error('Invalid manifest: must be an object')
  }

  const m = manifest as Record<string, unknown>

  // Required fields
  if (typeof m.id !== 'string' || !m.id.trim()) {
    throw new Error('Invalid manifest: "id" is required and must be a non-empty string')
  }

  if (typeof m.name !== 'string' || !m.name.trim()) {
    throw new Error('Invalid manifest: "name" is required and must be a non-empty string')
  }

  if (typeof m.version !== 'string' || !m.version.trim()) {
    throw new Error('Invalid manifest: "version" is required and must be a non-empty string')
  }

  if (typeof m.main !== 'string' || !m.main.trim()) {
    throw new Error('Invalid manifest: "main" is required and must be a non-empty string')
  }

  if (!Array.isArray(m.commands)) {
    throw new Error('Invalid manifest: "commands" is required and must be an array')
  }

  // Validate commands
  for (let i = 0; i < m.commands.length; i++) {
    const cmd = m.commands[i] as Record<string, unknown>
    if (!cmd || typeof cmd !== 'object') {
      throw new Error(`Invalid manifest: commands[${i}] must be an object`)
    }
    if (typeof cmd.name !== 'string' || !cmd.name.trim()) {
      throw new Error(`Invalid manifest: commands[${i}].name is required and must be a non-empty string`)
    }
    if (typeof cmd.description !== 'string') {
      throw new Error(`Invalid manifest: commands[${i}].description is required`)
    }
    // Validate pattern if provided
    if (cmd.pattern !== undefined) {
      if (typeof cmd.pattern !== 'string') {
        throw new Error(`Invalid manifest: commands[${i}].pattern must be a string`)
      }
      try {
        new RegExp(cmd.pattern)
      } catch (e) {
        throw new Error(`Invalid manifest: commands[${i}].pattern is not a valid regex`)
      }
    }
  }

  // Validate ID format (alphanumeric, dashes, underscores)
  if (!/^[a-zA-Z0-9_-]+$/.test(m.id)) {
    throw new Error('Invalid manifest: "id" can only contain letters, numbers, dashes, and underscores')
  }

  // Check for reserved command names
  const reservedCommands = [
    'clear', 'help', 'play', 'history', 'schema', 'sysinfo', 'style',
    'param', 'params', 'config', 'server', 'guide', 'queries', 'debug', 'use', 'dbs'
  ]

  for (const cmd of m.commands as Array<{ name: string }>) {
    if (reservedCommands.includes(cmd.name.toLowerCase())) {
      throw new Error(
        `Invalid manifest: command ":${cmd.name}" conflicts with a built-in command. ` +
        `Please choose a different name.`
      )
    }
  }

  return {
    id: m.id as string,
    name: m.name as string,
    version: m.version as string,
    description: (m.description as string) || '',
    author: m.author as string | undefined,
    license: m.license as string | undefined,
    main: m.main as string,
    commands: m.commands as PluginManifest['commands'],
    config: m.config as Record<string, unknown> | undefined
  }
}

/**
 * Load a single plugin from its directory
 */
async function loadPlugin(
  pluginDir: string,
  config: PluginLoaderConfig
): Promise<LoadedPlugin> {
  const manifestUrl = `${pluginDir}/plugin.json`

  // Load and validate manifest
  const manifestResponse = await fetch(manifestUrl)
  if (!manifestResponse.ok) {
    throw new Error(`Failed to load plugin manifest from ${manifestUrl}: ${manifestResponse.status}`)
  }

  let manifestJson: unknown
  try {
    manifestJson = await manifestResponse.json()
  } catch (e) {
    throw new Error(`Invalid JSON in plugin manifest at ${manifestUrl}`)
  }

  const manifest = validateManifest(manifestJson)

  // Load the main JavaScript file
  const mainScriptUrl = `${pluginDir}/${manifest.main}`

  // Create a promise that times out
  const loadPromise = new Promise<React.ComponentType<PluginFrameProps>>((resolve, reject) => {
    // Set up global callback for the plugin
    const callbackName = `__neo4jPlugin_${manifest.id.replace(/[^a-zA-Z0-9]/g, '_')}`

    // Clean up timeout
    const timeoutId = setTimeout(() => {
      delete (window as Record<string, unknown>)[callbackName]
      reject(new Error(`Plugin "${manifest.id}" load timed out after ${config.loadTimeout}ms`))
    }, config.loadTimeout)

    // Set up callback that the plugin will call
    ;(window as Record<string, unknown>)[callbackName] = (
      pluginExport: { default?: React.ComponentType<PluginFrameProps> } | React.ComponentType<PluginFrameProps>
    ) => {
      clearTimeout(timeoutId)
      delete (window as Record<string, unknown>)[callbackName]

      // Handle both default export and direct component export
      const component = (
        pluginExport &&
        typeof pluginExport === 'object' &&
        'default' in pluginExport
      )
        ? pluginExport.default
        : pluginExport as React.ComponentType<PluginFrameProps>

      if (typeof component !== 'function') {
        reject(new Error(`Plugin "${manifest.id}" did not export a valid React component`))
        return
      }

      resolve(component)
    }

    // Load the script
    const script = document.createElement('script')
    script.src = mainScriptUrl
    script.async = true
    script.onerror = () => {
      clearTimeout(timeoutId)
      delete (window as Record<string, unknown>)[callbackName]
      reject(new Error(`Failed to load plugin script from ${mainScriptUrl}`))
    }

    document.head.appendChild(script)
  })

  const component = await loadPromise

  return {
    manifest,
    component,
    directory: pluginDir
  }
}

/**
 * Discover available plugins by fetching the plugins index
 */
async function discoverPlugins(pluginsPath: string): Promise<string[]> {
  try {
    // Try to fetch plugins/index.json which lists available plugins
    const indexResponse = await fetch(`${pluginsPath}/index.json`)

    if (indexResponse.ok) {
      const index = await indexResponse.json()
      if (Array.isArray(index.plugins)) {
        return index.plugins.map((p: string | { directory: string }) =>
          typeof p === 'string' ? `${pluginsPath}/${p}` : `${pluginsPath}/${p.directory}`
        )
      }
    }
  } catch (e) {
    // Index file not found or invalid, which is fine
    console.debug('No plugins index found, plugin loading skipped')
  }

  return []
}

/**
 * Initialize and load all plugins
 */
export async function initializePlugins(
  config: Partial<PluginLoaderConfig> = {}
): Promise<void> {
  const fullConfig: PluginLoaderConfig = {
    ...DEFAULT_PLUGIN_LOADER_CONFIG,
    ...config
  }

  if (!fullConfig.enabled) {
    console.debug('Plugin loading is disabled')
    pluginRegistry.setInitialized(true)
    return
  }

  try {
    // Discover available plugins
    const pluginDirs = await discoverPlugins(fullConfig.pluginsPath)

    if (pluginDirs.length === 0) {
      console.debug('No plugins found')
      pluginRegistry.setInitialized(true)
      return
    }

    console.debug(`Found ${pluginDirs.length} plugin(s) to load`)

    // Load each plugin
    for (const pluginDir of pluginDirs) {
      try {
        const plugin = await loadPlugin(pluginDir, fullConfig)
        pluginRegistry.registerPlugin(plugin)
        console.debug(`Loaded plugin: ${plugin.manifest.name} v${plugin.manifest.version}`)
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error)
        console.error(`Failed to load plugin from ${pluginDir}:`, errorMessage)
        pluginRegistry.addError({
          pluginId: pluginDir,
          message: errorMessage,
          stack: error instanceof Error ? error.stack : undefined
        })

        if (!fullConfig.continueOnError) {
          throw error
        }
      }
    }

    pluginRegistry.setInitialized(true)

    const loadedPlugins = pluginRegistry.getAllPlugins()
    const errors = pluginRegistry.getErrors()

    console.info(
      `Plugin initialization complete. Loaded ${loadedPlugins.length} plugin(s)` +
      (errors.length > 0 ? `, ${errors.length} error(s)` : '')
    )
  } catch (error) {
    pluginRegistry.setInitialized(true)
    console.error('Plugin initialization failed:', error)
    throw error
  }
}

/**
 * Get the plugin registry instance
 */
export function getPluginRegistry() {
  return pluginRegistry
}

/**
 * Check if plugins are ready
 */
export function arePluginsReady(): boolean {
  return pluginRegistry.isInitialized()
}
