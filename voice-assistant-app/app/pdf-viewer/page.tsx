'use client'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { 
  Home, FileText, Download, Printer, ZoomIn, ZoomOut,
  ChevronLeft, ChevronRight, Search, X, BookOpen,
  Moon, Sun, Star, Upload, Trash2, Share2, Bookmark, BookmarkCheck,
  Grid, List, Mic, MicOff, AlertCircle, CheckCircle2,
  Loader2, Maximize, Minimize
} from 'lucide-react'
import Link from 'next/link'
import { useState, useRef, useEffect, useCallback } from 'react'
import dynamic from 'next/dynamic'
import { pdfjs } from 'react-pdf'

// Dynamically import PDF components with no SSR
const PDFDocument = dynamic(
  () => import('react-pdf').then((mod) => mod.Document),
  { ssr: false }
)

const PDFPage = dynamic(
  () => import('react-pdf').then((mod) => mod.Page),
  { ssr: false }
)

// Type definitions for Speech Recognition
interface SpeechRecognitionEvent extends Event {
  resultIndex: number
  results: SpeechRecognitionResultList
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
  onstart: ((this: SpeechRecognitionInstance, ev: Event) => void) | null
  onresult: ((this: SpeechRecognitionInstance, ev: SpeechRecognitionEvent) => void) | null
  onerror: ((this: SpeechRecognitionInstance, ev: SpeechRecognitionErrorEvent) => void) | null
  onend: ((this: SpeechRecognitionInstance, ev: Event) => void) | null
}

interface WindowWithSpeech extends Window {
  webkitSpeechRecognition?: new () => SpeechRecognitionInstance
  SpeechRecognition?: new () => SpeechRecognitionInstance
}

interface PDFFile {
  id: string
  name: string
  url: string
  size: string
  pages: number
  lastOpened: Date
  favorite: boolean
  category: string
  file?: File
}

const categories = ['All', 'Documentation', 'Technical', 'Notes', 'Presentations', 'Research', 'Uploads']

const defaultPDFs: PDFFile[] = [
  {
    id: 'sample1',
    name: 'Sample Document.pdf',
    url: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    size: '45 KB',
    pages: 1,
    lastOpened: new Date(),
    favorite: false,
    category: 'Documentation',
  },
  {
    id: 'sample2',
    name: 'Technical Guide.pdf',
    url: 'https://www.africau.edu/images/default/sample.pdf',
    size: '125 KB',
    pages: 5,
    lastOpened: new Date(),
    favorite: false,
    category: 'Technical',
  },
]

