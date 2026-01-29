import { useState, useRef, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Send,
  Paperclip,
  FileText,
  File,
  Folder,
  Image as ImageIcon,
  Loader2,
  Trash2,
  FolderInput,
  AlertCircle,
  CheckCircle,
  Upload,
} from 'lucide-react'
import { callAIAgent } from '@/utils/aiAgent'
import { cn } from '@/lib/utils'

// Agent ID from workflow.json
const AGENT_ID = '697b4e59814f1038c0988834'

// TypeScript interfaces from actual test response
interface FileItem {
  name: string
  size?: string
  modified?: string
  type?: 'file' | 'folder'
  path?: string
}

interface FolderItem {
  name: string
  path?: string
}

interface ResponseDetails {
  files: FileItem[]
  folders: FolderItem[]
  message: string
}

interface AgentResult {
  action_performed: string
  details: ResponseDetails
  summary: string
}

interface AgentResponse {
  status: 'success' | 'error'
  result: AgentResult
  metadata?: {
    agent_name?: string
    timestamp?: string
  }
}

interface Message {
  id: string
  role: 'user' | 'agent'
  content: string
  timestamp: Date
  response?: AgentResponse
}

// Get file icon based on name/extension
function getFileIcon(fileName: string, isFolder?: boolean) {
  if (isFolder) return Folder

  const ext = fileName.toLowerCase().split('.').pop()
  if (!ext) return File

  if (['jpg', 'jpeg', 'png', 'gif', 'svg', 'webp'].includes(ext)) return ImageIcon
  if (['pdf'].includes(ext)) return FileText
  return File
}

// Format file size
function formatSize(size?: string) {
  if (!size) return 'Unknown size'
  return size
}

// Format date
function formatDate(date?: string) {
  if (!date) return 'Unknown date'
  try {
    return new Date(date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    })
  } catch {
    return date
  }
}

