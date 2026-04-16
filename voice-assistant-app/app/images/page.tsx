'use client'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { 
  Home, Image as ImageIcon, Heart, Trash2, Download, 
  Upload, Search, Grid, List, X, ZoomIn,
  ChevronLeft, ChevronRight, Play, Pause, Mic, MicOff,
  FolderOpen, RefreshCw
} from 'lucide-react'
import Link from 'next/link'
import { useState, useRef, useEffect, useCallback } from 'react'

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
  onstart: ((this: SpeechRecognitionInstance, ev: Event) => void) | null
  onresult: ((this: SpeechRecognitionInstance, ev: SpeechRecognitionEvent) => void) | null
  onerror: ((this: SpeechRecognitionInstance, ev: SpeechRecognitionErrorEvent) => void) | null
  onend: ((this: SpeechRecognitionInstance, ev: Event) => void) | null
}

interface WindowWithSpeech extends Window {
  webkitSpeechRecognition?: new () => SpeechRecognitionInstance
  SpeechRecognition?: new () => SpeechRecognitionInstance
}

interface ImageItem {
  id: string
  name: string
  url: string
  thumbnail: string
  size: string
  dimensions: string
  liked: boolean
  createdAt: Date
  category: string
}

const mockImages: ImageItem[] = [
  {
    id: '1',
    name: 'Mountain Landscape',
    url: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=800&h=600&fit=crop',
    thumbnail: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=300&h=300&fit=crop',
    size: '2.3 MB',
    dimensions: '1920x1080',
    liked: true,
    createdAt: new Date('2024-01-15'),
    category: 'Nature',
  },
  {
    id: '2',
    name: 'Ocean Sunset',
    url: 'https://images.unsplash.com/photo-1505142468610-359e7d316be0?w=800&h=600&fit=crop',
    thumbnail: 'https://images.unsplash.com/photo-1505142468610-359e7d316be0?w=300&h=300&fit=crop',
    size: '1.8 MB',
    dimensions: '1920x1080',
    liked: false,
    createdAt: new Date('2024-01-14'),
    category: 'Nature',
  },
  {
    id: '3',
    name: 'Forest Path',
    url: 'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=800&h=600&fit=crop',
    thumbnail: 'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=300&h=300&fit=crop',
    size: '2.1 MB',
    dimensions: '1920x1080',
    liked: false,
    createdAt: new Date('2024-01-13'),
    category: 'Nature',
  },
  {
    id: '4',
    name: 'Northern Lights',
    url: 'https://images.unsplash.com/photo-1444080748397-f442aa95c3e5?w=800&h=600&fit=crop',
    thumbnail: 'https://images.unsplash.com/photo-1444080748397-f442aa95c3e5?w=300&h=300&fit=crop',
    size: '2.7 MB',
    dimensions: '1920x1080',
    liked: true,
    createdAt: new Date('2024-01-12'),
    category: 'Nature',
  },
  {
    id: '5',
    name: 'Desert Sand',
    url: 'https://images.unsplash.com/photo-1509316785289-025f5b846b35?w=800&h=600&fit=crop',
    thumbnail: 'https://images.unsplash.com/photo-1509316785289-025f5b846b35?w=300&h=300&fit=crop',
    size: '1.9 MB',
    dimensions: '1920x1080',
    liked: false,
    createdAt: new Date('2024-01-11'),
    category: 'Nature',
  },
  {
    id: '6',
    name: 'City Lights',
    url: 'https://images.unsplash.com/photo-1480714378408-67cf0d13bc1b?w=800&h=600&fit=crop',
    thumbnail: 'https://images.unsplash.com/photo-1480714378408-67cf0d13bc1b?w=300&h=300&fit=crop',
    size: '2.4 MB',
    dimensions: '1920x1080',
    liked: true,
    createdAt: new Date('2024-01-10'),
    category: 'Urban',
  },
  {
    id: '7',
    name: 'Coffee Art',
    url: 'https://images.unsplash.com/photo-1442512595331-e89e73853f31?w=800&h=600&fit=crop',
    thumbnail: 'https://images.unsplash.com/photo-1442512595331-e89e73853f31?w=300&h=300&fit=crop',
    size: '1.5 MB',
    dimensions: '1080x1080',
    liked: false,
    createdAt: new Date('2024-01-09'),
    category: 'Food',
  },
  {
    id: '8',
    name: 'Architecture',
    url: 'https://images.unsplash.com/photo-1487958449943-2429e8be8625?w=800&h=600&fit=crop',
    thumbnail: 'https://images.unsplash.com/photo-1487958449943-2429e8be8625?w=300&h=300&fit=crop',
    size: '3.1 MB',
    dimensions: '1920x1080',
    liked: false,
    createdAt: new Date('2024-01-08'),
    category: 'Architecture',
  },
  {
    id: '9',
    name: 'Wildlife',
    url: 'https://images.unsplash.com/photo-1472396961693-142e6e269027?w=800&h=600&fit=crop',
    thumbnail: 'https://images.unsplash.com/photo-1472396961693-142e6e269027?w=300&h=300&fit=crop',
    size: '2.9 MB',
    dimensions: '1920x1080',
    liked: false,
    createdAt: new Date('2024-01-07'),
    category: 'Animals',
  },
  {
    id: '10',
    name: 'Technology',
    url: 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=800&h=600&fit=crop',
    thumbnail: 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=300&h=300&fit=crop',
    size: '1.7 MB',
    dimensions: '1920x1080',
    liked: false,
    createdAt: new Date('2024-01-06'),
    category: 'Technology',
  },
  {
    id: '11',
    name: 'People Portrait',
    url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=800&h=600&fit=crop',
    thumbnail: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&h=300&fit=crop',
    size: '1.6 MB',
    dimensions: '1080x1350',
    liked: false,
    createdAt: new Date('2024-01-05'),
    category: 'People',
  },
  {
    id: '12',
    name: 'Abstract Art',
    url: 'https://images.unsplash.com/photo-1541701494587-cb58502866ab?w=800&h=600&fit=crop',
    thumbnail: 'https://images.unsplash.com/photo-1541701494587-cb58502866ab?w=300&h=300&fit=crop',
    size: '1.4 MB',
    dimensions: '1920x1080',
    liked: false,
    createdAt: new Date('2024-01-04'),
    category: 'Art',
  },
]

