'use client'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { 
  Home, Folder, UploadCloud, Download, Search, Trash2, 
  File, FileText, FileImage, FileMusic, FileVideo, Archive,
  Mic, MicOff, CheckCircle2, AlertCircle, X, Eye,
  HardDrive, Database, Star, StarOff,
  Grid3x3, List, ChevronUp, ChevronDown, RefreshCw
} from 'lucide-react'
import Link from 'next/link'
import { useState, useRef, useEffect, useCallback, useMemo } from 'react'

// Type definitions for Speech Recognition
interface SpeechRecognitionEvent extends Event {
  resultIndex: number
  results: SpeechRecognitionResultList
}

interface SpeechRecognitionResultList {
  readonly length: number
  item(index: number): SpeechRecognitionResult
  [index: number]: SpeechRecognitionResult
}

interface SpeechRecognitionResult {
  readonly length: number
  item(index: number): SpeechRecognitionAlternative
  [index: number]: SpeechRecognitionAlternative
  isFinal: boolean
}

interface SpeechRecognitionAlternative {
  transcript: string
  confidence: number
}

interface SpeechRecognitionErrorEvent extends Event {
  error: string
}

interface SpeechRecognitionInstance extends EventTarget {
  continuous: boolean
  interimResults: boolean
  lang: string
  maxAlternatives: number
  start: () => void
  stop: () => void
  onstart: (() => void) | null
  onresult: ((event: SpeechRecognitionEvent) => void) | null
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null
  onend: (() => void) | null
}

interface WindowWithSpeech extends Window {
  webkitSpeechRecognition?: new () => SpeechRecognitionInstance
  SpeechRecognition?: new () => SpeechRecognitionInstance
}

interface FileItem {
  id: string
  name: string
  size: number
  type: string
  category: 'document' | 'image' | 'audio' | 'video' | 'archive' | 'other'
  lastModified: Date
  content?: string
  dataUrl?: string
  favorite: boolean
}

const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes'
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

const getFileIcon = (category: string) => {
  switch (category) {
    case 'document': return <FileText className="w-5 h-5 text-blue-500" />
    case 'image': return <FileImage className="w-5 h-5 text-green-500" />
    case 'audio': return <FileMusic className="w-5 h-5 text-purple-500" />
    case 'video': return <FileVideo className="w-5 h-5 text-red-500" />
    case 'archive': return <Archive className="w-5 h-5 text-yellow-500" />
    default: return <File className="w-5 h-5 text-gray-500" />
  }
}

const getFileCategory = (fileName: string): FileItem['category'] => {
  const ext = fileName.split('.').pop()?.toLowerCase() || ''
  if (['txt', 'pdf', 'doc', 'docx', 'md', 'json', 'xml', 'html', 'css', 'js', 'ts'].includes(ext)) return 'document'
  if (['jpg', 'jpeg', 'png', 'gif', 'svg', 'webp', 'bmp'].includes(ext)) return 'image'
  if (['mp3', 'wav', 'ogg', 'm4a', 'flac'].includes(ext)) return 'audio'
  if (['mp4', 'webm', 'avi', 'mov', 'mkv'].includes(ext)) return 'video'
  if (['zip', 'rar', '7z', 'tar', 'gz'].includes(ext)) return 'archive'
  return 'other'
}