// File Card Component
function FileCard({
  file,
  onDelete,
  onMove
}: {
  file: FileItem
  onDelete: (file: FileItem) => void
  onMove: (file: FileItem) => void
}) {
  const Icon = getFileIcon(file.name, file.type === 'folder')

  return (
    <Card className="mb-2">
      <CardContent className="p-3">
        <div className="flex items-center gap-3">
          <Icon className="h-5 w-5 text-blue-600 flex-shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="font-medium text-sm truncate text-gray-900">{file.name}</p>
            <p className="text-xs text-gray-500">
              {formatSize(file.size)} • {formatDate(file.modified)}
            </p>
          </div>
          <div className="flex gap-1 flex-shrink-0">
            <Button
              size="sm"
              variant="ghost"
              className="h-8 w-8 p-0"
              onClick={() => onMove(file)}
            >
              <FolderInput className="h-4 w-4" />
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="h-8 w-8 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
              onClick={() => onDelete(file)}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// Message Bubble Component
function MessageBubble({ message }: { message: Message }) {
  const isUser = message.role === 'user'

  return (
    <div className={cn('flex mb-4', isUser ? 'justify-end' : 'justify-start')}>
      <div className={cn('max-w-[80%]', isUser ? 'order-2' : 'order-1')}>
        <div
          className={cn(
            'rounded-lg px-4 py-2 text-sm',
            isUser
              ? 'bg-blue-600 text-white'
              : 'bg-gray-100 text-gray-900'
          )}
        >
          {message.content}
        </div>

        {/* Agent Response Details */}
        {!isUser && message.response && (
          <div className="mt-2 space-y-2">
            {/* Status Badge */}
            <div className="flex items-center gap-2">
              {message.response.status === 'success' ? (
                <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                  <CheckCircle className="h-3 w-3 mr-1" />
                  Success
                </Badge>
              ) : (
                <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200">
                  <AlertCircle className="h-3 w-3 mr-1" />
                  Error
                </Badge>
              )}
              <span className="text-xs text-gray-500">
                {message.response.result.action_performed}
              </span>
            </div>

            {/* Summary */}
            {message.response.result.summary && (
              <p className="text-xs text-gray-600 italic">
                {message.response.result.summary}
              </p>
            )}

            {/* Error Message */}
            {message.response.status === 'error' && message.response.result.details.message && (
              <Card className="bg-red-50 border-red-200">
                <CardContent className="p-3">
                  <p className="text-xs text-red-700">
                    {message.response.result.details.message}
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        )}

        <p className="text-xs text-gray-400 mt-1">
          {message.timestamp.toLocaleTimeString('en-US', {
            hour: 'numeric',
            minute: '2-digit'
          })}
        </p>
      </div>
    </div>
  )
}

// Suggested Commands Component
function SuggestedCommands({ onSelect }: { onSelect: (cmd: string) => void }) {
  const suggestions = [
    'List my recent files',
    'Search for invoices',
    'Show me all PDF files',
    'Create a new folder',
    'What files are in my Documents folder?'
  ]

  return (
    <div className="p-6 text-center space-y-4">
      <div>
        <h3 className="text-lg font-semibold text-gray-900 mb-2">
          Welcome to Dropbox Assistant
        </h3>
        <p className="text-sm text-gray-600">
          Ask me anything about your Dropbox files and folders
        </p>
      </div>

      <div className="space-y-2">
        <p className="text-xs text-gray-500 uppercase tracking-wide font-medium">
          Try these commands:
        </p>
        <div className="flex flex-wrap gap-2 justify-center">
          {suggestions.map((cmd, i) => (
            <Button
              key={i}
              variant="outline"
              size="sm"
              onClick={() => onSelect(cmd)}
              className="text-xs"
            >
              {cmd}
            </Button>
          ))}
        </div>
      </div>
    </div>
  )
}

// Main Home Component
export default function Home() {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [showUpload, setShowUpload] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<FileItem | null>(null)
  const [moveTarget, setMoveTarget] = useState<FileItem | null>(null)
  const scrollRef = useRef<HTMLDivElement>(null)

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages, loading])

  const sendMessage = async (text: string) => {
    if (!text.trim() || loading) return

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: text,
      timestamp: new Date()
    }

    setMessages(prev => [...prev, userMessage])
    setInput('')
    setLoading(true)

    try {
      const result = await callAIAgent(text, AGENT_ID)

      const agentMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'agent',
        content: result.response?.result?.summary ||
                 result.response?.result?.details?.message ||
                 'I processed your request.',
        timestamp: new Date(),
        response: result.response as AgentResponse
      }

      setMessages(prev => [...prev, agentMessage])
    } catch (error) {
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'agent',
        content: 'Sorry, I encountered an error processing your request.',
        timestamp: new Date()
      }
      setMessages(prev => [...prev, errorMessage])
    } finally {
      setLoading(false)
    }
  }

  const handleSend = () => {
    sendMessage(input)
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const handleSuggestedCommand = (cmd: string) => {
    sendMessage(cmd)
  }

  const handleDeleteFile = (file: FileItem) => {
    setDeleteTarget(file)
  }

  const confirmDelete = async () => {
    if (!deleteTarget) return

    const deleteCommand = `Delete the file "${deleteTarget.name}"`
    setDeleteTarget(null)
    await sendMessage(deleteCommand)
  }

  const handleMoveFile = (file: FileItem) => {
    setMoveTarget(file)
  }

  const confirmMove = async (destination: string) => {
    if (!moveTarget || !destination) return

    const moveCommand = `Move "${moveTarget.name}" to "${destination}"`
    setMoveTarget(null)
    await sendMessage(moveCommand)
  }

  // Get all files from messages to display
  const allFiles: FileItem[] = messages
    .filter(m => m.response?.status === 'success')
    .flatMap(m => m.response?.result?.details?.files || [])
    .slice(-10) // Show last 10 files

  return (
    <div className="h-screen flex flex-col bg-white">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
              <Folder className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-semibold text-gray-900">
                Dropbox Assistant
              </h1>
              <p className="text-xs text-gray-500">AI-powered file management</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
              <div className="w-2 h-2 bg-green-500 rounded-full mr-2" />
              Connected
            </Badge>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Chat Area */}
        <div className="flex-1 flex flex-col">
          {/* Messages */}
          <ScrollArea className="flex-1 px-6">
            <div ref={scrollRef} className="py-6">
              {messages.length === 0 ? (
                <SuggestedCommands onSelect={handleSuggestedCommand} />
              ) : (
                <>
                  {messages.map(msg => (
                    <MessageBubble key={msg.id} message={msg} />
                  ))}

                  {/* Typing Indicator */}
                  {loading && (
                    <div className="flex justify-start mb-4">
                      <div className="bg-gray-100 rounded-lg px-4 py-3">
                        <div className="flex items-center gap-2">
                          <Loader2 className="h-4 w-4 animate-spin text-gray-600" />
                          <span className="text-sm text-gray-600">Thinking...</span>
                        </div>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </ScrollArea>

          {/* Upload Dropzone (Expandable) */}
          {showUpload && (
            <div className="px-6 py-4 bg-gray-50 border-t border-gray-200">
              <Card className="border-2 border-dashed border-gray-300 bg-white">
                <CardContent className="p-6 text-center">
                  <Upload className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                  <p className="text-sm text-gray-600 mb-1">
                    Drag and drop files here or click to browse
                  </p>
                  <p className="text-xs text-gray-500 mb-3">
                    Files will be uploaded to your Dropbox
                  </p>
                  <div className="flex gap-2 justify-center">
                    <Input
                      type="text"
                      placeholder="Destination path (e.g., /Documents)"
                      className="max-w-xs"
                    />
                    <Button size="sm" variant="outline" onClick={() => setShowUpload(false)}>
                      Cancel
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Input Bar */}
          <div className="px-6 py-4 bg-white border-t border-gray-200">
            <div className="flex gap-2">
              <Button
                size="icon"
                variant="outline"
                onClick={() => setShowUpload(!showUpload)}
                className="flex-shrink-0"
              >
                <Paperclip className="h-4 w-4" />
              </Button>

              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Ask me anything about your Dropbox..."
                disabled={loading}
                className="flex-1"
              />

              <Button
                onClick={handleSend}
                disabled={loading || !input.trim()}
                className="flex-shrink-0 bg-blue-600 hover:bg-blue-700"
              >
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>

        {/* Sidebar - Recent Files */}
        {allFiles.length > 0 && (
          <>
            <Separator orientation="vertical" />
            <div className="w-80 flex flex-col bg-gray-50">
              <div className="px-4 py-4 border-b border-gray-200">
                <h2 className="font-semibold text-gray-900">Recent Files</h2>
                <p className="text-xs text-gray-500 mt-1">
                  {allFiles.length} file{allFiles.length !== 1 ? 's' : ''} shown
                </p>
              </div>

              <ScrollArea className="flex-1 px-4 py-4">
                {allFiles.map((file, i) => (
                  <FileCard
                    key={i}
                    file={file}
                    onDelete={handleDeleteFile}
                    onMove={handleMoveFile}
                  />
                ))}
              </ScrollArea>
            </div>
          </>
        )}
      </div>

      {/* Delete Confirmation Dialog */}
      <Dialog open={!!deleteTarget} onOpenChange={() => setDeleteTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete File</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete "{deleteTarget?.name}"? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={confirmDelete}
              className="bg-red-600 hover:bg-red-700"
            >
              <Trash2 className="h-4 w-4 mr-2" />
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Move File Dialog */}
      <Dialog open={!!moveTarget} onOpenChange={() => setMoveTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Move File</DialogTitle>
            <DialogDescription>
              Where would you like to move "{moveTarget?.name}"?
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <Input
              id="destination"
              placeholder="Destination path (e.g., /Documents/Archive)"
              onKeyPress={(e) => {
                if (e.key === 'Enter') {
                  const input = e.currentTarget as HTMLInputElement
                  confirmMove(input.value)
                }
              }}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setMoveTarget(null)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                const input = document.getElementById('destination') as HTMLInputElement
                confirmMove(input.value)
              }}
              className="bg-blue-600 hover:bg-blue-700"
            >
              <FolderInput className="h-4 w-4 mr-2" />
              Move
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