export default function PDFViewerPage() {
  const [pdfFiles, setPdfFiles] = useState<PDFFile[]>(() => {
    if (typeof window === 'undefined') return defaultPDFs
    try {
      const saved = localStorage.getItem('pdf_files')
      if (saved) {
        const parsed = JSON.parse(saved) as unknown
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map((pdf) => ({
            ...(pdf as PDFFile),
            lastOpened: new Date((pdf as PDFFile).lastOpened),
          }))
        }
      }
    } catch (e) {
      console.error('Failed to load saved PDFs:', e)
    }
    return defaultPDFs
  })
  const [selectedPDF, setSelectedPDF] = useState<PDFFile | null>(null)
  const [currentPage, setCurrentPage] = useState(1)
  const [numPages, setNumPages] = useState<number | null>(null)
  const [zoom, setZoom] = useState(1)
  const [searchQuery, setSearchQuery] = useState('')
  const [showSearch, setShowSearch] = useState(false)
  const [searchText, setSearchText] = useState('')
  const [isDarkMode, setIsDarkMode] = useState(false)
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false)
  const [selectedCategory, setSelectedCategory] = useState('All')
  const [isListening, setIsListening] = useState(false)
  const [transcript, setTranscript] = useState('')
  const [voiceFeedback, setVoiceFeedback] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [showSuccess, setShowSuccess] = useState(false)
  const [successMessage, setSuccessMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [pdfError, setPdfError] = useState(false)
  const [isClient, setIsClient] = useState(false)
  
  const pdfContainerRef = useRef<HTMLDivElement>(null)
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const searchInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setIsClient(true)
    // Import CSS only on client
    import('react-pdf/dist/Page/AnnotationLayer.css')
    import('react-pdf/dist/Page/TextLayer.css')
    
    // Set PDF.js worker
    pdfjs.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.js`
  }, [])

  // Save PDFs to localStorage
  useEffect(() => {
    if (isClient && pdfFiles.length > 0) {
      localStorage.setItem('pdf_files', JSON.stringify(pdfFiles))
    }
  }, [pdfFiles, isClient])

  // Show temporary success message
  const showTempSuccess = useCallback((message: string) => {
    setSuccessMessage(message)
    setShowSuccess(true)
    setTimeout(() => setShowSuccess(false), 2000)
  }, [])

  // Filter PDFs
  const filteredPDFs = pdfFiles.filter(pdf => {
    const matchesSearch = pdf.name.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesCategory = selectedCategory === 'All' || pdf.category === selectedCategory
    const matchesFavorites = !showFavoritesOnly || pdf.favorite
    return matchesSearch && matchesCategory && matchesFavorites
  })

  const onDocumentLoadSuccess = useCallback(({ numPages }: { numPages: number }) => {
    setNumPages(numPages)
    setIsLoading(false)
    setPdfError(false)
    showTempSuccess(`Loaded ${numPages} pages`)
  }, [showTempSuccess])

  const onDocumentLoadError = useCallback((error: Error) => {
    console.error('PDF load error:', error)
    setIsLoading(false)
    setPdfError(true)
    setErrorMessage('Failed to load PDF. The file may be corrupted or invalid.')
    setTimeout(() => setErrorMessage(''), 5000)
  }, [])

  const loadPDF = useCallback((pdf: PDFFile) => {
    setIsLoading(true)
    setSelectedPDF(pdf)
    setCurrentPage(1)
    setNumPages(null)
    setPdfError(false)
    setZoom(1)
    setShowSearch(false)
    setSearchText('')
    
    // Update last opened
    setPdfFiles(prev => prev.map(p => 
      p.id === pdf.id ? { ...p, lastOpened: new Date() } : p
    ))
    
    showTempSuccess(`Opening: ${pdf.name}`)
  }, [showTempSuccess])

  const closePDF = useCallback(() => {
    setSelectedPDF(null)
    setCurrentPage(1)
    setNumPages(null)
    setShowSearch(false)
    setSearchText('')
    setPdfError(false)
    setIsLoading(false)
  }, [])

  const nextPage = useCallback(() => {
    if (numPages && currentPage < numPages) {
      setCurrentPage(prev => prev + 1)
    }
  }, [numPages, currentPage])

  const prevPage = useCallback(() => {
    if (currentPage > 1) {
      setCurrentPage(prev => prev - 1)
    }
  }, [currentPage])

  const zoomIn = useCallback(() => {
    setZoom(prev => Math.min(prev + 0.25, 3))
  }, [])

  const zoomOut = useCallback(() => {
    setZoom(prev => Math.max(prev - 0.25, 0.5))
  }, [])

  const downloadPDF = useCallback(async (pdf: PDFFile) => {
    try {
      let blob: Blob
      
      if (pdf.file) {
        blob = pdf.file
      } else if (pdf.url && pdf.url.startsWith('http')) {
        const response = await fetch(pdf.url)
        blob = await response.blob()
      } else if (pdf.url && pdf.url.startsWith('blob:')) {
        const response = await fetch(pdf.url)
        blob = await response.blob()
      } else {
        return
      }
      
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = pdf.name
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
      showTempSuccess(`Downloaded: ${pdf.name}`)
    } catch (error) {
      console.error('Download error:', error)
      setErrorMessage('Failed to download PDF')
      setTimeout(() => setErrorMessage(''), 3000)
    }
  }, [showTempSuccess])

  const toggleFavorite = useCallback((id: string) => {
    setPdfFiles(prev => prev.map(pdf =>
      pdf.id === id ? { ...pdf, favorite: !pdf.favorite } : pdf
    ))
    const pdf = pdfFiles.find(p => p.id === id)
    showTempSuccess(pdf?.favorite ? `Removed from favorites` : `Added to favorites`)
  }, [pdfFiles, showTempSuccess])

  const deletePDF = useCallback((id: string) => {
    if (confirm('Delete this PDF?')) {
      const pdf = pdfFiles.find(p => p.id === id)
      setPdfFiles(prev => prev.filter(p => p.id !== id))
      if (selectedPDF?.id === id) {
        closePDF()
      }
      if (pdf?.url && pdf.url.startsWith('blob:')) {
        URL.revokeObjectURL(pdf.url)
      }
      showTempSuccess(`Deleted: ${pdf?.name}`)
    }
  }, [pdfFiles, selectedPDF, closePDF, showTempSuccess])

  const handleFileUpload = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files
    if (files) {
      const validFiles = Array.from(files).filter(file => file.type === 'application/pdf')
      const invalidFiles = Array.from(files).filter(file => file.type !== 'application/pdf')
      
      if (invalidFiles.length > 0) {
        setErrorMessage(`${invalidFiles.length} file(s) skipped - PDF only`)
        setTimeout(() => setErrorMessage(''), 3000)
      }
      
      validFiles.forEach(file => {
        const url = URL.createObjectURL(file)
        const newPDF: PDFFile = {
          id: Date.now().toString() + Math.random(),
          name: file.name,
          url: url,
          size: `${(file.size / (1024 * 1024)).toFixed(2)} MB`,
          pages: 0,
          lastOpened: new Date(),
          favorite: false,
          category: 'Uploads',
          file: file,
        }
        setPdfFiles(prev => [newPDF, ...prev])
        showTempSuccess(`Uploaded: ${file.name}`)
      })
      
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }, [showTempSuccess])

  const printPDF = useCallback(() => {
    const printWindow = window.open('', '_blank')
    if (printWindow && selectedPDF) {
      printWindow.document.write(`
        <html>
          <head><title>${selectedPDF.name}</title></head>
          <body style="margin:0; padding:0;">
            <embed src="${selectedPDF.url}" width="100%" height="100%" type="application/pdf" />
          </body>
        </html>
      `)
      printWindow.document.close()
      printWindow.print()
    }
    showTempSuccess('Print dialog opened')
  }, [selectedPDF, showTempSuccess])

  const sharePDF = useCallback(async (pdf: PDFFile) => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: pdf.name,
          text: `Check out this PDF: ${pdf.name}`,
        })
        showTempSuccess('Shared successfully')
      } catch (error) {
        console.error('Share failed:', error)
      }
    } else {
      showTempSuccess('Share not supported on this browser')
    }
  }, [showTempSuccess])

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement && pdfContainerRef.current) {
      pdfContainerRef.current.requestFullscreen()
      setIsFullscreen(true)
    } else if (document.fullscreenElement) {
      document.exitFullscreen()
      setIsFullscreen(false)
    }
  }, [])

  const searchInPDF = useCallback(() => {
    if (!searchText.trim()) {
      setErrorMessage('Enter search text')
      setTimeout(() => setErrorMessage(''), 2000)
      return
    }
    showTempSuccess(`Searching for: "${searchText}"`)
  }, [searchText, showTempSuccess])

  // Voice recognition
  const startVoiceControl = useCallback(() => {
    const SpeechRecognitionAPI = (window as WindowWithSpeech).webkitSpeechRecognition || 
                                 (window as WindowWithSpeech).SpeechRecognition
    
    if (!SpeechRecognitionAPI) {
      setErrorMessage('Voice control not supported in this browser')
      setTimeout(() => setErrorMessage(''), 3000)
      return
    }

    if (recognitionRef.current) {
      recognitionRef.current.stop()
    }

    recognitionRef.current = new SpeechRecognitionAPI()
    recognitionRef.current.continuous = true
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
        const command = finalTranscript.toLowerCase()
        setTranscript(command)
        setVoiceFeedback(`🗣️ "${finalTranscript}"`)
        setTimeout(() => setVoiceFeedback(''), 2000)
        
        if (selectedPDF) {
          if (command.includes('next page') || command.includes('go to next') || command === 'next') {
            nextPage()
          } else if (command.includes('previous page') || command.includes('go back') || command === 'previous') {
            prevPage()
          } else if (command.includes('zoom in')) {
            zoomIn()
          } else if (command.includes('zoom out')) {
            zoomOut()
          } else if (command.includes('close') || command.includes('close pdf')) {
            closePDF()
          } else if (command.includes('print')) {
            printPDF()
          } else if (command.includes('download')) {
            downloadPDF(selectedPDF)
          } else if (command.match(/go to page (\d+)/i)) {
            const match = command.match(/go to page (\d+)/i)
            if (match && numPages) {
              const page = parseInt(match[1])
              if (page >= 1 && page <= numPages) {
                setCurrentPage(page)
              }
            }
          }
        } else {
          if (command.includes('open') && (command.includes('pdf') || command.includes('document'))) {
            const pdfName = command.replace(/open|pdf|document/gi, '').trim()
            const pdf = pdfFiles.find(p => p.name.toLowerCase().includes(pdfName))
            if (pdf) {
              loadPDF(pdf)
            } else {
              showTempSuccess(`Could not find: ${pdfName}`)
            }
          } else if (command.includes('show favorites') || command.includes('favorites')) {
            setShowFavoritesOnly(!showFavoritesOnly)
          } else if (command.includes('grid view')) {
            setViewMode('grid')
          } else if (command.includes('list view')) {
            setViewMode('list')
          } else if (command.includes('upload') || command.includes('add pdf')) {
            fileInputRef.current?.click()
          } else if (command.includes('help')) {
            const helpMessage = 'Commands: open [name] pdf, show favorites, grid view, list view, upload pdf, next page, previous page, zoom in, zoom out, close pdf'
            setVoiceFeedback(helpMessage)
            setTimeout(() => setVoiceFeedback(''), 5000)
          }
        }
      }
    }

    recognitionRef.current.onerror = (event: SpeechRecognitionErrorEvent) => {
      console.error('Speech error:', event.error)
      setIsListening(false)
      if (event.error === 'not-allowed') {
        setErrorMessage('Microphone access denied')
        setTimeout(() => setErrorMessage(''), 3000)
      }
    }

    recognitionRef.current.onend = () => {
      setIsListening(false)
      setTimeout(() => setVoiceFeedback(''), 1000)
    }

    try {
      recognitionRef.current.start()
    } catch (error) {
      console.error('Failed to start recognition:', error)
      setErrorMessage('Could not start voice recognition')
      setTimeout(() => setErrorMessage(''), 2000)
    }
  }, [selectedPDF, pdfFiles, showFavoritesOnly, numPages, nextPage, prevPage, zoomIn, zoomOut, closePDF, printPDF, downloadPDF, loadPDF, showTempSuccess])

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
        recognitionRef.current.stop()
      }
    }
  }, [])

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement)
    }
    document.addEventListener('fullscreenchange', handleFullscreenChange)
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange)
  }, [])

  if (!isClient) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900/20 to-slate-900 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="animate-spin rounded-full h-12 w-12 text-blue-500 mx-auto mb-4" />
          <p className="text-slate-400">Loading PDF Viewer...</p>
        </div>
      </div>
    )
  }

  return (
    <main className={`min-h-screen ${isDarkMode ? 'dark' : ''}`}>
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900/20 to-slate-900">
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

        {/* Header */}
        <header className="border-b border-slate-700/50 bg-slate-900/50 backdrop-blur-xl sticky top-0 z-10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <Link href="/">
                <Button variant="ghost" size="sm">
                  <Home className="w-4 h-4 mr-2" />
                  Home
                </Button>
              </Link>
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-blue-400" />
                <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
                  PDF Viewer
                </h1>
                <BookOpen className="w-5 h-5 text-cyan-400" />
              </div>
              <div className="flex gap-2">
                <Button 
                  variant={isListening ? "destructive" : "default"} 
                  size="sm"
                  onClick={isListening ? stopVoiceControl : startVoiceControl}
                  className={isListening ? "animate-pulse" : ""}
                >
                  {isListening ? <MicOff className="w-4 h-4 mr-2" /> : <Mic className="w-4 h-4 mr-2" />}
                  {isListening ? 'Listening...' : 'Voice Control'}
                </Button>
                <Button variant="outline" size="sm" onClick={() => setIsDarkMode(!isDarkMode)}>
                  {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                </Button>
              </div>
            </div>
          </div>
        </header>

        {transcript && (
          <div className="fixed top-20 left-1/2 transform -translate-x-1/2 z-50 animate-in fade-in slide-in-from-top-2 duration-300">
            <div className="bg-purple-600 text-white px-4 py-2 rounded-full shadow-lg">
              Command: &quot;{transcript}&quot;
            </div>
          </div>
        )}

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          
          {/* PDF Viewer Section */}
          {selectedPDF ? (
            <div ref={pdfContainerRef} className="space-y-4">
              {/* PDF Toolbar */}
              <Card className="border-slate-700/50 bg-slate-800/30">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between flex-wrap gap-4">
                    <div className="flex items-center gap-2">
                      <FileText className="w-5 h-5 text-blue-400" />
                      <div>
                        <p className="font-medium truncate max-w-[200px]">{selectedPDF.name}</p>
                        <p className="text-xs text-slate-400">
                          Page {currentPage} of {numPages || '?'}
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" onClick={prevPage} disabled={currentPage === 1}>
                        <ChevronLeft className="w-4 h-4" />
                      </Button>
                      <Input
                        type="number"
                        value={currentPage}
                        onChange={(e) => {
                          const page = parseInt(e.target.value)
                          if (numPages && page >= 1 && page <= numPages) {
                            setCurrentPage(page)
                          }
                        }}
                        className="w-16 text-center"
                        id="page-number"
                      />
                      <label htmlFor="page-number" className="sr-only">Page number</label>
                      <Button size="sm" variant="outline" onClick={nextPage} disabled={!numPages || currentPage === numPages}>
                        <ChevronRight className="w-4 h-4" />
                      </Button>
                    </div>

                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" onClick={zoomOut}>
                        <ZoomOut className="w-4 h-4" />
                      </Button>
                      <span className="text-sm text-slate-300">{Math.round(zoom * 100)}%</span>
                      <Button size="sm" variant="outline" onClick={zoomIn}>
                        <ZoomIn className="w-4 h-4" />
                      </Button>
                    </div>

                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" onClick={() => setShowSearch(!showSearch)}>
                        <Search className="w-4 h-4" />
                      </Button>
                      <Button size="sm" variant="outline" onClick={printPDF}>
                        <Printer className="w-4 h-4" />
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => downloadPDF(selectedPDF)}>
                        <Download className="w-4 h-4" />
                      </Button>
                      <Button size="sm" variant="outline" onClick={toggleFullscreen}>
                        {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
                      </Button>
                      <Button size="sm" variant="outline" onClick={closePDF}>
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>

                  {/* Search Bar */}
                  {showSearch && (
                    <div className="mt-4 flex gap-2">
                      <Input
                        ref={searchInputRef}
                        placeholder="Search in document..."
                        value={searchText}
                        onChange={(e) => setSearchText(e.target.value)}
                        onKeyPress={(e) => e.key === 'Enter' && searchInPDF()}
                        id="search-input"
                      />
                      <label htmlFor="search-input" className="sr-only">Search in document</label>
                      <Button size="sm" onClick={searchInPDF}>
                        Search
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* PDF Display Area */}
              <Card className="border-slate-700/50 bg-slate-800/30 min-h-[600px] overflow-auto">
                <CardContent className="p-8 flex justify-center">
                  {isLoading ? (
                    <div className="flex items-center justify-center h-[500px]">
                      <div className="text-center">
                        <Loader2 className="animate-spin rounded-full h-12 w-12 text-blue-500 mx-auto mb-4" />
                        <p className="text-slate-400">Loading PDF...</p>
                      </div>
                    </div>
                  ) : pdfError ? (
                    <div className="flex items-center justify-center h-[500px]">
                      <div className="text-center">
                        <AlertCircle className="w-16 h-16 mx-auto text-red-400 mb-4" />
                        <p className="text-red-400">Failed to load PDF</p>
                        <p className="text-slate-400 text-sm mt-2">The file may be corrupted or invalid</p>
                        <Button className="mt-4" onClick={closePDF}>
                          Go Back
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <PDFDocument
                      file={selectedPDF.file || selectedPDF.url}
                      onLoadSuccess={onDocumentLoadSuccess}
                      onLoadError={onDocumentLoadError}
                      loading={
                        <div className="flex items-center justify-center h-[500px]">
                          <Loader2 className="animate-spin h-12 w-12 text-blue-500" />
                        </div>
                      }
                    >
                      <PDFPage
                        pageNumber={currentPage}
                        scale={zoom}
                        renderTextLayer={true}
                        renderAnnotationLayer={true}
                        className="shadow-xl"
                      />
                    </PDFDocument>
                  )}
                </CardContent>
              </Card>
            </div>
          ) : (
            /* PDF Library Section */
            <div className="space-y-6">
              {/* Library Controls */}
              <Card className="border-slate-700/50 bg-slate-800/30">
                <CardContent className="p-4">
                  <div className="flex flex-wrap gap-4 items-center justify-between">
                    <div className="flex-1 min-w-[200px]">
                      <div className="relative">
                        <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" />
                        <Input
                          placeholder="Search PDFs..."
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          className="pl-9"
                          id="library-search"
                        />
                        <label htmlFor="library-search" className="sr-only">Search PDFs</label>
                      </div>
                    </div>
                    
                    <div className="flex gap-2">
                      <Button
                        variant={viewMode === 'grid' ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => setViewMode('grid')}
                      >
                        <Grid className="w-4 h-4 mr-2" />
                        Grid
                      </Button>
                      <Button
                        variant={viewMode === 'list' ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => setViewMode('list')}
                      >
                        <List className="w-4 h-4 mr-2" />
                        List
                      </Button>
                    </div>

                    <Button variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}>
                      <Upload className="w-4 h-4 mr-2" />
                      Upload PDF
                    </Button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".pdf"
                      multiple
                      onChange={handleFileUpload}
                      className="hidden"
                      id="pdf-upload"
                    />
                    <label htmlFor="pdf-upload" className="sr-only">Upload PDF files</label>
                  </div>

                  {/* Category Filters */}
                  <div className="flex flex-wrap gap-2 mt-4">
                    <Button
                      variant={showFavoritesOnly ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setShowFavoritesOnly(!showFavoritesOnly)}
                    >
                      <Star className={`w-4 h-4 mr-2 ${showFavoritesOnly ? 'fill-white' : ''}`} />
                      Favorites
                    </Button>
                    {categories.map(cat => (
                      <Button
                        key={cat}
                        variant={selectedCategory === cat ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => setSelectedCategory(cat)}
                      >
                        {cat}
                      </Button>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* PDF Grid/List View */}
              {filteredPDFs.length === 0 ? (
                <Card className="border-slate-700/50 bg-slate-800/30">
                  <CardContent className="p-12 text-center">
                    <FileText className="w-16 h-16 mx-auto text-slate-600 mb-4" />
                    <p className="text-slate-400">No PDFs found</p>
                    <p className="text-sm text-slate-500 mt-2">Upload your first PDF to get started</p>
                    <Button className="mt-4" onClick={() => fileInputRef.current?.click()}>
                      <Upload className="w-4 h-4 mr-2" />
                      Upload PDF
                    </Button>
                  </CardContent>
                </Card>
              ) : viewMode === 'grid' ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {filteredPDFs.map((pdf) => (
                    <Card
                      key={pdf.id}
                      className="border-slate-700/50 bg-slate-800/30 hover:bg-slate-700/50 transition-all cursor-pointer group"
                    >
                      <div onClick={() => loadPDF(pdf)}>
                        <CardContent className="p-4">
                          <div className="flex items-start justify-between mb-3">
                            <div className="w-12 h-16 bg-red-500/20 rounded flex items-center justify-center">
                              <FileText className="w-6 h-6 text-red-400" />
                            </div>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-8 w-8 opacity-0 group-hover:opacity-100"
                              onClick={(e) => {
                                e.stopPropagation()
                                toggleFavorite(pdf.id)
                              }}
                            >
                              {pdf.favorite ? (
                                <BookmarkCheck className="w-4 h-4 text-yellow-400" />
                              ) : (
                                <Bookmark className="w-4 h-4" />
                              )}
                            </Button>
                          </div>
                          <div>
                            <p className="font-medium truncate">{pdf.name}</p>
                            <div className="flex justify-between items-center mt-2">
                              <p className="text-xs text-slate-400">{pdf.size}</p>
                              <p className="text-xs text-slate-400">{pdf.pages || '?'} pages</p>
                            </div>
                            <p className="text-xs text-slate-500 mt-1">{pdf.category}</p>
                          </div>
                        </CardContent>
                      </div>
                      <div className="border-t border-slate-700 p-2 flex gap-1">
                        <Button size="sm" variant="ghost" className="flex-1" onClick={() => downloadPDF(pdf)}>
                          <Download className="w-3 h-3 mr-1" />
                          Download
                        </Button>
                        <Button size="sm" variant="ghost" className="flex-1" onClick={() => sharePDF(pdf)}>
                          <Share2 className="w-3 h-3 mr-1" />
                          Share
                        </Button>
                        <Button size="sm" variant="ghost" className="flex-1" onClick={() => deletePDF(pdf.id)}>
                          <Trash2 className="w-3 h-3 text-red-400" />
                        </Button>
                      </div>
                    </Card>
                  ))}
                </div>
              ) : (
                <div className="space-y-2">
                  {filteredPDFs.map((pdf) => (
                    <Card
                      key={pdf.id}
                      className="border-slate-700/50 bg-slate-800/30 hover:bg-slate-700/50 transition-all cursor-pointer"
                    >
                      <div className="p-4 flex items-center gap-4">
                        <div className="w-12 h-16 bg-red-500/20 rounded flex items-center justify-center">
                          <FileText className="w-6 h-6 text-red-400" />
                        </div>
                        <div className="flex-1" onClick={() => loadPDF(pdf)}>
                          <p className="font-medium">{pdf.name}</p>
                          <div className="flex gap-4 text-xs text-slate-400 mt-1">
                            <span>{pdf.size}</span>
                            <span>{pdf.pages || '?'} pages</span>
                            <span>{pdf.category}</span>
                            <span>Last opened: {pdf.lastOpened.toLocaleDateString()}</span>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <Button size="sm" variant="ghost" onClick={() => toggleFavorite(pdf.id)}>
                            {pdf.favorite ? <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" /> : <Star className="w-4 h-4" />}
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => downloadPDF(pdf)}>
                            <Download className="w-4 h-4" />
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => deletePDF(pdf.id)}>
                            <Trash2 className="w-4 h-4 text-red-400" />
                          </Button>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Voice Commands Help */}
        {!selectedPDF && (
          <Card className="fixed bottom-4 right-4 max-w-sm border-slate-700/50 bg-slate-800/90 backdrop-blur-sm">
            <CardHeader className="py-3">
              <CardTitle className="flex items-center gap-2 text-sm">
                <Mic className="w-4 h-4 text-yellow-400" />
                Voice Commands
              </CardTitle>
            </CardHeader>
            <CardContent className="py-0 pb-3">
              <div className="text-xs space-y-1 text-slate-300">
                <p>• &quot;Open [name] PDF&quot; - Open a document</p>
                <p>• &quot;Show favorites&quot; - Filter favorites</p>
                <p>• &quot;Grid view&quot; / &quot;List view&quot; - Change layout</p>
                <p>• &quot;Upload PDF&quot; - Add new document</p>
                <p>• &quot;Help&quot; - Show all commands</p>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </main>
  )
}