const categories = ['All', 'Nature', 'Urban', 'Food', 'Architecture', 'Animals', 'Technology', 'People', 'Art']

export default function ImagesPage() {
  const [images, setImages] = useState<ImageItem[]>(mockImages)
  const [selectedImages, setSelectedImages] = useState<Set<string>>(new Set())
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('All')
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false)
  const [isSlideshow, setIsSlideshow] = useState(false)
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0)
  const [showLightbox, setShowLightbox] = useState(false)
  const [selectedImage, setSelectedImage] = useState<ImageItem | null>(null)
  const [isListening, setIsListening] = useState(false)
  const [transcript, setTranscript] = useState('')
  const [uploading, setUploading] = useState(false)
  
  const slideshowInterval = useRef<NodeJS.Timeout | null>(null)
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Filter images based on search, category, and favorites
  const filteredImages = images.filter(image => {
    const matchesSearch = image.name.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesCategory = selectedCategory === 'All' || image.category === selectedCategory
    const matchesFavorites = !showFavoritesOnly || image.liked
    return matchesSearch && matchesCategory && matchesFavorites
  })

  // Slideshow effect
  useEffect(() => {
    if (isSlideshow && filteredImages.length > 0) {
      slideshowInterval.current = setInterval(() => {
        setCurrentSlideIndex((prev) => (prev + 1) % filteredImages.length)
      }, 3000)
    } else if (slideshowInterval.current) {
      clearInterval(slideshowInterval.current)
    }
    return () => {
      if (slideshowInterval.current) clearInterval(slideshowInterval.current)
    }
  }, [isSlideshow, filteredImages.length])

  const toggleImageSelection = useCallback((id: string) => {
    setSelectedImages(prev => {
      const newSelected = new Set(prev)
      if (newSelected.has(id)) {
        newSelected.delete(id)
      } else {
        newSelected.add(id)
      }
      return newSelected
    })
  }, [])

  const toggleLike = useCallback((id: string) => {
    setImages(prev =>
      prev.map(img =>
        img.id === id ? { ...img, liked: !img.liked } : img
      )
    )
  }, [])

  const deleteSelected = useCallback(() => {
    if (confirm(`Delete ${selectedImages.size} image(s)?`)) {
      setImages(prev => prev.filter(img => !selectedImages.has(img.id)))
      setSelectedImages(new Set())
    }
  }, [selectedImages])

  const deleteImage = useCallback((id: string) => {
    if (confirm('Delete this image?')) {
      setImages(prev => prev.filter(img => img.id !== id))
      if (selectedImage?.id === id) {
        setSelectedImage(null)
        setShowLightbox(false)
      }
    }
  }, [selectedImage])

  const downloadImage = useCallback(async (url: string, name: string) => {
    try {
      const response = await fetch(url)
      const blob = await response.blob()
      const downloadUrl = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = downloadUrl
      a.download = `${name}.jpg`
      a.click()
      URL.revokeObjectURL(downloadUrl)
    } catch (error) {
      console.error('Download failed:', error)
    }
  }, [])

  const downloadSelected = useCallback(async () => {
    for (const id of selectedImages) {
      const image = images.find(img => img.id === id)
      if (image) {
        await downloadImage(image.url, image.name)
      }
    }
  }, [selectedImages, images, downloadImage])

  const handleFileUpload = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files
    if (files) {
      setUploading(true)
      const filesArray = Array.from(files)
      let processed = 0
      filesArray.forEach(file => {
        const reader = new FileReader()
        reader.onloadend = () => {
          const newImage: ImageItem = {
            id: Date.now().toString() + Math.random(),
            name: file.name.split('.')[0],
            url: reader.result as string,
            thumbnail: reader.result as string,
            size: `${(file.size / (1024 * 1024)).toFixed(1)} MB`,
            dimensions: 'Unknown',
            liked: false,
            createdAt: new Date(),
            category: 'Uploads',
          }
          setImages(prev => [newImage, ...prev])
          processed++
          if (processed === filesArray.length) {
            setUploading(false)
          }
        }
        reader.readAsDataURL(file)
      })
    }
  }, [])

  const openLightbox = useCallback((image: ImageItem) => {
    setSelectedImage(image)
    setShowLightbox(true)
    if (isSlideshow) setIsSlideshow(false)
  }, [isSlideshow])

  const nextImage = useCallback(() => {
    if (selectedImage) {
      const currentIndex = filteredImages.findIndex(img => img.id === selectedImage.id)
      if (currentIndex < filteredImages.length - 1) {
        setSelectedImage(filteredImages[currentIndex + 1])
      }
    }
  }, [selectedImage, filteredImages])

  const prevImage = useCallback(() => {
    if (selectedImage) {
      const currentIndex = filteredImages.findIndex(img => img.id === selectedImage.id)
      if (currentIndex > 0) {
        setSelectedImage(filteredImages[currentIndex - 1])
      }
    }
  }, [selectedImage, filteredImages])

  const clearFilters = useCallback(() => {
    setSearchQuery('')
    setSelectedCategory('All')
    setShowFavoritesOnly(false)
  }, [])

  // Voice recognition
  const startVoiceControl = useCallback(() => {
    const SpeechRecognitionAPI = (window as WindowWithSpeech).webkitSpeechRecognition || 
                                 (window as WindowWithSpeech).SpeechRecognition
    
    if (!SpeechRecognitionAPI) {
      alert('Voice control not supported in this browser. Please use Chrome, Edge, or Safari.')
      return
    }

    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop()
      } catch (error) {
        console.error('Error stopping existing recognition:', error)
      }
    }

    recognitionRef.current = new SpeechRecognitionAPI()
    recognitionRef.current.continuous = false
    recognitionRef.current.interimResults = true
    recognitionRef.current.lang = 'en-US'
    recognitionRef.current.maxAlternatives = 1

    recognitionRef.current.onstart = () => {
      setIsListening(true)
      setTranscript('')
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
        
        // Show favorites
        if (command.includes('show favorites') || command.includes('favorites')) {
          setShowFavoritesOnly(prev => !prev)
        } 
        // View mode
        else if (command.includes('grid view')) {
          setViewMode('grid')
        } 
        else if (command.includes('list view')) {
          setViewMode('list')
        } 
        // Slideshow
        else if (command.includes('start slideshow') || command === 'slideshow') {
          setIsSlideshow(true)
        } 
        else if (command.includes('stop slideshow')) {
          setIsSlideshow(false)
        } 
        // Delete and download
        else if (command.includes('delete selected') && selectedImages.size > 0) {
          deleteSelected()
        } 
        else if (command.includes('download selected') && selectedImages.size > 0) {
          downloadSelected()
        } 
        // Category filter
        else if (command.includes('show category') || command.includes('category')) {
          const categoryMatch = command.match(/category\s+(\w+)/i)
          if (categoryMatch) {
            const category = categoryMatch[1]
            const foundCategory = categories.find(c => 
              c.toLowerCase().includes(category.toLowerCase())
            )
            if (foundCategory) setSelectedCategory(foundCategory)
          }
        } 
        // Reset filters
        else if (command.includes('reset filters') || command.includes('clear filters')) {
          clearFilters()
        } 
        // Search
        else if (command.includes('search for') || command.includes('find')) {
          const searchMatch = command.match(/(?:search for|find)\s+(.+)/i)
          if (searchMatch) {
            setSearchQuery(searchMatch[1])
          }
        } 
        // Lightbox navigation
        else if (command.includes('next image') && showLightbox && selectedImage) {
          nextImage()
        } 
        else if (command.includes('previous image') && showLightbox && selectedImage) {
          prevImage()
        } 
        else if (command.includes('close lightbox') && showLightbox) {
          setShowLightbox(false)
          setSelectedImage(null)
        }
        // Help command
        else if (command.includes('help') || command === 'what can i say') {
          const helpMessage = 'Available commands: show favorites, grid view, list view, start slideshow, stop slideshow, delete selected, download selected, show category, reset filters, search for, next image, previous image, close lightbox'
          setTranscript(helpMessage)
          setTimeout(() => setTranscript(''), 5000)
        }
      }
    }

    recognitionRef.current.onerror = (event: SpeechRecognitionErrorEvent) => {
      console.error('Speech error:', event.error)
      setIsListening(false)
      let errorMessage = ''
      if (event.error === 'not-allowed') {
        errorMessage = 'Microphone access denied. Please allow microphone access.'
      } else if (event.error === 'network') {
        errorMessage = 'Network error. Please check your connection.'
      } else {
        errorMessage = `Error: ${event.error}`
      }
      setTranscript(errorMessage)
      setTimeout(() => setTranscript(''), 3000)
    }

    recognitionRef.current.onend = () => {
      setIsListening(false)
      setTimeout(() => {
        setTranscript('')
      }, 3000)
    }

    try {
      recognitionRef.current.start()
    } catch (error) {
      console.error('Failed to start recognition:', error)
      setTranscript('Could not start voice recognition')
      setTimeout(() => setTranscript(''), 3000)
    }
  }, [selectedImages.size, showLightbox, selectedImage, deleteSelected, downloadSelected, nextImage, prevImage, clearFilters])

  const stopVoiceControl = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop()
      } catch (error) {
        console.error('Error stopping recognition:', error)
      }
      recognitionRef.current = null
    }
    setIsListening(false)
  }, [])

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop()
        } catch (error) {
          console.error('Error cleaning up recognition:', error)
        }
      }
    }
  }, [])

  const totalLiked = images.filter(img => img.liked).length
  const totalSize = images.reduce((acc, img) => {
    const size = parseFloat(img.size)
    return acc + (isNaN(size) ? 0 : size)
  }, 0)

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900/20 to-slate-900">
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
              <ImageIcon className="w-5 h-5 text-purple-400" />
              <h1 className="text-2xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
                Image Gallery
              </h1>
              <FolderOpen className="w-5 h-5 text-pink-400" />
            </div>
            <div className="flex gap-2">
              <Button 
                variant={isListening ? "destructive" : "outline"} 
                size="sm"
                onClick={isListening ? stopVoiceControl : startVoiceControl}
                className={isListening ? "animate-pulse" : ""}
              >
                {isListening ? <MicOff className="w-4 h-4 mr-2" /> : <Mic className="w-4 h-4 mr-2" />}
                {isListening ? 'Listening...' : 'Voice Control'}
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Voice Command Feedback */}
      {transcript && (
        <div className="fixed top-20 left-1/2 transform -translate-x-1/2 z-50 animate-in fade-in slide-in-from-top-2 duration-300">
          <div className="bg-purple-600 text-white px-4 py-2 rounded-full shadow-lg">
            Command: &quot;{transcript}&quot;
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Bar */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <Card className="border-slate-700/50 bg-slate-800/30">
            <CardContent className="p-4">
              <p className="text-sm text-slate-400">Total Images</p>
              <p className="text-2xl font-bold text-white">{images.length}</p>
            </CardContent>
          </Card>
          <Card className="border-slate-700/50 bg-slate-800/30">
            <CardContent className="p-4">
              <p className="text-sm text-slate-400">Favorites</p>
              <p className="text-2xl font-bold text-pink-400">{totalLiked}</p>
            </CardContent>
          </Card>
          <Card className="border-slate-700/50 bg-slate-800/30">
            <CardContent className="p-4">
              <p className="text-sm text-slate-400">Total Size</p>
              <p className="text-2xl font-bold text-blue-400">{totalSize.toFixed(1)} MB</p>
            </CardContent>
          </Card>
          <Card className="border-slate-700/50 bg-slate-800/30">
            <CardContent className="p-4">
              <p className="text-sm text-slate-400">Categories</p>
              <p className="text-2xl font-bold text-green-400">{categories.length - 1}</p>
            </CardContent>
          </Card>
        </div>

        {/* Controls */}
        <Card className="border-slate-700/50 bg-slate-800/30 mb-6">
          <CardContent className="p-4">
            <div className="flex flex-wrap gap-4 items-center justify-between">
              {/* Search */}
              <div className="flex-1 min-w-[200px]">
                <div className="relative">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" />
                  <Input
                    placeholder="Search images..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-9"
                    id="search-images"
                  />
                  <label htmlFor="search-images" className="sr-only">Search images</label>
                </div>
              </div>

              {/* View Mode */}
              <div className="flex gap-2">
                <Button
                  variant={viewMode === 'grid' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setViewMode('grid')}
                  aria-label="Grid view"
                >
                  <Grid className="w-4 h-4 mr-2" />
                  Grid
                </Button>
                <Button
                  variant={viewMode === 'list' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setViewMode('list')}
                  aria-label="List view"
                >
                  <List className="w-4 h-4 mr-2" />
                  List
                </Button>
              </div>

              {/* Slideshow */}
              <Button
                variant={isSlideshow ? 'destructive' : 'outline'}
                size="sm"
                onClick={() => setIsSlideshow(!isSlideshow)}
                aria-label={isSlideshow ? 'Stop slideshow' : 'Start slideshow'}
              >
                {isSlideshow ? <Pause className="w-4 h-4 mr-2" /> : <Play className="w-4 h-4 mr-2" />}
                {isSlideshow ? 'Stop' : 'Start'} Slideshow
              </Button>

              {/* Upload */}
              <Button
                variant="outline"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                aria-label="Upload images"
              >
                <Upload className="w-4 h-4 mr-2" />
                {uploading ? 'Uploading...' : 'Upload'}
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handleFileUpload}
                className="hidden"
                id="image-upload"
              />
              <label htmlFor="image-upload" className="sr-only">Upload images</label>

              {/* Bulk Actions */}
              {selectedImages.size > 0 && (
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={downloadSelected} aria-label="Download selected">
                    <Download className="w-4 h-4 mr-2" />
                    Download ({selectedImages.size})
                  </Button>
                  <Button variant="destructive" size="sm" onClick={deleteSelected} aria-label="Delete selected">
                    <Trash2 className="w-4 h-4 mr-2" />
                    Delete ({selectedImages.size})
                  </Button>
                </div>
              )}
            </div>

            {/* Filters */}
            <div className="flex flex-wrap gap-2 mt-4">
              <Button
                variant={showFavoritesOnly ? 'default' : 'outline'}
                size="sm"
                onClick={() => setShowFavoritesOnly(!showFavoritesOnly)}
                aria-label={showFavoritesOnly ? 'Show all images' : 'Show favorites only'}
              >
                <Heart className={`w-4 h-4 mr-2 ${showFavoritesOnly ? 'fill-white' : ''}`} />
                Favorites Only
              </Button>
              
              {categories.map(cat => (
                <Button
                  key={cat}
                  variant={selectedCategory === cat ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setSelectedCategory(cat)}
                  aria-label={`Filter by ${cat}`}
                >
                  {cat}
                </Button>
              ))}
              
              <Button variant="ghost" size="sm" onClick={clearFilters} aria-label="Clear all filters">
                <RefreshCw className="w-4 h-4 mr-2" />
                Clear Filters
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Slideshow View */}
        {isSlideshow && filteredImages.length > 0 && (
          <Card className="border-slate-700/50 bg-slate-800/30 mb-6 overflow-hidden">
            <div className="relative">
              <img
                src={filteredImages[currentSlideIndex].url}
                alt={filteredImages[currentSlideIndex].name}
                className="w-full h-[500px] object-contain bg-black/50"
              />
              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-4">
                <h3 className="text-xl font-bold">{filteredImages[currentSlideIndex].name}</h3>
                <p className="text-slate-300">{filteredImages[currentSlideIndex].category}</p>
              </div>
            </div>
          </Card>
        )}

        {/* Image Grid/List */}
        {filteredImages.length === 0 ? (
          <Card className="border-slate-700/50 bg-slate-800/30">
            <CardContent className="p-12 text-center">
              <ImageIcon className="w-16 h-16 mx-auto text-slate-600 mb-4" />
              <p className="text-slate-400">No images found</p>
              <p className="text-sm text-slate-500 mt-2">Try adjusting your filters or upload new images</p>
            </CardContent>
          </Card>
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {filteredImages.map((image) => (
              <Card
                key={image.id}
                className={`border-slate-700/50 bg-slate-800/30 overflow-hidden hover:scale-105 transition-transform cursor-pointer group ${
                  selectedImages.has(image.id) ? 'ring-2 ring-blue-500' : ''
                }`}
                onClick={() => toggleImageSelection(image.id)}
              >
                <div className="relative">
                  <img
                    src={image.thumbnail}
                    alt={image.name}
                    className="w-full h-48 object-cover"
                  />
                  <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8 bg-black/50 hover:bg-black/70"
                      onClick={(e) => {
                        e.stopPropagation()
                        toggleLike(image.id)
                      }}
                      aria-label={image.liked ? 'Unlike' : 'Like'}
                    >
                      <Heart className={`w-4 h-4 ${image.liked ? 'fill-red-500 text-red-500' : 'text-white'}`} />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8 bg-black/50 hover:bg-black/70"
                      onClick={(e) => {
                        e.stopPropagation()
                        openLightbox(image)
                      }}
                      aria-label="Zoom in"
                    >
                      <ZoomIn className="w-4 h-4 text-white" />
                    </Button>
                  </div>
                  {selectedImages.has(image.id) && (
                    <div className="absolute top-2 left-2">
                      <div className="bg-blue-500 rounded-full w-6 h-6 flex items-center justify-center">
                        <span className="text-white text-xs">✓</span>
                      </div>
                    </div>
                  )}
                </div>
                <CardContent className="p-3">
                  <p className="text-sm font-medium truncate">{image.name}</p>
                  <div className="flex justify-between items-center mt-1">
                    <p className="text-xs text-slate-400">{image.size}</p>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-6 w-6"
                      onClick={(e) => {
                        e.stopPropagation()
                        downloadImage(image.url, image.name)
                      }}
                      aria-label="Download"
                    >
                      <Download className="w-3 h-3" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="space-y-2">
            {filteredImages.map((image) => (
              <Card
                key={image.id}
                className={`border-slate-700/50 bg-slate-800/30 hover:bg-slate-700/50 transition-colors cursor-pointer ${
                  selectedImages.has(image.id) ? 'ring-2 ring-blue-500' : ''
                }`}
                onClick={() => toggleImageSelection(image.id)}
              >
                <div className="flex items-center gap-4 p-3">
                  <input
                    type="checkbox"
                    checked={selectedImages.has(image.id)}
                    onChange={() => toggleImageSelection(image.id)}
                    onClick={(e) => e.stopPropagation()}
                    className="w-4 h-4"
                    id={`checkbox-${image.id}`}
                  />
                  <label htmlFor={`checkbox-${image.id}`} className="sr-only">Select {image.name}</label>
                  <img
                    src={image.thumbnail}
                    alt={image.name}
                    className="w-16 h-16 rounded object-cover"
                  />
                  <div className="flex-1">
                    <p className="font-medium">{image.name}</p>
                    <div className="flex gap-4 text-xs text-slate-400 mt-1">
                      <span>{image.size}</span>
                      <span>{image.dimensions}</span>
                      <span>{image.category}</span>
                      <span>{image.createdAt.toLocaleDateString()}</span>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={(e) => {
                        e.stopPropagation()
                        toggleLike(image.id)
                      }}
                      aria-label={image.liked ? 'Unlike' : 'Like'}
                    >
                      <Heart className={`w-4 h-4 ${image.liked ? 'fill-red-500 text-red-500' : 'text-slate-400'}`} />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={(e) => {
                        e.stopPropagation()
                        openLightbox(image)
                      }}
                      aria-label="Zoom in"
                    >
                      <ZoomIn className="w-4 h-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={(e) => {
                        e.stopPropagation()
                        downloadImage(image.url, image.name)
                      }}
                      aria-label="Download"
                    >
                      <Download className="w-4 h-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={(e) => {
                        e.stopPropagation()
                        deleteImage(image.id)
                      }}
                      aria-label="Delete"
                    >
                      <Trash2 className="w-4 h-4 text-red-400" />
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Lightbox Modal */}
      {showLightbox && selectedImage && (
        <div className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center">
          <button
            onClick={() => setShowLightbox(false)}
            className="absolute top-4 right-4 text-white hover:text-gray-300"
            aria-label="Close lightbox"
          >
            <X className="w-8 h-8" />
          </button>
          <button
            onClick={prevImage}
            className="absolute left-4 text-white hover:text-gray-300"
            aria-label="Previous image"
          >
            <ChevronLeft className="w-12 h-12" />
          </button>
          <button
            onClick={nextImage}
            className="absolute right-4 text-white hover:text-gray-300"
            aria-label="Next image"
          >
            <ChevronRight className="w-12 h-12" />
          </button>
          <div className="max-w-4xl max-h-[80vh]">
            <img
              src={selectedImage.url}
              alt={selectedImage.name}
              className="max-w-full max-h-[80vh] object-contain"
            />
            <div className="absolute bottom-4 left-0 right-0 text-center text-white">
              <h3 className="text-xl font-bold">{selectedImage.name}</h3>
              <p>{selectedImage.size} • {selectedImage.dimensions} • {selectedImage.category}</p>
            </div>
          </div>
        </div>
      )}

      {/* Voice Commands Help */}
      <Card className="fixed bottom-4 right-4 max-w-sm border-slate-700/50 bg-slate-800/90 backdrop-blur-sm">
        <CardHeader className="py-3">
          <CardTitle className="flex items-center gap-2 text-sm">
            <Mic className="w-4 h-4 text-yellow-400" />
            Voice Commands
          </CardTitle>
        </CardHeader>
        <CardContent className="py-0 pb-3">
          <div className="text-xs space-y-1 text-slate-300">
            <p>• &quot;Show favorites&quot; - View liked images</p>
            <p>• &quot;Grid view&quot; / &quot;List view&quot; - Change layout</p>
            <p>• &quot;Start slideshow&quot; - Begin slideshow</p>
            <p>• &quot;Show category [name]&quot; - Filter by category</p>
            <p>• &quot;Reset filters&quot; - Clear all filters</p>
            <p>• &quot;Search for [term]&quot; - Search images</p>
            <p>• &quot;Next image&quot; / &quot;Previous image&quot; - Navigate lightbox</p>
          </div>
        </CardContent>
      </Card>
    </main>
  )
}