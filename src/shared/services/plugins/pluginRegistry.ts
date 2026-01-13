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

import React from 'react'
import {
  LoadedPlugin,
  PluginCommand,
  PluginFrameProps,
  PluginLoadError,
  PluginManifest,
  PluginRegistryState
} from './pluginTypes'

/**
 * Singleton plugin registry that manages all loaded custom stream frame plugins
 */
class PluginRegistry {
  private state: PluginRegistryState = {
    plugins: new Map(),
    commandMap: new Map(),
    initialized: false,
    errors: []
  }

  private listeners: Set<(state: PluginRegistryState) => void> = new Set()

  /**
   * Register a loaded plugin
   */
  registerPlugin(plugin: LoadedPlugin): void {
    // Store the plugin
    this.state.plugins.set(plugin.manifest.id, plugin)

    // Register all commands from this plugin
    for (const command of plugin.manifest.commands) {
      const commandName = command.name.toLowerCase()

      // Check for command conflicts
      if (this.state.commandMap.has(commandName)) {
        const existingPluginId = this.state.commandMap.get(commandName)
        console.warn(
          `Plugin "${plugin.manifest.id}" command ":${commandName}" conflicts with plugin "${existingPluginId}". ` +
          `The new command will override the existing one.`
        )
      }

      this.state.commandMap.set(commandName, plugin.manifest.id)
    }

    this.notifyListeners()
  }

  /**
   * Unregister a plugin
   */
  unregisterPlugin(pluginId: string): boolean {
    const plugin = this.state.plugins.get(pluginId)
    if (!plugin) {
      return false
    }

    // Remove all commands registered by this plugin
    for (const command of plugin.manifest.commands) {
      const commandName = command.name.toLowerCase()
      if (this.state.commandMap.get(commandName) === pluginId) {
        this.state.commandMap.delete(commandName)
      }
    }

    this.state.plugins.delete(pluginId)
    this.notifyListeners()
    return true
  }

  /**
   * Check if a command is registered by a plugin
   */
  hasCommand(commandName: string): boolean {
    return this.state.commandMap.has(commandName.toLowerCase())
  }

  /**
   * Get the plugin that handles a specific command
   */
  getPluginForCommand(commandName: string): LoadedPlugin | undefined {
    const pluginId = this.state.commandMap.get(commandName.toLowerCase())
    if (!pluginId) {
      return undefined
    }
    return this.state.plugins.get(pluginId)
  }

  /**
   * Get a plugin by ID
   */
  getPlugin(pluginId: string): LoadedPlugin | undefined {
    return this.state.plugins.get(pluginId)
  }

  /**
   * Get the frame component for a plugin
   */
  getPluginComponent(pluginId: string): React.ComponentType<PluginFrameProps> | undefined {
    const plugin = this.state.plugins.get(pluginId)
    return plugin?.component
  }

  /**
   * Get all registered plugins
   */
  getAllPlugins(): LoadedPlugin[] {
    return Array.from(this.state.plugins.values())
  }

  /**
   * Get all registered command names
   */
  getAllCommands(): string[] {
    return Array.from(this.state.commandMap.keys())
  }

  /**
   * Get command info for a specific command
   */
  getCommandInfo(commandName: string): PluginCommand | undefined {
    const plugin = this.getPluginForCommand(commandName)
    if (!plugin) {
      return undefined
    }
    return plugin.manifest.commands.find(
      cmd => cmd.name.toLowerCase() === commandName.toLowerCase()
    )
  }

  /**
   * Add a loading error
   */
  addError(error: PluginLoadError): void {
    this.state.errors.push(error)
    this.notifyListeners()
  }

  /**
   * Get all loading errors
   */
  getErrors(): PluginLoadError[] {
    return [...this.state.errors]
  }

  /**
   * Clear all errors
   */
  clearErrors(): void {
    this.state.errors = []
    this.notifyListeners()
  }

  /**
   * Mark initialization as complete
   */
  setInitialized(initialized: boolean): void {
    this.state.initialized = initialized
    this.notifyListeners()
  }

  /**
   * Check if plugins have been initialized
   */
  isInitialized(): boolean {
    return this.state.initialized
  }

  /**
   * Get the current state
   */
  getState(): PluginRegistryState {
    return {
      plugins: new Map(this.state.plugins),
      commandMap: new Map(this.state.commandMap),
      initialized: this.state.initialized,
      errors: [...this.state.errors]
    }
  }

  /**
   * Subscribe to state changes
   */
  subscribe(listener: (state: PluginRegistryState) => void): () => void {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  /**
   * Notify all listeners of state changes
   */
  private notifyListeners(): void {
    const state = this.getState()
    this.listeners.forEach(listener => {
      try {
        listener(state)
      } catch (error) {
        console.error('Error in plugin registry listener:', error)
      }
    })
  }

  /**
   * Reset the registry (mainly for testing)
   */
  reset(): void {
    this.state = {
      plugins: new Map(),
      commandMap: new Map(),
      initialized: false,
      errors: []
    }
    this.notifyListeners()
  }

  /**
   * Match a command string against registered plugin commands
   * Returns the plugin and matched command if found
   */
  matchCommand(cmdString: string): { plugin: LoadedPlugin; command: PluginCommand } | null {
    // Remove the leading ':' if present
    const cmd = cmdString.startsWith(':') ? cmdString.slice(1) : cmdString
    const cmdLower = cmd.toLowerCase().trim()

    // First try exact match on command name (first word)
    const firstWord = cmdLower.split(/\s/)[0]

    if (this.state.commandMap.has(firstWord)) {
      const pluginId = this.state.commandMap.get(firstWord)!
      const plugin = this.state.plugins.get(pluginId)!
      const command = plugin.manifest.commands.find(
        c => c.name.toLowerCase() === firstWord
      )!

      // If command has a pattern, verify it matches
      if (command.pattern) {
        const regex = new RegExp(command.pattern, 'i')
        if (!regex.test(cmd)) {
          return null
        }
      }

      return { plugin, command }
    }

    // Try pattern matching for more complex commands
    for (const [_pluginId, plugin] of this.state.plugins) {
      for (const command of plugin.manifest.commands) {
        if (command.pattern) {
          const regex = new RegExp(command.pattern, 'i')
          if (regex.test(cmd)) {
            return { plugin, command }
          }
        }
      }
    }

    return null
  }
}

// Export singleton instance
export const pluginRegistry = new PluginRegistry()

// Export type for the registry
export type { PluginRegistry }