// Sample files for demonstration
const sampleFiles: FileItem[] = [
  {
    id: '1',
    name: 'project_notes.txt',
    size: 12450,
    type: 'text/plain',
    category: 'document',
    lastModified: new Date(2024, 0, 15, 10, 30),
    content: 'Project meeting notes:\n- Discussed new features\n- Set deadlines for Q2\n- Team assignments updated\n- Budget approved for Q3',
    favorite: true
  },
  {
    id: '2',
    name: 'vacation_photo.jpg',
    size: 2458000,
    type: 'image/jpeg',
    category: 'image',
    lastModified: new Date(2024, 1, 20, 14, 15),
    dataUrl: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=400',
    favorite: false
  },
  {
    id: '3',
    name: 'presentation.pdf',
    size: 1024000,
    type: 'application/pdf',
    category: 'document',
    lastModified: new Date(2024, 1, 10, 9, 0),
    favorite: true
  },
  {
    id: '4',
    name: 'background_music.mp3',
    size: 5120000,
    type: 'audio/mpeg',
    category: 'audio',
    lastModified: new Date(2024, 0, 5, 16, 45),
    favorite: false
  },
  {
    id: '5',
    name: 'tutorial_video.mp4',
    size: 15728640,
    type: 'video/mp4',
    category: 'video',
    lastModified: new Date(2024, 1, 25, 11, 20),
    favorite: false
  },
  {
    id: '6',
    name: 'source_code.zip',
    size: 3355443,
    type: 'application/zip',
    category: 'archive',
    lastModified: new Date(2024, 1, 18, 13, 30),
    favorite: false
  },
  {
    id: '7',
    name: 'README.md',
    size: 3456,
    type: 'text/markdown',
    category: 'document',
    lastModified: new Date(2024, 1, 28, 8, 0),
    content: '# Project README\n\n## Installation\nRun `npm install` to install dependencies.\n\n## Usage\nRun `npm start` to start the application.\n\n## Features\n- Voice control support\n- File upload/download\n- Search functionality\n- Favorites system',
    favorite: true
  },
  {
    id: '8',
    name: 'design_system.fig',
    size: 512000,
    type: 'application/figma',
    category: 'other',
    lastModified: new Date(2024, 2, 1, 15, 30),
    favorite: false
  }
]

