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

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import styled from 'styled-components'

import FrameBodyTemplate from '../Frame/FrameBodyTemplate'
import { BaseFrameProps } from './Stream'
import { pluginRegistry, PluginFrameProps } from 'shared/services/plugins'
import { StyledFrameBody } from '../Frame/styled'

const ErrorContainer = styled.div`
  padding: 20px;
  color: ${props => props.theme.error};
`

const PluginErrorMessage = styled.div`
  background-color: ${props => props.theme.frameBackground};
  border: 1px solid ${props => props.theme.error};
  border-radius: 4px;
  padding: 16px;
  margin: 10px 0;
`

const PluginErrorTitle = styled.h4`
  color: ${props => props.theme.error};
  margin: 0 0 8px 0;
`

const PluginErrorDetails = styled.pre`
  color: ${props => props.theme.secondaryText};
  font-size: 12px;
  overflow-x: auto;
  margin: 8px 0 0 0;
`

interface PluginErrorBoundaryState {
  hasError: boolean
  error: Error | null
}

/**
 * Error boundary for plugin components
 */
class PluginErrorBoundary extends React.Component<
  { children: React.ReactNode; pluginId: string },
  PluginErrorBoundaryState
> {
  state: PluginErrorBoundaryState = {
    hasError: false,
    error: null
  }

  static getDerivedStateFromError(error: Error): PluginErrorBoundaryState {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error(`Plugin "${this.props.pluginId}" error:`, error, errorInfo)
  }

  render() {
    if (this.state.hasError) {
      return (
        <ErrorContainer>
          <PluginErrorMessage>
            <PluginErrorTitle>
              Plugin Error: {this.props.pluginId}
            </PluginErrorTitle>
            <p>The plugin encountered an error while rendering.</p>
            {this.state.error && (
              <PluginErrorDetails>
                {this.state.error.message}
                {'\n\n'}
                {this.state.error.stack}
              </PluginErrorDetails>
            )}
          </PluginErrorMessage>
        </ErrorContainer>
      )
    }

    return this.props.children
  }
}

/**
 * Plugin loading placeholder
 */
const PluginLoading = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40px;
  color: ${props => props.theme.secondaryText};
`

/**
 * PluginFrame component that wraps and renders custom plugin stream frames
 */
function PluginFrame(props: BaseFrameProps): JSX.Element {
  const { frame, isFullscreen, isCollapsed, setExportItems } = props
  const cleanupCallbacks = useRef<(() => void)[]>([])

  // Extract plugin info from frame
  const pluginId = useMemo(() => {
    if (frame.type.startsWith('plugin:')) {
      return frame.type.replace('plugin:', '')
    }
    // Fallback to pluginId property if available
    return (frame as any).pluginId || ''
  }, [frame.type, frame])

  // Get the plugin from registry
  const plugin = useMemo(() => {
    return pluginRegistry.getPlugin(pluginId)
  }, [pluginId])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      cleanupCallbacks.current.forEach(cb => {
        try {
          cb()
        } catch (e) {
          console.error('Plugin cleanup error:', e)
        }
      })
    }
  }, [])

  // Register cleanup callback
  const onCleanup = useCallback((callback: () => void) => {
    cleanupCallbacks.current.push(callback)
  }, [])

  // Build props for the plugin component
  const pluginProps: PluginFrameProps = useMemo(() => ({
    frame,
    activeConnectionData: props.activeConnectionData,
    stack: props.stack,
    isFullscreen,
    isCollapsed,
    setExportItems
  }), [frame, props.activeConnectionData, props.stack, isFullscreen, isCollapsed, setExportItems])

  // Render plugin not found error
  if (!plugin) {
    return (
      <FrameBodyTemplate
        isCollapsed={isCollapsed}
        isFullscreen={isFullscreen}
        contents={
          <ErrorContainer>
            <PluginErrorMessage>
              <PluginErrorTitle>Plugin Not Found</PluginErrorTitle>
              <p>
                The plugin "{pluginId}" is not loaded. Please ensure the plugin
                is properly installed in the plugins directory.
              </p>
            </PluginErrorMessage>
          </ErrorContainer>
        }
      />
    )
  }

  const PluginComponent = plugin.component

  return (
    <FrameBodyTemplate
      isCollapsed={isCollapsed}
      isFullscreen={isFullscreen}
      contents={
        <PluginErrorBoundary pluginId={pluginId}>
          <PluginComponent {...pluginProps} />
        </PluginErrorBoundary>
      }
    />
  )
}

export default PluginFrame
