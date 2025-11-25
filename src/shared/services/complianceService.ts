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

/**
 * Compliance Service
 *
 * This service handles communication with the backend REST API for compliance data.
 * Currently using stubbed implementations that can be swapped out for real API calls.
 *
 * To connect to real backend endpoints:
 * 1. Replace the USE_STUB_DATA flag with false or remove it entirely
 * 2. Update the API_BASE_URL to point to your backend
 * 3. The fetch calls are already structured to match expected REST patterns
 */

// Set this to false when real backend APIs are available
const USE_STUB_DATA = true

// Update this URL when the real backend is available
const API_BASE_URL = '/api/compliance'

export interface Authority {
  id: string
  name: string
  description?: string
}

export interface PurposeData {
  id: string
  name: string
  description?: string
  authorities: Authority[]
}

export interface ComplianceSettings {
  purposeId: string | null
  authorityIds: string[]
  queryStartTime: string
  queryEndTime: string
}

export interface ComplianceData {
  purposes: PurposeData[]
  currentSettings: ComplianceSettings
}

// Stubbed data for development/testing
const STUB_PURPOSES: PurposeData[] = [
  {
    id: 'purpose-1',
    name: 'Data Analysis',
    description: 'General data analysis and reporting',
    authorities: [
      {
        id: 'auth-1a',
        name: 'Analytics Team',
        description: 'Internal analytics'
      },
      {
        id: 'auth-1b',
        name: 'Business Intelligence',
        description: 'BI reporting'
      },
      { id: 'auth-1c', name: 'Data Science', description: 'ML and AI analysis' }
    ]
  },
  {
    id: 'purpose-2',
    name: 'Security Audit',
    description: 'Security compliance and auditing',
    authorities: [
      {
        id: 'auth-2a',
        name: 'Security Team',
        description: 'Internal security'
      },
      {
        id: 'auth-2b',
        name: 'Compliance Officer',
        description: 'Regulatory compliance'
      }
    ]
  },
  {
    id: 'purpose-3',
    name: 'Customer Support',
    description: 'Customer service operations',
    authorities: [
      { id: 'auth-3a', name: 'Support Level 1', description: 'Basic support' },
      {
        id: 'auth-3b',
        name: 'Support Level 2',
        description: 'Advanced support'
      },
      {
        id: 'auth-3c',
        name: 'Support Manager',
        description: 'Management oversight'
      }
    ]
  },
  {
    id: 'purpose-4',
    name: 'Development Testing',
    description: 'Development and QA testing',
    authorities: [
      { id: 'auth-4a', name: 'Dev Team', description: 'Development access' },
      { id: 'auth-4b', name: 'QA Team', description: 'Quality assurance' }
    ]
  }
]

const STUB_CURRENT_SETTINGS: ComplianceSettings = {
  purposeId: null,
  authorityIds: [],
  queryStartTime: '',
  queryEndTime: ''
}

/**
 * Fetches compliance data from the backend API
 * Returns purposes with their authorities and current settings
 */
export async function fetchComplianceData(
  databaseName: string
): Promise<ComplianceData> {
  if (USE_STUB_DATA) {
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 300))
    return {
      purposes: STUB_PURPOSES,
      currentSettings: { ...STUB_CURRENT_SETTINGS }
    }
  }

  // Real API call - uncomment when backend is available
  const response = await fetch(
    `${API_BASE_URL}/data?database=${encodeURIComponent(databaseName)}`,
    {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json'
      }
    }
  )

  if (!response.ok) {
    throw new Error(
      `Failed to fetch compliance data: ${response.status} ${response.statusText}`
    )
  }

  return response.json()
}

/**
 * Saves compliance settings to the backend API
 */
export async function saveComplianceSettings(
  databaseName: string,
  settings: ComplianceSettings
): Promise<{ success: boolean; message: string }> {
  if (USE_STUB_DATA) {
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 500))

    // Validate required fields
    if (!settings.purposeId) {
      return { success: false, message: 'Purpose ID is required' }
    }
    if (settings.authorityIds.length === 0) {
      return {
        success: false,
        message: 'At least one authority must be selected'
      }
    }
    if (!settings.queryStartTime) {
      return { success: false, message: 'Query start time is required' }
    }
    if (!settings.queryEndTime) {
      return { success: false, message: 'Query end time is required' }
    }

    // Simulate successful save
    console.log('Compliance settings saved (stubbed):', {
      databaseName,
      settings
    })
    return { success: true, message: 'Compliance settings saved successfully' }
  }

  // Real API call - uncomment when backend is available
  const response = await fetch(`${API_BASE_URL}/settings`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      database: databaseName,
      ...settings
    })
  })

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}))
    throw new Error(
      errorData.message ||
        `Failed to save: ${response.status} ${response.statusText}`
    )
  }

  return response.json()
}

export default {
  fetchComplianceData,
  saveComplianceSettings
}