export default function FilesPage() {
  const [files, setFiles] = useState<FileItem[]>(sampleFiles)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedFiles, setSelectedFiles] = useState<Set<string>>(new Set())
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('list')
  const [sortBy, setSortBy] = useState<'name' | 'size' | 'date'>('date')
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc')
  const [selectedFile, setSelectedFile] = useState<FileItem | null>(null)
  const [previewContent, setPreviewContent] = useState<string | null>(null)
  const [isUploading, setIsUploading] = useState(false)
  const [showSuccess, setShowSuccess] = useState(false)
  const [successMessage, setSuccessMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [isListening, setIsListening] = useState(false)
  const [voiceFeedback, setVoiceFeedback] = useState('')
  
  const fileInputRef = useRef<HTMLInputElement>(null)
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null)

  // Calculate storage usage using useMemo instead of state + effect
  const storageUsed = useMemo(() => {
    return files.reduce((sum, file) => sum + file.size, 0)
  }, [files])

  const showTempSuccess = useCallback((message: string) => {
    setSuccessMessage(message)
    setShowSuccess(true)
    setTimeout(() => setShowSuccess(false), 2000)
  }, [])

  const filteredFiles = files.filter(file =>
    file.name.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const sortedFiles = [...filteredFiles].sort((a, b) => {
    let comparison = 0
    if (sortBy === 'name') comparison = a.name.localeCompare(b.name)
    else if (sortBy === 'size') comparison = a.size - b.size
    else if (sortBy === 'date') comparison = a.lastModified.getTime() - b.lastModified.getTime()
    return sortOrder === 'asc' ? comparison : -comparison
  })

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const uploadedFiles = e.target.files
    if (!uploadedFiles) return

    setIsUploading(true)
    const newFiles: FileItem[] = []

    for (let i = 0; i < uploadedFiles.length; i++) {
      const file = uploadedFiles[i]
      const category = getFileCategory(file.name)
      
      let content: string | undefined
      let dataUrl: string | undefined
      
      if (category === 'document' && file.type === 'text/plain') {
        content = await file.text()
      }
      
      if (category === 'image') {
        dataUrl = URL.createObjectURL(file)
      }

      newFiles.push({
        id: Date.now() + i + Math.random().toString(),
        name: file.name,
        size: file.size,
        type: file.type,
        category,
        lastModified: new Date(),
        content,
        dataUrl,
        favorite: false
      })
    }

    setFiles(prev => [...newFiles, ...prev])
    setIsUploading(false)
    showTempSuccess(`Uploaded ${newFiles.length} file(s)`)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const handleDeleteFile = (id: string) => {
    const file = files.find(f => f.id === id)
    setFiles(prev => prev.filter(f => f.id !== id))
    setSelectedFiles(prev => {
      const newSet = new Set(prev)
      newSet.delete(id)
      return newSet
    })
    if (selectedFile?.id === id) setSelectedFile(null)
    showTempSuccess(`Deleted ${file?.name}`)
  }

  const handleDeleteSelected = useCallback(() => {
    const deletedCount = files.filter(f => selectedFiles.has(f.id)).length
    setFiles(prev => prev.filter(f => !selectedFiles.has(f.id)))
    setSelectedFiles(new Set())
    showTempSuccess(`Deleted ${deletedCount} file(s)`)
  }, [files, selectedFiles, showTempSuccess])

  const handleDownloadFile = (file: FileItem) => {
    const link = document.createElement('a')
    link.download = file.name
    if (file.dataUrl) {
      link.href = file.dataUrl
    } else if (file.content) {
      const blob = new Blob([file.content], { type: file.type })
      link.href = URL.createObjectURL(blob)
    } else {
      const blob = new Blob([`File: ${file.name}\nSize: ${formatFileSize(file.size)}\nType: ${file.type}\nDate: ${file.lastModified.toLocaleDateString()}`], { type: 'text/plain' })
      link.href = URL.createObjectURL(blob)
    }
    link.click()
    showTempSuccess(`Downloaded ${file.name}`)
  }

  const handleDownloadSelected = useCallback(() => {
    const selected = files.filter(f => selectedFiles.has(f.id))
    selected.forEach(file => handleDownloadFile(file))
    showTempSuccess(`Downloaded ${selected.length} file(s)`)
  }, [files, selectedFiles])

  const toggleFavorite = (id: string) => {
    setFiles(prev => prev.map(f => 
      f.id === id ? { ...f, favorite: !f.favorite } : f
    ))
    const file = files.find(f => f.id === id)
    showTempSuccess(file?.favorite ? `Removed ${file?.name} from favorites` : `Added ${file?.name} to favorites`)
  }

  const toggleSelectFile = (id: string) => {
    setSelectedFiles(prev => {
      const newSet = new Set(prev)
      if (newSet.has(id)) newSet.delete(id)
      else newSet.add(id)
      return newSet
    })
  }

  const selectAll = useCallback(() => {
    if (selectedFiles.size === sortedFiles.length && sortedFiles.length > 0) {
      setSelectedFiles(new Set())
      showTempSuccess('Deselected all files')
    } else {
      setSelectedFiles(new Set(sortedFiles.map(f => f.id)))
      showTempSuccess(`Selected ${sortedFiles.length} file(s)`)
    }
  }, [selectedFiles.size, sortedFiles, showTempSuccess])

  const clearSelection = useCallback(() => {
    setSelectedFiles(new Set())
    showTempSuccess('Selection cleared')
  }, [showTempSuccess])

  const previewFile = (file: FileItem) => {
    setSelectedFile(file)
    if (file.content) {
      setPreviewContent(file.content)
    } else if (file.dataUrl && file.category === 'image') {
      setPreviewContent(file.dataUrl)
    } else {
      setPreviewContent(null)
    }
  }

  const refreshFiles = () => {
    setFiles([...sampleFiles])
    setSelectedFiles(new Set())
    setSearchQuery('')
    showTempSuccess('Files refreshed')
  }

  // Voice Recognition
  const startVoiceControl = useCallback(() => {
    const SpeechRecognitionAPI = (window as WindowWithSpeech).webkitSpeechRecognition || 
                                 (window as WindowWithSpeech).SpeechRecognition
    
    if (!SpeechRecognitionAPI) {
      setErrorMessage('Voice control not supported in this browser')
      setTimeout(() => setErrorMessage(''), 3000)
      return
    }

    recognitionRef.current = new SpeechRecognitionAPI()
    recognitionRef.current.continuous = false
    recognitionRef.current.interimResults = true
    recognitionRef.current.lang = 'en-US'

    recognitionRef.current.onstart = () => {
      setIsListening(true)
      setVoiceFeedback('🎤 Listening... Say a command')
      setTimeout(() => setVoiceFeedback(''), 2000)
    }

    recognitionRef.current.onresult = (event: SpeechRecognitionEvent) => {
      let finalTranscript = ''
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          finalTranscript += event.results[i][0].transcript
        }
      }
      
      if (finalTranscript) {
        const command = finalTranscript.toLowerCase().trim()
        setVoiceFeedback(`🗣️ "${finalTranscript}"`)
        setTimeout(() => setVoiceFeedback(''), 2000)

        if (command.includes('upload') || command.includes('add file') || command.includes('upload file')) {
          fileInputRef.current?.click()
          showTempSuccess('Opening file upload dialog')
        }
        else if (command.includes('delete selected') || command.includes('remove selected')) {
          if (selectedFiles.size > 0) handleDeleteSelected()
          else showTempSuccess('No files selected to delete')
        }
        else if (command.includes('delete all')) {
          if (files.length > 0 && confirm('Delete all files? This action cannot be undone.')) {
            setFiles([])
            setSelectedFiles(new Set())
            showTempSuccess('All files deleted')
          }
        }
        else if (command.includes('select all')) {
          selectAll()
        }
        else if (command.includes('clear selection') || command.includes('deselect all')) {
          clearSelection()
        }
        else if (command.includes('download selected')) {
          if (selectedFiles.size > 0) handleDownloadSelected()
          else showTempSuccess('No files selected to download')
        }
        else if (command.includes('search') || command.includes('find')) {
          const searchTerm = command.replace(/search|find/gi, '').trim()
          if (searchTerm) {
            setSearchQuery(searchTerm)
            showTempSuccess(`Searching for: ${searchTerm}`)
          } else {
            showTempSuccess('Say "search" followed by your search term')
          }
        }
        else if (command.includes('clear search')) {
          setSearchQuery('')
          showTempSuccess('Search cleared')
        }
        else if (command.includes('sort by name')) {
          setSortBy('name')
          setSortOrder('asc')
          showTempSuccess('Sorted by name')
        }
        else if (command.includes('sort by size')) {
          setSortBy('size')
          setSortOrder('desc')
          showTempSuccess('Sorted by size (largest first)')
        }
        else if (command.includes('sort by date')) {
          setSortBy('date')
          setSortOrder('desc')
          showTempSuccess('Sorted by date (newest first)')
        }
        else if (command.includes('grid view')) {
          setViewMode('grid')
          showTempSuccess('Grid view enabled')
        }
        else if (command.includes('list view')) {
          setViewMode('list')
          showTempSuccess('List view enabled')
        }
        else if (command.includes('storage') || command.includes('usage') || command.includes('storage usage')) {
          const totalMB = 100
          const percent = (storageUsed / (totalMB * 1024 * 1024)) * 100
          showTempSuccess(`Storage: ${formatFileSize(storageUsed)} used (${percent.toFixed(1)}% of ${totalMB} MB)`)
        }
        else if (command.includes('refresh') || command.includes('reload')) {
          refreshFiles()
        }
        else if (command.includes('show favorites') || command.includes('favorites')) {
          setSearchQuery('')
          const favoriteFiles = files.filter(f => f.favorite)
          showTempSuccess(`${favoriteFiles.length} favorite file(s)`)
          setSortBy('name')
        }
        else if (command.includes('help')) {
          setVoiceFeedback('📁 Voice Commands: Upload file, Delete selected, Select all, Clear selection, Download selected, Search [term], Clear search, Sort by name/size/date, Grid view, List view, Storage usage, Refresh, Show favorites, Delete all, Help')
          setTimeout(() => setVoiceFeedback(''), 6000)
        }
        else {
          showTempSuccess(`Command: "${finalTranscript}"`)
        }
      }
    }

    recognitionRef.current.onerror = (event: SpeechRecognitionErrorEvent) => {
      setIsListening(false)
      if (event.error === 'not-allowed') {
        setErrorMessage('Microphone access denied. Please allow microphone access.')
        setTimeout(() => setErrorMessage(''), 3000)
      } else {
        setErrorMessage('Voice recognition error. Please try again.')
        setTimeout(() => setErrorMessage(''), 3000)
      }
    }

    recognitionRef.current.onend = () => {
      setIsListening(false)
    }

    try {
      recognitionRef.current.start()
    } catch {
      setErrorMessage('Could not start voice recognition')
      setTimeout(() => setErrorMessage(''), 2000)
    }
  }, [files, selectedFiles.size, storageUsed, showTempSuccess, handleDeleteSelected, handleDownloadSelected, selectAll, clearSelection, refreshFiles])

  const stopVoiceControl = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.stop()
      recognitionRef.current = null
    }
    setIsListening(false)
    setVoiceFeedback('')
  }, [])

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop()
        } catch {}
      }
    }
  }, [])

  const totalStorageMB = 100
  const usedPercentage = (storageUsed / (totalStorageMB * 1024 * 1024)) * 100

  return (
    <main className="min-h-screen bg-gray-50">
      {/* Notifications */}
      {showSuccess && (
        <div className="fixed top-20 left-1/2 transform -translate-x-1/2 z-50 animate-in fade-in slide-in-from-top-2 duration-300">
          <div className="bg-green-600 text-white px-4 py-2 rounded-full shadow-lg flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            {successMessage}
          </div>
        </div>
      )}

      {errorMessage && (
        <div className="fixed top-20 left-1/2 transform -translate-x-1/2 z-50 animate-in fade-in slide-in-from-top-2 duration-300">
          <div className="bg-red-600 text-white px-4 py-2 rounded-full shadow-lg flex items-center gap-2">
            <AlertCircle className="w-4 h-4" />
            {errorMessage}
          </div>
        </div>
      )}

      {voiceFeedback && (
        <div className="fixed top-24 left-1/2 transform -translate-x-1/2 z-50 animate-in fade-in slide-in-from-top-2 duration-300">
          <div className="bg-blue-600 text-white px-4 py-2 rounded-full shadow-lg flex items-center gap-2 text-sm">
            {voiceFeedback}
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Header */}
        <header className="mb-8 rounded-2xl border border-gray-200 bg-white shadow-sm p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-gradient-to-br from-cyan-500 to-blue-500 rounded-xl">
                <Folder className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-bold bg-gradient-to-r from-cyan-600 to-blue-600 bg-clip-text text-transparent">
                  File Manager
                </h1>
                <p className="text-sm text-gray-500 mt-1">Manage your files with voice commands</p>
              </div>
            </div>
            <div className="flex gap-2">
              <Button
                variant={isListening ? "destructive" : "default"}
                onClick={isListening ? stopVoiceControl : startVoiceControl}
                className={isListening ? "animate-pulse bg-red-600 hover:bg-red-700" : "bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-700 hover:to-blue-700"}
              >
                {isListening ? <MicOff className="w-4 h-4 mr-2" /> : <Mic className="w-4 h-4 mr-2" />}
                {isListening ? 'Stop Voice' : 'Voice Control'}
              </Button>
              <Button variant="outline" onClick={refreshFiles}>
                <RefreshCw className="w-4 h-4 mr-2" />
                Refresh
              </Button>
              <Link href="/">
                <Button variant="ghost" size="sm">
                  <Home className="w-4 h-4 mr-2" /> Home
                </Button>
              </Link>
            </div>
          </div>

          {/* Search and Actions */}
          <div className="grid gap-4 mt-6 sm:grid-cols-2 lg:grid-cols-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input
                placeholder="Search files..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 bg-gray-50 border-gray-200"
                id="search-files"
              />
            </div>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileUpload}
              multiple
              className="hidden"
              id="file-upload"
              aria-label="Upload files"
            />
            <Button onClick={() => fileInputRef.current?.click()} disabled={isUploading} className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700">
              <UploadCloud className="w-4 h-4 mr-2" />
              {isUploading ? 'Uploading...' : 'Upload Files'}
            </Button>
            {selectedFiles.size > 0 && (
              <>
                <Button variant="outline" onClick={handleDownloadSelected}>
                  <Download className="w-4 h-4 mr-2" />
                  Download ({selectedFiles.size})
                </Button>
                <Button variant="destructive" onClick={handleDeleteSelected}>
                  <Trash2 className="w-4 h-4 mr-2" />
                  Delete ({selectedFiles.size})
                </Button>
              </>
            )}
          </div>

          {/* Storage Bar */}
          <div className="mt-6">
            <div className="flex justify-between text-sm text-gray-600 mb-2">
              <span className="flex items-center gap-2">
                <HardDrive className="w-4 h-4" />
                Storage Usage
              </span>
              <span>{formatFileSize(storageUsed)} / {totalStorageMB} MB</span>
            </div>
            <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-cyan-500 to-blue-500 rounded-full transition-all duration-300"
                style={{ width: `${Math.min(usedPercentage, 100)}%` }}
              />
            </div>
          </div>

          {/* View Controls */}
          <div className="flex justify-between items-center mt-6">
            <div className="flex gap-2">
              <Button
                variant={viewMode === 'list' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setViewMode('list')}
                className={viewMode === 'list' ? 'bg-gradient-to-r from-cyan-600 to-blue-600' : ''}
              >
                <List className="w-4 h-4 mr-1" /> List
              </Button>
              <Button
                variant={viewMode === 'grid' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setViewMode('grid')}
                className={viewMode === 'grid' ? 'bg-gradient-to-r from-cyan-600 to-blue-600' : ''}
              >
                <Grid3x3 className="w-4 h-4 mr-1" /> Grid
              </Button>
              {selectedFiles.size > 0 && (
                <Button variant="outline" size="sm" onClick={clearSelection}>
                  Clear Selection ({selectedFiles.size})
                </Button>
              )}
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
              >
                {sortOrder === 'asc' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSortBy('name')}
                className={sortBy === 'name' ? 'bg-gray-100 border-gray-300' : ''}
              >
                Name
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSortBy('size')}
                className={sortBy === 'size' ? 'bg-gray-100 border-gray-300' : ''}
              >
                Size
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSortBy('date')}
                className={sortBy === 'date' ? 'bg-gray-100 border-gray-300' : ''}
              >
                Date
              </Button>
            </div>
          </div>
        </header>

        {/* Files Grid/List */}
        <div className={viewMode === 'grid' 
          ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4' 
          : 'space-y-2'
        }>
          {sortedFiles.length === 0 ? (
            <div className="col-span-full text-center py-12 bg-white rounded-2xl border border-gray-200">
              <Folder className="w-16 h-16 mx-auto text-gray-400 mb-4" />
              <p className="text-gray-500">No files found</p>
              <p className="text-sm text-gray-400 mt-2">Upload files or use voice commands</p>
              <Button onClick={() => fileInputRef.current?.click()} className="mt-4 bg-gradient-to-r from-cyan-600 to-blue-600">
                <UploadCloud className="w-4 h-4 mr-2" />
                Upload Files
              </Button>
            </div>
          ) : (
            sortedFiles.map((file) => (
              <div
                key={file.id}
                className={`group relative rounded-lg border transition-all cursor-pointer ${
                  selectedFiles.has(file.id)
                    ? 'border-cyan-500 bg-cyan-50'
                    : 'border-gray-200 bg-white hover:shadow-md hover:border-gray-300'
                } ${viewMode === 'grid' ? 'p-4' : 'p-3'}`}
                onClick={() => toggleSelectFile(file.id)}
              >
                <div className={`flex ${viewMode === 'grid' ? 'flex-col items-center text-center' : 'items-center gap-4'}`}>
                  {/* Checkbox */}
                  <div className={`${viewMode === 'grid' ? 'absolute top-2 left-2' : 'flex-shrink-0'}`}>
                    <div className={`w-5 h-5 rounded border-2 flex items-center justify-center ${
                      selectedFiles.has(file.id) ? 'bg-cyan-500 border-cyan-500' : 'border-gray-300'
                    }`}>
                      {selectedFiles.has(file.id) && <div className="w-2 h-2 bg-white rounded-sm" />}
                    </div>
                  </div>

                  {/* Icon */}
                  <div className={`${viewMode === 'grid' ? 'mb-3 mt-2' : 'flex-shrink-0'}`}>
                    {getFileIcon(file.category)}
                  </div>

                  {/* Info */}
                  <div className={`flex-1 min-w-0 ${viewMode === 'grid' ? 'w-full' : ''}`}>
                    <p className="font-medium text-sm text-gray-800 truncate">{file.name}</p>
                    <div className="flex items-center gap-2 text-xs text-gray-500 mt-1">
                      <span>{formatFileSize(file.size)}</span>
                      <span>•</span>
                      <span>{file.lastModified.toLocaleDateString()}</span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className={`flex gap-1 ${viewMode === 'grid' ? 'mt-3 w-full justify-center' : 'flex-shrink-0'}`}>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={(e) => { e.stopPropagation(); previewFile(file); }}
                    >
                      <Eye className="w-4 h-4 text-gray-600" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={(e) => { e.stopPropagation(); handleDownloadFile(file); }}
                    >
                      <Download className="w-4 h-4 text-gray-600" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={(e) => { e.stopPropagation(); toggleFavorite(file.id); }}
                    >
                      {file.favorite ? <Star className="w-4 h-4 fill-yellow-500 text-yellow-500" /> : <StarOff className="w-4 h-4 text-gray-600" />}
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={(e) => { e.stopPropagation(); handleDeleteFile(file.id); }}
                    >
                      <Trash2 className="w-4 h-4 text-red-500" />
                    </Button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* File Preview Modal */}
        {selectedFile && (
          <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4" onClick={() => setSelectedFile(null)}>
            <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[80vh] overflow-hidden shadow-2xl" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between p-4 border-b border-gray-200">
                <div className="flex items-center gap-2">
                  {getFileIcon(selectedFile.category)}
                  <h3 className="font-semibold text-gray-800">{selectedFile.name}</h3>
                </div>
                <Button variant="ghost" size="icon" onClick={() => setSelectedFile(null)}>
                  <X className="w-4 h-4" />
                </Button>
              </div>
              <div className="p-4 overflow-y-auto max-h-[60vh]">
                {selectedFile.category === 'image' && selectedFile.dataUrl ? (
                  <img src={selectedFile.dataUrl} alt={selectedFile.name} className="max-w-full rounded-lg" />
                ) : previewContent ? (
                  <pre className="text-sm text-gray-700 whitespace-pre-wrap font-mono bg-gray-50 p-4 rounded-lg border border-gray-200">
                    {previewContent}
                  </pre>
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    <File className="w-12 h-12 mx-auto mb-3 text-gray-400" />
                    <p>Preview not available for this file type</p>
                    <Button className="mt-4 bg-gradient-to-r from-cyan-600 to-blue-600" onClick={() => handleDownloadFile(selectedFile)}>
                      <Download className="w-4 h-4 mr-2" />
                      Download to view
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Stats Card */}
        <Card className="mt-6 border-gray-200 bg-white shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-gray-800">
              <Database className="w-5 h-5 text-cyan-600" />
              File Statistics
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center p-3 bg-gray-50 rounded-lg">
                <p className="text-2xl font-bold text-gray-800">{files.length}</p>
                <p className="text-xs text-gray-500">Total Files</p>
              </div>
              <div className="text-center p-3 bg-gray-50 rounded-lg">
                <p className="text-2xl font-bold text-gray-800">{formatFileSize(storageUsed)}</p>
                <p className="text-xs text-gray-500">Storage Used</p>
              </div>
              <div className="text-center p-3 bg-gray-50 rounded-lg">
                <p className="text-2xl font-bold text-gray-800">{files.filter(f => f.favorite).length}</p>
                <p className="text-xs text-gray-500">Favorites</p>
              </div>
              <div className="text-center p-3 bg-gray-50 rounded-lg">
                <p className="text-2xl font-bold text-gray-800">{selectedFiles.size}</p>
                <p className="text-xs text-gray-500">Selected</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Voice Commands Help */}
        <Card className="mt-6 border-gray-200 bg-white shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-gray-800">
              <Mic className="w-5 h-5 text-cyan-600" />
              Voice Commands for File Manager
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              {[
                'Upload file', 'Delete selected', 'Select all', 'Clear selection',
                'Download selected', 'Search [term]', 'Clear search', 'Sort by name',
                'Sort by size', 'Sort by date', 'Grid view', 'List view',
                'Storage usage', 'Refresh', 'Show favorites', 'Delete all', 'Help'
              ].map((cmd) => (
                <div key={cmd} className="px-3 py-2 bg-gray-100 rounded-lg text-sm text-gray-700 text-center hover:bg-gray-200 transition-colors">
                  “{cmd}”
                </div>
              ))}
            </div>
            <p className="text-xs text-gray-500 text-center mt-4">
              🎤 Click Voice Control and speak naturally. Say &quot;Help&quot; for all commands.
            </p>
          </CardContent>
        </Card>
      </div>
    </main>
  )
}