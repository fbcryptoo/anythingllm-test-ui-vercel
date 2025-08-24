export interface FetcherOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  headers?: Record<string, string>;
  body?: any;
}

export async function fetcher(path: string, options: FetcherOptions = {}) {
  const { method = 'GET', headers = {}, body } = options;
  
  const config: RequestInit = {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...headers,
    },
  };

  if (body && method !== 'GET') {
    if (body instanceof FormData) {
      // Remove Content-Type header for FormData - browser will set it with boundary
      delete config.headers!['Content-Type'];
      config.body = body;
    } else {
      config.body = JSON.stringify(body);
    }
  }

  const response = await fetch(`/api/anythingllm/${path}`, config);
  
  if (!response.ok) {
    const error = await response.text();
    throw new Error(`API Error: ${response.status} ${error}`);
  }

  const contentType = response.headers.get('content-type');
  if (contentType?.includes('application/json')) {
    return response.json();
  }
  
  return response.text();
}

// Helper functions for specific API calls
export const api = {
  // Workspace operations
  createWorkspace: (data: { name: string; openAiPrompt?: string; chatMode?: string }) =>
    fetcher('workspace/new', { method: 'POST', body: data }),

  getWorkspace: (slug: string) =>
    fetcher(`workspace/${slug}`),

  updateWorkspace: (slug: string, data: { openAiPrompt?: string; chatMode?: string }) =>
    fetcher(`workspace/${slug}/update`, { method: 'POST', body: data }),

  // Document operations
  uploadFile: (file: File, addToWorkspaces?: string) => {
    const formData = new FormData();
    formData.append('file', file);
    if (addToWorkspaces) {
      formData.append('addToWorkspaces', addToWorkspaces);
    }
    return fetcher('document/upload', { 
      method: 'POST', 
      body: formData,
      headers: {} // Let browser set headers for FormData
    });
  },

  uploadLink: (link: string, addToWorkspaces?: string) =>
    fetcher('document/upload-link', { 
      method: 'POST', 
      body: { link, addToWorkspaces } 
    }),

  // Embed operations
  createEmbed: (workspaceSlug: string, config: any) =>
    fetcher('embed/new', { 
      method: 'POST', 
      body: { workspace_slug: workspaceSlug, ...config } 
    }),

  // Chat operations
  chat: (workspaceSlug: string, message: string, mode: 'chat' | 'query' = 'chat') =>
    fetcher(`workspace/${workspaceSlug}/chat`, {
      method: 'POST',
      body: { message, mode }
    }),
};