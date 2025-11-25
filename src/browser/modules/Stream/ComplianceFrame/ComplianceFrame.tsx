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
import React, { useCallback, useEffect, useState } from 'react'

import { FormButton } from 'browser-components/buttons'
import { SpinnerIcon } from 'browser-components/icons/LegacyIcons'

import FrameBodyTemplate from '../../Frame/FrameBodyTemplate'
import { BaseFrameProps } from '../Stream'
import { StyledStatsBar, SuccessText, ErrorText } from '../styled'
import Ellipsis from 'browser-components/Ellipsis'
import {
  StyledComplianceContainer,
  StyledComplianceForm,
  StyledFormGroup,
  StyledFormLabel,
  StyledFormDescription,
  StyledComplianceSelect,
  StyledDateTimeInput,
  StyledCheckboxGroup,
  StyledCheckboxLabel,
  StyledCheckbox,
  StyledButtonGroup,
  StyledStatusMessage,
  StyledLoadingContainer,
  StyledDatabaseInfo,
  StyledNoAuthoritiesMessage
} from './styled'
import {
  fetchComplianceData,
  saveComplianceSettings,
  PurposeData,
  ComplianceSettings
} from 'shared/services/complianceService'

type LoadingState = 'idle' | 'loading' | 'success' | 'error'

interface StatusMessage {
  type: 'success' | 'error' | 'info'
  text: string
}

