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
import styled from 'styled-components'

import { StyledInput, StyledSelect } from 'browser-components/Form'

export const StyledComplianceContainer = styled.div`
  padding: 20px;
`

export const StyledComplianceForm = styled.form`
  display: flex;
  flex-direction: column;
  gap: 20px;
  max-width: 600px;
`

export const StyledFormGroup = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
`

export const StyledFormLabel = styled.label`
  font-size: 13px;
  font-weight: 600;
  color: ${props => props.theme.primaryText};
`

export const StyledFormDescription = styled.span`
  font-size: 12px;
  color: ${props => props.theme.secondaryText};
  font-weight: normal;
`

export const StyledComplianceSelect = styled(StyledSelect)`
  min-width: 250px;
  width: 100%;
  max-width: 400px;
`

export const StyledComplianceInput = styled(StyledInput)`
  min-width: 250px;
  width: 100%;
  max-width: 400px;
`

export const StyledDateTimeInput = styled(StyledInput).attrs({
  type: 'datetime-local'
})`
  min-width: 250px;
  width: 100%;
  max-width: 400px;
`

export const StyledCheckboxGroup = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 10px;
  background-color: ${props => props.theme.frameSidebarBackground};
  border-radius: 4px;
  max-height: 150px;
  overflow-y: auto;
`

export const StyledCheckboxLabel = styled.label`
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: ${props => props.theme.primaryText};
  cursor: pointer;

  &:hover {
    color: ${props => props.theme.link};
  }
`

export const StyledCheckbox = styled.input.attrs({ type: 'checkbox' })`
  width: 16px;
  height: 16px;
  cursor: pointer;
`

export const StyledButtonGroup = styled.div`
  display: flex;
  gap: 10px;
  margin-top: 10px;
`

export const StyledStatusMessage = styled.div<{
  type: 'success' | 'error' | 'info'
}>`
  padding: 10px 15px;
  border-radius: 4px;
  font-size: 13px;
  background-color: ${props => {
    switch (props.type) {
      case 'success':
        return props.theme.success
      case 'error':
        return props.theme.error
      case 'info':
        return props.theme.info
      default:
        return props.theme.secondaryBackground
    }
  }};
  color: #ffffff;
`

export const StyledLoadingContainer = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 20px;
  color: ${props => props.theme.secondaryText};
`

export const StyledDatabaseInfo = styled.div`
  font-size: 12px;
  color: ${props => props.theme.secondaryText};
  margin-bottom: 10px;
  padding: 8px 12px;
  background-color: ${props => props.theme.frameSidebarBackground};
  border-radius: 4px;
  display: inline-block;
`

export const StyledNoAuthoritiesMessage = styled.div`
  font-size: 13px;
  color: ${props => props.theme.secondaryText};
  font-style: italic;
  padding: 10px;
`
