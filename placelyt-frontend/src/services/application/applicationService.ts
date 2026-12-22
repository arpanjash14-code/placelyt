import apiClient from '../api/apiClient'
import type {
  Application,
  ApplicationRequest,
  ApplicationStatus,
} from '../../types/application'

export const createApplication = async (
  userId: number,
  jobId: number,
  request: ApplicationRequest,
): Promise<Application> => {
  const response = await apiClient.post<Application>(
    `/api/applications/${userId}/job/${jobId}`,
    request,
  )

  return response.data
}

export const getApplicationsByUser = async (
  userId: number,
): Promise<Application[]> => {
  const response = await apiClient.get<Application[]>(
    `/api/applications/${userId}`,
  )

  return response.data
}

export const getApplicationsForCompany = async (): Promise<Application[]> => {
  const response = await apiClient.get<Application[]>(
    '/api/applications/company',
  )

  return response.data
}

export const getApplicationById = async (
  applicationId: number,
): Promise<Application> => {
  const response = await apiClient.get<Application>(
    `/api/applications/details/${applicationId}`,
  )

  return response.data
}

export const updateApplicationStatus = async (
  applicationId: number,
  status: ApplicationStatus,
): Promise<Application> => {
  const response = await apiClient.put<Application>(
    `/api/applications/${applicationId}/status`,
    null,
    {
      params: { status },
    },
  )

  return response.data
}

export const withdrawApplication = async (
  applicationId: number,
): Promise<void> => {
  await apiClient.delete(`/api/applications/${applicationId}`)
}
