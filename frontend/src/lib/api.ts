// The thin typed client over the backend API, typed by the generated types.
// Errors arrive in the one structured envelope; ApiRequestError carries it so
// every caller can toast the message and remedy generically.
import type {
  AidsPreviewRequest,
  AidsPreviewResponse,
  AidsProseRequest,
  AidsProseResponse,
  AidsStockRequest,
  AidsStockResponse,
  AnyEditOp,
  AnyOverrideEdit,
  AnySidecarPatch,
  ApiError,
  ApiErrorDetail,
  CatalogLicenseResponse,
  ConversionState,
  DirectoryListing,
  EditorSidecar,
  EncounterTableCatalogResponse,
  EquipmentCatalogResponse,
  ExportResult,
  ImportedGeometry,
  ImporterListResponse,
  ItemTemplate,
  MagicItemCatalogResponse,
  MonsterCatalogResponse,
  MonsterTemplate,
  OpBatchResult,
  PickerLocation,
  PreviewResult,
  ProjectListResponse,
  ProjectState,
  ProviderSettingsRequest,
  ProviderStatus,
  PublishResult,
  SniffResult,
  SourceState,
  Stage,
  StatusResponse,
  TreasureTypeCatalogResponse,
} from '@/types'

export interface PublishRequest {
  mode: 'symlink' | 'copy'
  name?: string
  overwrite?: boolean
  checkout_path?: string
}

export interface CreatePdfConversion {
  pdf_path: string
  workdir_path: string
  settings?: Record<string, unknown>
  allow_existing?: boolean
}

export class ApiRequestError extends Error {
  readonly status: number
  readonly detail: ApiErrorDetail

  constructor(status: number, detail: ApiErrorDetail) {
    super(detail.message)
    this.name = 'ApiRequestError'
    this.status = status
    this.detail = detail
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, init)
  if (!response.ok) {
    let detail: ApiErrorDetail = {
      code: 'unknown_error',
      message: `request failed with status ${response.status}`,
      remedy: null,
      details: null,
    }
    try {
      const body = (await response.json()) as Partial<ApiError>
      if (body.error) detail = body.error
    } catch {
      // A non-envelope failure (proxy error, crash) keeps the fallback detail.
    }
    throw new ApiRequestError(response.status, detail)
  }
  return (await response.json()) as T
}

function jsonPost(body?: unknown): RequestInit {
  return {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  }
}

