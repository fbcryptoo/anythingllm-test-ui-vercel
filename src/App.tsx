import React, { useState, useEffect, useRef } from 'react';
import { 
  Settings, 
  MessageSquare, 
  Upload, 
  Link, 
  FileText, 
  Send, 
  Copy, 
  Check, 
  Loader2,
  Bot,
  User,
  Globe,
  Code,
  AlertCircle,
  Plus,
  X
} from 'lucide-react';
import { api } from '../lib/fetcher';

interface Workspace {
  id: number;
  name: string;
  slug: string;
  openAiPrompt?: string;
  chatMode?: 'chat' | 'query';
}

interface Document {
  name: string;
  type: string;
  cached: boolean;
  title?: string;
  location?: string;
}

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  sources?: Array<{ title: string; chunk: string }>;
}

function App() {
  // Workspace state
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [workspaceName, setWorkspaceName] = useState('');
  const [systemPrompt, setSystemPrompt] = useState('');
  const [chatMode, setChatMode] = useState<'chat' | 'query'>('chat');
  const [isCreatingWorkspace, setIsCreatingWorkspace] = useState(false);

  // Knowledge state
  const [documents, setDocuments] = useState<Document[]>([]);
  const [urlToUpload, setUrlToUpload] = useState('');
  const [isUploadingUrl, setIsUploadingUrl] = useState(false);
  const [isUploadingFile, setIsUploadingFile] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Embed state
  const [embedSnippet, setEmbedSnippet] = useState('');
  const [isGeneratingEmbed, setIsGeneratingEmbed] = useState(false);
  const [embedCopied, setEmbedCopied] = useState(false);

  // Chat state
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [currentMessage, setCurrentMessage] = useState('');
  const [isChatting, setIsChatting] = useState(false);
  const chatContainerRef = useRef<HTMLDivElement>(null);

  // Settings state
  const [isSavingSettings, setIsSavingSettings] = useState(false);

  // Create workspace
  const handleCreateWorkspace = async () => {
    if (!workspaceName.trim()) return;
    
    setIsCreatingWorkspace(true);
    try {
      const response = await api.createWorkspace({
        name: workspaceName,
        openAiPrompt: systemPrompt,
        chatMode: chatMode
      });
      
      if (response.workspace) {
        setWorkspace(response.workspace);
        await loadDocuments(response.workspace.slug);
      }
    } catch (error) {
      console.error('Failed to create workspace:', error);
    } finally {
      setIsCreatingWorkspace(false);
    }
  };

  // Load documents
  const loadDocuments = async (slug: string) => {
    try {
      const response = await api.getWorkspace(slug);
      if (response.workspace?.documents) {
        setDocuments(response.workspace.documents);
      }
    } catch (error) {
      console.error('Failed to load documents:', error);
    }
  };

  // Upload URL
  const handleUploadUrl = async () => {
    if (!urlToUpload.trim() || !workspace) return;
    
    setIsUploadingUrl(true);
    try {
      await api.uploadLink(urlToUpload, workspace.slug);
      await loadDocuments(workspace.slug);
      setUrlToUpload('');
    } catch (error) {
      console.error('Failed to upload URL:', error);
    } finally {
      setIsUploadingUrl(false);
    }
  };

  // Upload file
  const handleFileUpload = async (file: File) => {
    if (!workspace) return;
    
    setIsUploadingFile(true);
    try {
      await api.uploadFile(file, workspace.slug);
      await loadDocuments(workspace.slug);
    } catch (error) {
      console.error('Failed to upload file:', error);
    } finally {
      setIsUploadingFile(false);
    }
  };

  // Generate embed
  const handleGenerateEmbed = async () => {
    if (!workspace) return;
    
    setIsGeneratingEmbed(true);
    try {
      const response = await api.createEmbed(workspace.slug, {
        chat_mode: chatMode,
        enabled: true
      });
      
      if (response.embed) {
        const snippet = `<iframe
  src="${window.location.origin}/embed/${response.embed.uuid}"
  width="100%"
  height="600px"
  frameborder="0">
</iframe>`;
        setEmbedSnippet(snippet);
      }
    } catch (error) {
      console.error('Failed to generate embed:', error);
    } finally {
      setIsGeneratingEmbed(false);
    }
  };

  // Copy embed snippet
  const handleCopyEmbed = async () => {
    try {
      await navigator.clipboard.writeText(embedSnippet);
      setEmbedCopied(true);
      setTimeout(() => setEmbedCopied(false), 2000);
    } catch (error) {
      console.error('Failed to copy:', error);
    }
  };

  // Save settings
  const handleSaveSettings = async () => {
    if (!workspace) return;
    
    setIsSavingSettings(true);
    try {
      await api.updateWorkspace(workspace.slug, {
        openAiPrompt: systemPrompt,
        chatMode: chatMode
      });
      
      setWorkspace(prev => prev ? { ...prev, openAiPrompt: systemPrompt, chatMode: chatMode } : null);
    } catch (error) {
      console.error('Failed to save settings:', error);
    } finally {
      setIsSavingSettings(false);
    }
  };

  // Send chat message
  const handleSendMessage = async () => {
    if (!currentMessage.trim() || !workspace || isChatting) return;
    
    const userMessage: ChatMessage = { role: 'user', content: currentMessage };
    setChatHistory(prev => [...prev, userMessage]);
    setCurrentMessage('');
    setIsChatting(true);
    
    try {
      const response = await api.chat(workspace.slug, currentMessage, chatMode);
      
      const assistantMessage: ChatMessage = {
        role: 'assistant',
        content: response.textResponse || 'No response received.',
        sources: response.sources
      };
      
      setChatHistory(prev => [...prev, assistantMessage]);
    } catch (error) {
      console.error('Failed to send message:', error);
      const errorMessage: ChatMessage = {
        role: 'assistant',
        content: 'Sorry, there was an error processing your message.'
      };
      setChatHistory(prev => [...prev, errorMessage]);
    } finally {
      setIsChatting(false);
    }
  };

  // Auto-scroll chat
  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [chatHistory]);

  // Update workspace settings when workspace changes
  useEffect(() => {
    if (workspace) {
      setSystemPrompt(workspace.openAiPrompt || '');
      setChatMode(workspace.chatMode || 'chat');
    }
  }, [workspace]);

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Main Content */}
      <div className="flex-1 p-8 max-w-4xl">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">No-Code Agent Builder</h1>
          <p className="text-gray-600">Create and configure your AI agent without any coding required.</p>
        </div>

        {/* Basics Section */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-6">
          <div className="flex items-center mb-4">
            <Bot className="w-5 h-5 text-blue-600 mr-2" />
            <h2 className="text-xl font-semibold text-gray-900">Agent Basics</h2>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Agent Name</label>
              <input
                type="text"
                value={workspaceName}
                onChange={(e) => setWorkspaceName(e.target.value)}
                placeholder="Enter your agent name"
                disabled={!!workspace}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-50 disabled:text-gray-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">System Prompt</label>
              <textarea
                value={systemPrompt}
                onChange={(e) => setSystemPrompt(e.target.value)}
                placeholder="Define how your agent should behave and respond..."
                rows={4}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Chat Mode</label>
              <div className="flex gap-4">
                <label className="flex items-center">
                  <input
                    type="radio"
                    value="chat"
                    checked={chatMode === 'chat'}
                    onChange={(e) => setChatMode(e.target.value as 'chat' | 'query')}
                    className="mr-2"
                  />
                  <span className="text-sm text-gray-700">Chat (conversational)</span>
                </label>
                <label className="flex items-center">
                  <input
                    type="radio"
                    value="query"
                    checked={chatMode === 'query'}
                    onChange={(e) => setChatMode(e.target.value as 'chat' | 'query')}
                    className="mr-2"
                  />
                  <span className="text-sm text-gray-700">Query (factual only)</span>
                </label>
              </div>
            </div>

            {!workspace && (
              <button
                onClick={handleCreateWorkspace}
                disabled={!workspaceName.trim() || isCreatingWorkspace}
                className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
              >
                {isCreatingWorkspace ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Creating...
                  </>
                ) : (
                  <>
                    <Plus className="w-4 h-4 mr-2" />
                    Create Workspace
                  </>
                )}
              </button>
            )}

            {workspace && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <div className="flex items-center">
                  <Check className="w-5 h-5 text-green-600 mr-2" />
                  <div>
                    <p className="text-green-800 font-medium">Workspace Created!</p>
                    <p className="text-green-600 text-sm">ID: {workspace.id} | Slug: {workspace.slug}</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Knowledge Section */}
        {workspace && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-6">
            <div className="flex items-center mb-4">
              <FileText className="w-5 h-5 text-green-600 mr-2" />
              <h2 className="text-xl font-semibold text-gray-900">Knowledge Base</h2>
            </div>

            <div className="space-y-6">
              {/* Upload URL */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Add Website or URL</label>
                <div className="flex gap-2">
                  <input
                    type="url"
                    value={urlToUpload}
                    onChange={(e) => setUrlToUpload(e.target.value)}
                    placeholder="https://example.com"
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                  <button
                    onClick={handleUploadUrl}
                    disabled={!urlToUpload.trim() || isUploadingUrl}
                    className="flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
                  >
                    {isUploadingUrl ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        <Link className="w-4 h-4 mr-2" />
                        Add URL
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Upload File */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Upload Files</label>
                <div 
                  className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-gray-400 transition-colors cursor-pointer"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    onChange={(e) => {
                      const files = Array.from(e.target.files || []);
                      files.forEach(handleFileUpload);
                    }}
                    className="hidden"
                  />
                  {isUploadingFile ? (
                    <div className="flex items-center justify-center">
                      <Loader2 className="w-6 h-6 text-blue-600 animate-spin mr-2" />
                      <span className="text-gray-600">Uploading...</span>
                    </div>
                  ) : (
                    <>
                      <Upload className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                      <p className="text-gray-600">Click to upload files or drag and drop</p>
                      <p className="text-gray-500 text-sm mt-1">PDF, TXT, DOCX, and more</p>
                    </>
                  )}
                </div>
              </div>

              {/* Document List */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Sources ({documents.length})</label>
                <div className="bg-gray-50 rounded-lg max-h-40 overflow-y-auto">
                  {documents.length > 0 ? (
                    <div className="divide-y divide-gray-200">
                      {documents.map((doc, index) => (
                        <div key={index} className="p-3 flex items-center justify-between">
                          <div className="flex items-center">
                            <FileText className="w-4 h-4 text-gray-500 mr-2" />
                            <div>
                              <p className="text-sm font-medium text-gray-900">{doc.title || doc.name}</p>
                              <p className="text-xs text-gray-500">{doc.type} • {doc.cached ? 'Cached' : 'Processing'}</p>
                            </div>
                          </div>
                          <div className={`px-2 py-1 rounded-full text-xs ${
                            doc.cached 
                              ? 'bg-green-100 text-green-800' 
                              : 'bg-yellow-100 text-yellow-800'
                          }`}>
                            {doc.cached ? 'Ready' : 'Processing'}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-8 text-center">
                      <FileText className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                      <p className="text-gray-500">No sources added yet</p>
                      <p className="text-gray-400 text-sm">Add URLs or upload files to get started</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Embed Section */}
        {workspace && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-6">
            <div className="flex items-center mb-4">
              <Code className="w-5 h-5 text-purple-600 mr-2" />
              <h2 className="text-xl font-semibold text-gray-900">Embed Widget</h2>
            </div>

            <div className="space-y-4">
              <p className="text-gray-600">Generate an embed code to add your agent to any website.</p>
              
              <button
                onClick={handleGenerateEmbed}
                disabled={isGeneratingEmbed}
                className="flex items-center px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
              >
                {isGeneratingEmbed ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Globe className="w-4 h-4 mr-2" />
                    Get Embed Code
                  </>
                )}
              </button>

              {embedSnippet && (
                <div className="relative">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Embed Code</label>
                  <div className="relative">
                    <textarea
                      value={embedSnippet}
                      readOnly
                      rows={6}
                      className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg font-mono text-sm"
                    />
                    <button
                      onClick={handleCopyEmbed}
                      className="absolute top-2 right-2 flex items-center px-2 py-1 bg-white border border-gray-300 rounded text-sm hover:bg-gray-50 transition-colors"
                    >
                      {embedCopied ? (
                        <>
                          <Check className="w-3 h-3 mr-1 text-green-600" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3 mr-1" />
                          Copy
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Settings Section */}
        {workspace && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center">
                <Settings className="w-5 h-5 text-orange-600 mr-2" />
                <h2 className="text-xl font-semibold text-gray-900">Settings</h2>
              </div>
              <button
                onClick={handleSaveSettings}
                disabled={isSavingSettings}
                className="flex items-center px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
              >
                {isSavingSettings ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Saving...
                  </>
                ) : (
                  'Save Settings'
                )}
              </button>
            </div>

            <p className="text-gray-600 text-sm">Update your agent's system prompt and chat mode. Changes will apply immediately.</p>
          </div>
        )}
      </div>

      {/* Chat Preview - Right Panel */}
      <div className="w-96 bg-white border-l border-gray-200 flex flex-col">
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center">
            <MessageSquare className="w-5 h-5 text-blue-600 mr-2" />
            <h2 className="text-xl font-semibold text-gray-900">Chat Preview</h2>
          </div>
          <p className="text-gray-600 text-sm mt-1">Test your agent here</p>
        </div>

        <div 
          ref={chatContainerRef}
          className="flex-1 p-4 overflow-y-auto space-y-4"
        >
          {chatHistory.length === 0 ? (
            <div className="text-center py-8">
              <MessageSquare className="w-8 h-8 text-gray-300 mx-auto mb-2" />
              <p className="text-gray-500">Start a conversation to test your agent</p>
              {!workspace && (
                <p className="text-gray-400 text-sm mt-1">Create a workspace first</p>
              )}
            </div>
          ) : (
            chatHistory.map((message, index) => (
              <div
                key={index}
                className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div className={`max-w-[80%] ${
                  message.role === 'user' 
                    ? 'bg-blue-600 text-white' 
                    : 'bg-gray-100 text-gray-900'
                } rounded-lg px-3 py-2`}>
                  <div className="flex items-start">
                    {message.role === 'assistant' && (
                      <Bot className="w-4 h-4 mt-0.5 mr-2 flex-shrink-0" />
                    )}
                    {message.role === 'user' && (
                      <User className="w-4 h-4 mt-0.5 mr-2 flex-shrink-0" />
                    )}
                    <div className="flex-1">
                      <p className="text-sm">{message.content}</p>
                      {message.sources && message.sources.length > 0 && (
                        <div className="mt-2 text-xs opacity-75">
                          <p>Sources: {message.sources.map(s => s.title).join(', ')}</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
          
          {isChatting && (
            <div className="flex justify-start">
              <div className="bg-gray-100 rounded-lg px-3 py-2">
                <div className="flex items-center">
                  <Bot className="w-4 h-4 mr-2" />
                  <Loader2 className="w-4 h-4 animate-spin" />
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="p-4 border-t border-gray-200">
          <div className="flex gap-2">
            <input
              type="text"
              value={currentMessage}
              onChange={(e) => setCurrentMessage(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
              placeholder={workspace ? "Ask your agent..." : "Create workspace first..."}
              disabled={!workspace || isChatting}
              className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-50"
            />
            <button
              onClick={handleSendMessage}
              disabled={!workspace || !currentMessage.trim() || isChatting}
              className="px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
          
          {!workspace && (
            <div className="flex items-center mt-2 text-amber-600">
              <AlertCircle className="w-4 h-4 mr-2" />
              <span className="text-sm">Create a workspace to start chatting</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default App;