const ComplianceFrame = ({
  frame,
  isCollapsed,
  isFullscreen
}: BaseFrameProps): JSX.Element => {
  // Get database from frame
  const databaseName = frame.useDb || 'neo4j'

  // State for purposes and authorities
  const [purposes, setPurposes] = useState<PurposeData[]>([])
  const [loadingState, setLoadingState] = useState<LoadingState>('idle')
  const [saveState, setSaveState] = useState<LoadingState>('idle')

  // Form state
  const [selectedPurposeId, setSelectedPurposeId] = useState<string>('')
  const [selectedAuthorityIds, setSelectedAuthorityIds] = useState<string[]>([])
  const [queryStartTime, setQueryStartTime] = useState<string>('')
  const [queryEndTime, setQueryEndTime] = useState<string>('')

  // Status message
  const [statusMessage, setStatusMessage] = useState<StatusMessage | null>(null)

  // Get authorities for selected purpose
  const selectedPurpose = purposes.find(p => p.id === selectedPurposeId)
  const availableAuthorities = selectedPurpose?.authorities || []

  // Load compliance data
  const loadData = useCallback(async () => {
    setLoadingState('loading')
    setStatusMessage(null)
    try {
      const data = await fetchComplianceData(databaseName)
      setPurposes(data.purposes)

      // Apply current settings if they exist
      if (data.currentSettings.purposeId) {
        setSelectedPurposeId(data.currentSettings.purposeId)
        setSelectedAuthorityIds(data.currentSettings.authorityIds)
        setQueryStartTime(data.currentSettings.queryStartTime)
        setQueryEndTime(data.currentSettings.queryEndTime)
      }

      setLoadingState('success')
    } catch (error) {
      setLoadingState('error')
      setStatusMessage({
        type: 'error',
        text: `Failed to load compliance data: ${error instanceof Error ? error.message : 'Unknown error'}`
      })
    }
  }, [databaseName])

  // Initial load
  useEffect(() => {
    loadData()
  }, [loadData])

  // Handle purpose change - reset authorities when purpose changes
  const handlePurposeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedPurposeId(e.target.value)
    setSelectedAuthorityIds([])
    setStatusMessage(null)
  }

  // Handle authority toggle
  const handleAuthorityToggle = (authorityId: string) => {
    setSelectedAuthorityIds(prev =>
      prev.includes(authorityId)
        ? prev.filter(id => id !== authorityId)
        : [...prev, authorityId]
    )
    setStatusMessage(null)
  }

  // Handle form submission
  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault()

    // Basic validation
    if (!selectedPurposeId) {
      setStatusMessage({ type: 'error', text: 'Please select a Purpose ID' })
      return
    }
    if (selectedAuthorityIds.length === 0) {
      setStatusMessage({
        type: 'error',
        text: 'Please select at least one Authority'
      })
      return
    }
    if (!queryStartTime) {
      setStatusMessage({
        type: 'error',
        text: 'Please enter a Query Start Time'
      })
      return
    }
    if (!queryEndTime) {
      setStatusMessage({ type: 'error', text: 'Please enter a Query End Time' })
      return
    }
    if (new Date(queryStartTime) >= new Date(queryEndTime)) {
      setStatusMessage({
        type: 'error',
        text: 'Query Start Time must be before Query End Time'
      })
      return
    }

    setSaveState('loading')
    setStatusMessage(null)

    try {
      const settings: ComplianceSettings = {
        purposeId: selectedPurposeId,
        authorityIds: selectedAuthorityIds,
        queryStartTime,
        queryEndTime
      }

      const result = await saveComplianceSettings(databaseName, settings)

      if (result.success) {
        setSaveState('success')
        setStatusMessage({ type: 'success', text: result.message })
      } else {
        setSaveState('error')
        setStatusMessage({ type: 'error', text: result.message })
      }
    } catch (error) {
      setSaveState('error')
      setStatusMessage({
        type: 'error',
        text: `Failed to save: ${error instanceof Error ? error.message : 'Unknown error'}`
      })
    }
  }

  // Handle resync
  const handleResync = () => {
    loadData()
  }

  // Track if currently loading for button state
  const isLoading = loadingState === 'loading'

  // Render loading state
  if (isLoading) {
    return (
      <FrameBodyTemplate
        isCollapsed={isCollapsed}
        isFullscreen={isFullscreen}
        contents={
          <StyledLoadingContainer>
            <SpinnerIcon />
            <span>Loading compliance data...</span>
          </StyledLoadingContainer>
        }
      />
    )
  }

  // Render form
  const contents = (
    <StyledComplianceContainer>
      <StyledDatabaseInfo>
        Database: <strong>{databaseName}</strong>
      </StyledDatabaseInfo>

      {statusMessage && (
        <StyledStatusMessage type={statusMessage.type}>
          {statusMessage.text}
        </StyledStatusMessage>
      )}

      <StyledComplianceForm onSubmit={handleApply}>
        <StyledFormGroup>
          <StyledFormLabel htmlFor="purpose-select">
            Purpose ID
            <StyledFormDescription>
              {' '}
              - Select the purpose for data access
            </StyledFormDescription>
          </StyledFormLabel>
          <StyledComplianceSelect
            id="purpose-select"
            value={selectedPurposeId}
            onChange={handlePurposeChange}
            data-testid="compliance-purpose-select"
          >
            <option value="">-- Select Purpose --</option>
            {purposes.map(purpose => (
              <option key={purpose.id} value={purpose.id}>
                {purpose.name}
                {purpose.description ? ` - ${purpose.description}` : ''}
              </option>
            ))}
          </StyledComplianceSelect>
        </StyledFormGroup>

        <StyledFormGroup>
          <StyledFormLabel>
            Authorities
            <StyledFormDescription>
              {' '}
              - Select one or more authorities for the selected purpose
            </StyledFormDescription>
          </StyledFormLabel>
          {selectedPurposeId ? (
            availableAuthorities.length > 0 ? (
              <StyledCheckboxGroup>
                {availableAuthorities.map(authority => (
                  <StyledCheckboxLabel key={authority.id}>
                    <StyledCheckbox
                      checked={selectedAuthorityIds.includes(authority.id)}
                      onChange={() => handleAuthorityToggle(authority.id)}
                      data-testid={`compliance-authority-${authority.id}`}
                    />
                    {authority.name}
                    {authority.description && (
                      <StyledFormDescription>
                        {' '}
                        - {authority.description}
                      </StyledFormDescription>
                    )}
                  </StyledCheckboxLabel>
                ))}
              </StyledCheckboxGroup>
            ) : (
              <StyledNoAuthoritiesMessage>
                No authorities available for this purpose
              </StyledNoAuthoritiesMessage>
            )
          ) : (
            <StyledNoAuthoritiesMessage>
              Please select a Purpose ID first
            </StyledNoAuthoritiesMessage>
          )}
        </StyledFormGroup>

        <StyledFormGroup>
          <StyledFormLabel htmlFor="start-time">
            Query Start Time
            <StyledFormDescription>
              {' '}
              - Start of the allowed query time window
            </StyledFormDescription>
          </StyledFormLabel>
          <StyledDateTimeInput
            id="start-time"
            value={queryStartTime}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
              setQueryStartTime(e.target.value)
              setStatusMessage(null)
            }}
            data-testid="compliance-start-time"
          />
        </StyledFormGroup>

        <StyledFormGroup>
          <StyledFormLabel htmlFor="end-time">
            Query End Time
            <StyledFormDescription>
              {' '}
              - End of the allowed query time window
            </StyledFormDescription>
          </StyledFormLabel>
          <StyledDateTimeInput
            id="end-time"
            value={queryEndTime}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
              setQueryEndTime(e.target.value)
              setStatusMessage(null)
            }}
            data-testid="compliance-end-time"
          />
        </StyledFormGroup>

        <StyledButtonGroup>
          <FormButton
            type="submit"
            disabled={saveState === 'loading'}
            data-testid="compliance-apply-button"
          >
            {saveState === 'loading' ? 'Applying...' : 'Apply'}
          </FormButton>
          <FormButton
            type="button"
            onClick={handleResync}
            disabled={isLoading}
            data-testid="compliance-resync-button"
          >
            {isLoading ? 'Resyncing...' : 'Resync'}
          </FormButton>
        </StyledButtonGroup>
      </StyledComplianceForm>
    </StyledComplianceContainer>
  )

  // Status bar
  const statusBar = (
    <StyledStatsBar>
      <Ellipsis>
        {saveState === 'success' && (
          <SuccessText>Compliance settings applied successfully</SuccessText>
        )}
        {saveState === 'error' && (
          <ErrorText>Failed to apply compliance settings</ErrorText>
        )}
        {saveState === 'idle' && loadingState === 'success' && (
          <span>
            Configure compliance settings for database: {databaseName}
          </span>
        )}
      </Ellipsis>
    </StyledStatsBar>
  )

  return (
    <FrameBodyTemplate
      isCollapsed={isCollapsed}
      isFullscreen={isFullscreen}
      contents={contents}
      statusBar={statusBar}
    />
  )
}

export default ComplianceFrame