export const api = {
  status: () => request<StatusResponse>('/api/status'),
  // The path pickers' browse. With no path the backend falls back to the
  // scope's remembered location and then home, and it lands the browse on the
  // nearest existing directory rather than erroring.
  browse: (path: string | null, showHidden = false, scope?: string) => {
    const query = new URLSearchParams()
    if (path) query.set('path', path)
    if (!path && scope) query.set('scope', scope)
    if (showHidden) query.set('show_hidden', 'true')
    const suffix = query.size > 0 ? `?${query}` : ''
    return request<DirectoryListing>(`/api/fs${suffix}`)
  },
  // What makes a picker sticky: the directory it was standing in when the user
  // chose, remembered per field in the app config.
  rememberPickerLocation: (scope: string, path: string) =>
    request<PickerLocation>('/api/fs/location', jsonPost({ scope, path })),
  listProjects: () => request<ProjectListResponse>('/api/projects'),
  createProject: (path: string, name: string) =>
    request<ProjectState>('/api/projects', jsonPost({ path, name })),
  openProject: (path: string) => request<ProjectState>('/api/projects/open', jsonPost({ path })),
  getProject: (id: string) => request<ProjectState>(`/api/projects/${id}`),
  postOps: (id: string, revision: string, ops: AnyEditOp[]) =>
    request<OpBatchResult>(`/api/projects/${id}/ops`, jsonPost({ revision, ops })),
  undo: (id: string) => request<OpBatchResult>(`/api/projects/${id}/undo`, jsonPost()),
  redo: (id: string) => request<OpBatchResult>(`/api/projects/${id}/redo`, jsonPost()),
  exportProject: (id: string, path: string) =>
    request<ExportResult>(`/api/projects/${id}/export`, jsonPost({ path })),
  publishProject: (id: string, body: PublishRequest) =>
    request<PublishResult>(`/api/projects/${id}/publish`, jsonPost(body)),
  getMonsterCatalog: () => request<MonsterCatalogResponse>('/api/catalogs/monsters'),
  getCatalogMonster: (id: string) =>
    request<MonsterTemplate>(`/api/catalogs/monsters/${encodeURIComponent(id)}`),
  getEquipmentCatalog: () => request<EquipmentCatalogResponse>('/api/catalogs/equipment'),
  getCatalogItem: (id: string) =>
    request<ItemTemplate>(`/api/catalogs/equipment/${encodeURIComponent(id)}`),
  getMagicItemCatalog: () => request<MagicItemCatalogResponse>('/api/catalogs/magic-items'),
  getTreasureTypeCatalog: () =>
    request<TreasureTypeCatalogResponse>('/api/catalogs/treasure-types'),
  getEncounterTableCatalog: () =>
    request<EncounterTableCatalogResponse>('/api/catalogs/encounter-tables'),
  getCatalogLicense: () => request<CatalogLicenseResponse>('/api/catalogs/license'),
  listImporters: () => request<ImporterListResponse>('/api/importers'),
  sniffImporters: (path: string) =>
    request<SniffResult>('/api/importers/sniff', jsonPost({ path })),
  loadGeometry: (formatId: string, path: string) =>
    request<ImportedGeometry>(
      `/api/importers/${encodeURIComponent(formatId)}/load`,
      jsonPost({ path }),
    ),
  postForgeOverrides: (id: string, revision: string, edits: AnyOverrideEdit[]) =>
    request<OpBatchResult>(`/api/projects/${id}/forge/overrides`, jsonPost({ revision, edits })),
  postForgeCheck: (id: string) =>
    request<OpBatchResult>(`/api/projects/${id}/forge/check`, jsonPost()),
  postForgeRerun: (id: string, settings: Record<string, unknown>) =>
    request<OpBatchResult>(`/api/projects/${id}/forge/rerun`, jsonPost({ settings })),
  postForgeDetach: (id: string, path: string) =>
    request<ProjectState>(`/api/projects/${id}/forge/detach`, jsonPost({ path })),
  postSidecar: (id: string, patches: AnySidecarPatch[]) =>
    request<EditorSidecar>(`/api/projects/${id}/sidecar`, jsonPost({ patches })),
  // The content library's derived-source open: stateless, read-only — the
  // panel holds the answered pack client-side and re-opening refreshes.
  openSource: (path: string) => request<SourceState>('/api/sources/open', jsonPost({ path })),
  // The stash capture at a named revision; the destructive batch follows as
  // its ordinary guarded self on the same single-flight queue.
  postLibraryStash: (id: string, revision: string, dungeonId: string, levelNumber: number) =>
    request<EditorSidecar>(
      `/api/projects/${id}/library/stash`,
      jsonPost({ revision, dungeon_id: dungeonId, level_number: levelNumber }),
    ),
  openStashPack: (id: string, packId: string) =>
    request<SourceState>(`/api/projects/${id}/library/stash/open`, jsonPost({ pack_id: packId })),
  postAidsStock: (id: string, body: AidsStockRequest) =>
    request<AidsStockResponse>(`/api/projects/${id}/aids/stock`, jsonPost(body)),
  postAidsPreview: (id: string, body: AidsPreviewRequest) =>
    request<AidsPreviewResponse>(`/api/projects/${id}/aids/preview`, jsonPost(body)),
  // Prose is a synchronous call that can run a minute; the caller may abandon it
  // with an AbortController signal (there is no server-side cancel).
  postAidsProse: (id: string, body: AidsProseRequest, signal?: AbortSignal) =>
    request<AidsProseResponse>(`/api/projects/${id}/aids/prose`, { ...jsonPost(body), signal }),
  getProvider: () => request<ProviderStatus>('/api/provider'),
  setProvider: (body: ProviderSettingsRequest) =>
    request<ProviderStatus>('/api/provider', jsonPost(body)),
  createPdfConversion: (body: CreatePdfConversion) =>
    request<ConversionState>('/api/conversions', jsonPost({ kind: 'pdf', ...body })),
  createWorkdirConversion: (workdirPath: string) =>
    request<ConversionState>(
      '/api/conversions',
      jsonPost({ kind: 'workdir', workdir_path: workdirPath }),
    ),
  // The recovery lookup: every surface that hits a busy conflict comes here
  // rather than guessing which session it collided with.
  findConversion: (workdirPath: string) =>
    request<ConversionState>(`/api/conversions?workdir=${encodeURIComponent(workdirPath)}`),
  getConversion: (id: string) => request<ConversionState>(`/api/conversions/${id}`),
  runConversion: (id: string, stage: Stage | null, settings: Record<string, unknown>) =>
    request<ConversionState>(`/api/conversions/${id}/run`, jsonPost({ stage, settings })),
  cancelConversion: (id: string) =>
    request<ConversionState>(`/api/conversions/${id}/cancel`, jsonPost()),
  regenerateConversionPreviews: (id: string) =>
    request<PreviewResult>(`/api/conversions/${id}/previews`, jsonPost()),
}

// Image sources for the review surfaces — plain URLs, not fetches: the browser
// streams them straight into <img>.
export function forgePageUrl(projectId: string, pageNumber: number): string {
  return `/api/projects/${projectId}/forge/pages/${pageNumber}`
}

export function forgePreviewUrl(projectId: string, dungeonId: string, levelNumber: number): string {
  return `/api/projects/${projectId}/forge/previews/${encodeURIComponent(dungeonId)}/${levelNumber}`
}

export function conversionPreviewUrl(
  conversionId: string,
  dungeonId: string,
  levelNumber: number,
): string {
  return `/api/conversions/${conversionId}/previews/${encodeURIComponent(dungeonId)}/${levelNumber}`
}

export type ApiClient = typeof api
