'use client'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  Home, Play, Pause, Volume2, VolumeX, SkipBack, SkipForward,
  Maximize, Minimize, Settings, Heart, Share2, Download, Search, X, ListVideo,
  Film, Tv, Monitor, ThumbsUp, ThumbsDown,
  Mic, MicOff, AlertCircle, RefreshCw, Upload, LinkIcon, Trash2, CheckCircle
} from 'lucide-react'
import Link from 'next/link'
import { useState, useRef, useEffect, useCallback } from 'react'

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

interface VideoItem {
  id: string
  title: string
  description: string
  url: string
  thumbnail: string
  duration: string
  durationSeconds: number
  views: string
  likes: number
  dislikes: number
  category: string
  quality: string[]
  subtitles: boolean
  uploadDate: Date
  liked: boolean
  disliked: boolean
  favorited: boolean
  isLocal?: boolean
  isExternalUrl?: boolean
}

const mockVideos: VideoItem[] = [
  {
    id: '1',
    title: 'Nature Documentary - Mountains',
    description: 'Explore the beautiful mountains and their wildlife',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    thumbnail: 'https://picsum.photos/id/104/300/200',
    duration: '5:00',
    durationSeconds: 300,
    views: '1.2M',
    likes: 12500,
    dislikes: 342,
    category: 'Documentary',
    quality: ['1080p', '720p', '480p'],
    subtitles: true,
    uploadDate: new Date('2024-01-15'),
    liked: false,
    disliked: false,
    favorited: false,
  },
  {
    id: '2',
    title: 'Tech Review - Latest Gadgets',
    description: 'Review of the newest technology products',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
    thumbnail: 'https://picsum.photos/id/106/300/200',
    duration: '8:30',
    durationSeconds: 510,
    views: '856K',
    likes: 8900,
    dislikes: 234,
    category: 'Technology',
    quality: ['1080p', '720p', '480p'],
    subtitles: true,
    uploadDate: new Date('2024-01-14'),
    liked: false,
    disliked: false,
    favorited: false,
  },
  {
    id: '3',
    title: 'Music Video - Summer Vibes',
    description: 'Official music video of summer hit song',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFunflies.mp4',
    thumbnail: 'https://picsum.photos/id/107/300/200',
    duration: '4:15',
    durationSeconds: 255,
    views: '5.3M',
    likes: 45200,
    dislikes: 1234,
    category: 'Music',
    quality: ['1080p', '720p', '480p'],
    subtitles: false,
    uploadDate: new Date('2024-01-13'),
    liked: false,
    disliked: false,
    favorited: false,
  },
  {
    id: '4',
    title: 'Cooking Tutorial - Pasta',
    description: 'Learn to make authentic Italian pasta',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4',
    thumbnail: 'https://picsum.photos/id/108/300/200',
    duration: '12:45',
    durationSeconds: 765,
    views: '432K',
    likes: 5600,
    dislikes: 123,
    category: 'Education',
    quality: ['1080p', '720p', '480p'],
    subtitles: true,
    uploadDate: new Date('2024-01-12'),
    liked: false,
    disliked: false,
    favorited: false,
  },
  {
    id: '5',
    title: 'Gaming Highlights - Epic Wins',
    description: 'Best moments from gaming sessions',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/SubaruOutbackOnStreetAndDirt.mp4',
    thumbnail: 'https://picsum.photos/id/109/300/200',
    duration: '15:20',
    durationSeconds: 920,
    views: '2.1M',
    likes: 23400,
    dislikes: 567,
    category: 'Gaming',
    quality: ['1080p', '720p', '480p'],
    subtitles: false,
    uploadDate: new Date('2024-01-11'),
    liked: false,
    disliked: false,
    favorited: false,
  },
]

const categories = ['All', 'Documentary', 'Technology', 'Music', 'Education', 'Gaming', 'Fitness', 'Uploaded', 'External']

export default function VideoPage() {
  const [videos, setVideos] = useState<VideoItem[]>(mockVideos)
  const [currentVideo, setCurrentVideo] = useState<VideoItem | null>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [volume, setVolume] = useState(70)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [isMuted, setIsMuted] = useState(false)
  const [playbackSpeed, setPlaybackSpeed] = useState(1)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('All')
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false)
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')
  const [isListening, setIsListening] = useState(false)
  const [transcript, setTranscript] = useState('')
  const [showPlaylist, setShowPlaylist] = useState(true)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showUploadModal, setShowUploadModal] = useState(false)
  const [uploadTitle, setUploadTitle] = useState('')
  const [uploadDescription, setUploadDescription] = useState('')
  const [uploadCategory, setUploadCategory] = useState('Uploaded')
  const [uploadVideoFile, setUploadVideoFile] = useState<File | null>(null)
  const [uploadThumbnail, setUploadThumbnail] = useState<string>('')
  const [isUploading, setIsUploading] = useState(false)
  
  // States for URL/link import
  const [videoUrl, setVideoUrl] = useState('')
  const [urlTitle, setUrlTitle] = useState('')
  const [urlDescription, setUrlDescription] = useState('')
  const [urlCategory, setUrlCategory] = useState('External')
  const [isImportingUrl, setIsImportingUrl] = useState(false)
  const [activeTab, setActiveTab] = useState<'file' | 'link'>('file')
  const [urlTestStatus, setUrlTestStatus] = useState<'idle' | 'testing' | 'valid' | 'invalid'>('idle')
  
  const videoRef = useRef<HTMLVideoElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const thumbnailInputRef = useRef<HTMLInputElement>(null)
  const loadingTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  // Filter videos
  const filteredVideos = videos.filter(video => {
    const matchesSearch = video.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          video.description.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesCategory = selectedCategory === 'All' || video.category === selectedCategory
    const matchesFavorites = !showFavoritesOnly || video.favorited
    return matchesSearch && matchesCategory && matchesFavorites
  })

  // Test if URL is valid and accessible
  const testVideoUrl = useCallback(async (url: string): Promise<boolean> => {
    setUrlTestStatus('testing')
    
    try {
      // First check if it's a valid URL format
      new URL(url)
      
      // For external URLs, we can only check if the URL format is valid
      // We cannot reliably check CORS-protected videos
      const isDirectVideo = /\.(mp4|webm|ogg|mov|m4v)(\?.*)?$/i.test(url)
      
      if (isDirectVideo) {
        setUrlTestStatus('valid')
        return true
      } else {
        // For non-direct video URLs, warn but still allow
        setUrlTestStatus('valid')
        return true
      }
    } catch {
      setUrlTestStatus('invalid')
      return false
    }
  }, [])

  // Handle video loading with better error handling
  const loadVideo = useCallback((video: VideoItem, autoplay: boolean = true) => {
    if (!videoRef.current) return
    
    if (loadingTimeoutRef.current) {
      clearTimeout(loadingTimeoutRef.current)
    }
    
    setIsLoading(true)
    setError(null)
    
    if (videoRef.current && !videoRef.current.paused) {
      videoRef.current.pause()
      setIsPlaying(false)
    }
    
    videoRef.current.src = video.url
    videoRef.current.load()
    
    const handleCanPlay = () => {
      setIsLoading(false)
      if (autoplay && videoRef.current) {
        const playPromise = videoRef.current.play()
        if (playPromise !== undefined) {
          playPromise.then(() => {
            setIsPlaying(true)
          }).catch(err => {
            console.warn('Autoplay prevented:', err)
            setIsPlaying(false)
            if (err.name === 'NotAllowedError') {
              setError('Autoplay blocked. Please click play to start the video.')
            } else if (err.name === 'NotSupportedError') {
              setError('Video format not supported. Try a different video source.')
            } else {
              setError('Unable to play video. Please try again.')
            }
          })
        }
      }
      if (videoRef.current) {
        videoRef.current.removeEventListener('canplay', handleCanPlay)
      }
      if (loadingTimeoutRef.current) {
        clearTimeout(loadingTimeoutRef.current)
      }
    }
    
    const handleError = () => {
      let errorMessage = 'Failed to load video.'
      
      if (videoRef.current?.error) {
        switch (videoRef.current.error.code) {
          case 1:
            errorMessage = 'Video loading aborted.'
            break
          case 2:
            errorMessage = 'Network error. Please check your connection.'
            break
          case 3:
            errorMessage = 'Video decoding failed. Format may not be supported.'
            break
          case 4:
            errorMessage = 'Video format not supported or URL is invalid.'
            break
        }
      }
      
      setError(errorMessage)
      setIsLoading(false)
      if (videoRef.current) {
        videoRef.current.removeEventListener('error', handleError)
      }
      if (loadingTimeoutRef.current) {
        clearTimeout(loadingTimeoutRef.current)
      }
    }
    
    videoRef.current.addEventListener('canplay', handleCanPlay)
    videoRef.current.addEventListener('error', handleError)
    
    loadingTimeoutRef.current = setTimeout(() => {
      if (videoRef.current && !videoRef.current.readyState) {
        setError('Failed to load video. Please check the URL and try again.')
        setIsLoading(false)
      }
    }, 15000)
    
    return () => {
      if (loadingTimeoutRef.current) {
        clearTimeout(loadingTimeoutRef.current)
      }
      if (videoRef.current) {
        videoRef.current.removeEventListener('canplay', handleCanPlay)
        videoRef.current.removeEventListener('error', handleError)
      }
    }
  }, [])

  useEffect(() => {
    if (currentVideo && videoRef.current) {
      const cleanup = loadVideo(currentVideo, true)
      return cleanup
    }
  }, [currentVideo, loadVideo])

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.volume = isMuted ? 0 : volume / 100
      videoRef.current.playbackRate = playbackSpeed
    }
  }, [volume, isMuted, playbackSpeed])

  const togglePlay = useCallback(async () => {
    if (!videoRef.current || !currentVideo) return
    
    try {
      if (isPlaying) {
        videoRef.current.pause()
        setIsPlaying(false)
      } else {
        await videoRef.current.play()
        setIsPlaying(true)
        setError(null)
      }
    } catch (err) {
      console.error('Playback error:', err)
      setError('Unable to play video. Please try again.')
      setIsPlaying(false)
    }
  }, [isPlaying, currentVideo])

  const handleTimeUpdate = () => {
    if (videoRef.current) {
      setCurrentTime(videoRef.current.currentTime)
    }
  }

  const handleLoadedMetadata = () => {
    if (videoRef.current) {
      setDuration(videoRef.current.duration)
    }
  }

  const handleProgressChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newTime = parseFloat(e.target.value)
    setCurrentTime(newTime)
    if (videoRef.current) {
      videoRef.current.currentTime = newTime
    }
  }

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newVolume = parseInt(e.target.value)
    setVolume(newVolume)
    if (videoRef.current) {
      videoRef.current.volume = newVolume / 100
    }
    setIsMuted(false)
  }

  const toggleMute = () => {
    setIsMuted(!isMuted)
    if (videoRef.current) {
      videoRef.current.muted = !isMuted
    }
  }

  const formatTime = (seconds: number) => {
    if (isNaN(seconds) || !isFinite(seconds)) return '0:00'
    const hours = Math.floor(seconds / 3600)
    const mins = Math.floor((seconds % 3600) / 60)
    const secs = Math.floor(seconds % 60)
    if (hours > 0) {
      return `${hours}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
    }
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  const changeSpeed = (speed: number) => {
    setPlaybackSpeed(speed)
    if (videoRef.current) {
      videoRef.current.playbackRate = speed
    }
    setShowSettings(false)
  }

  const toggleFullscreen = () => {
    if (!document.fullscreenElement && containerRef.current) {
      containerRef.current.requestFullscreen()
      setIsFullscreen(true)
    } else {
      document.exitFullscreen()
      setIsFullscreen(false)
    }
  }

  const toggleLike = (videoId: string) => {
    setVideos(prev => prev.map(v => {
      if (v.id === videoId) {
        const newLiked = !v.liked
        return {
          ...v,
          liked: newLiked,
          likes: newLiked ? v.likes + 1 : v.likes - 1,
          disliked: false,
          dislikes: v.disliked ? v.dislikes - 1 : v.dislikes
        }
      }
      return v
    }))
  }

  const toggleDislike = (videoId: string) => {
    setVideos(prev => prev.map(v => {
      if (v.id === videoId) {
        const newDisliked = !v.disliked
        return {
          ...v,
          disliked: newDisliked,
          dislikes: newDisliked ? v.dislikes + 1 : v.dislikes - 1,
          liked: false,
          likes: v.liked ? v.likes - 1 : v.likes
        }
      }
      return v
    }))
  }

  const toggleFavorite = (videoId: string) => {
    setVideos(prev => prev.map(v =>
      v.id === videoId ? { ...v, favorited: !v.favorited } : v
    ))
  }

  const playVideo = (video: VideoItem) => {
    if (currentVideo?.id === video.id) return
    setCurrentVideo(video)
    setCurrentTime(0)
    setError(null)
  }

  const nextVideo = () => {
    const currentIndex = filteredVideos.findIndex(v => v.id === currentVideo?.id)
    if (currentIndex < filteredVideos.length - 1 && currentIndex !== -1) {
      playVideo(filteredVideos[currentIndex + 1])
    }
  }

  const previousVideo = () => {
    const currentIndex = filteredVideos.findIndex(v => v.id === currentVideo?.id)
    if (currentIndex > 0) {
      playVideo(filteredVideos[currentIndex - 1])
    }
  }

  const retryLoad = () => {
    if (currentVideo) {
      loadVideo(currentVideo, true)
    }
  }

  // Download current video
  const downloadCurrentVideo = () => {
    if (!currentVideo) return
    
    const link = document.createElement('a')
    link.href = currentVideo.url
    link.download = `${currentVideo.title}.mp4`
    link.target = '_blank'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  // File upload
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file && file.type.startsWith('video/')) {
      setUploadVideoFile(file)
      const fileName = file.name.replace(/\.[^/.]+$/, '')
      setUploadTitle(fileName)
    } else {
      alert('Please select a valid video file')
    }
  }

  const handleThumbnailSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file && file.type.startsWith('image/')) {
      const reader = new FileReader()
      reader.onload = (event) => {
        setUploadThumbnail(event.target?.result as string)
      }
      reader.readAsDataURL(file)
    }
  }

  const uploadVideo = async () => {
    if (!uploadVideoFile) {
      alert('Please select a video file')
      return
    }

    setIsUploading(true)
    
    try {
      const videoUrl = URL.createObjectURL(uploadVideoFile)
      
      const tempVideo = document.createElement('video')
      tempVideo.preload = 'metadata'
      tempVideo.src = videoUrl
      
      const durationSeconds = await new Promise<number>((resolve) => {
        tempVideo.onloadedmetadata = () => {
          resolve(tempVideo.duration)
        }
        tempVideo.onerror = () => {
          resolve(60) // Default 60 seconds if can't read
        }
      })
      
      const minutes = Math.floor(durationSeconds / 60)
      const seconds = Math.floor(durationSeconds % 60)
      const durationFormatted = `${minutes}:${seconds.toString().padStart(2, '0')}`
      
      const newVideo: VideoItem = {
        id: Date.now().toString(),
        title: uploadTitle || 'Uploaded Video',
        description: uploadDescription || 'User uploaded video',
        url: videoUrl,
        thumbnail: uploadThumbnail || `https://picsum.photos/id/${Math.floor(Math.random() * 200) + 1}/300/200`,
        duration: durationFormatted,
        durationSeconds: durationSeconds,
        views: '0',
        likes: 0,
        dislikes: 0,
        category: uploadCategory,
        quality: ['720p'],
        subtitles: false,
        uploadDate: new Date(),
        liked: false,
        disliked: false,
        favorited: false,
        isLocal: true,
      }
      
      setVideos(prev => [newVideo, ...prev])
      
      setUploadTitle('')
      setUploadDescription('')
      setUploadVideoFile(null)
      setUploadThumbnail('')
      setShowUploadModal(false)
      
      playVideo(newVideo)
      
      alert('Video uploaded successfully!')
    } catch (err) {
      console.error('Upload error:', err)
      alert('Error uploading video')
    } finally {
      setIsUploading(false)
    }
  }

  // Import video from URL - FIXED VERSION
  const importVideoFromUrl = async () => {
    if (!videoUrl.trim()) {
      alert('Please enter a valid video URL')
      return
    }

    setIsImportingUrl(true)
    setUrlTestStatus('testing')
    
    try {
      // Validate URL format
      const url = new URL(videoUrl)
      
      // Check if it's a direct video file
      const isDirectVideo = /\.(mp4|webm|ogg|mov|m4v)(\?.*)?$/i.test(videoUrl)
      
      if (!isDirectVideo) {
        const confirmAdd = confirm(
          'This URL does not appear to be a direct video file. ' +
          'It may not play correctly. Do you want to add it anyway?'
        )
        if (!confirmAdd) {
          setIsImportingUrl(false)
          setUrlTestStatus('idle')
          return
        }
      }
      
      // Generate random thumbnail
      const randomThumbnail = `https://picsum.photos/id/${Math.floor(Math.random() * 200) + 1}/300/200`
      
      // Try to get video duration using a temporary video element
      let durationSeconds = 0
      let durationFormatted = '0:00'
      
      // Attempt to load metadata (may fail due to CORS, that's okay)
      const tempVideo = document.createElement('video')
      tempVideo.preload = 'metadata'
      tempVideo.src = videoUrl
      
      try {
        await new Promise<number>((resolve, reject) => {
          const timeout = setTimeout(() => reject(new Error('Timeout')), 5000)
          tempVideo.onloadedmetadata = () => {
            clearTimeout(timeout)
            resolve(tempVideo.duration)
          }
          tempVideo.onerror = () => {
            clearTimeout(timeout)
            reject(new Error('Cannot load metadata'))
          }
        }).then(dur => {
          durationSeconds = dur
          if (durationSeconds > 0 && isFinite(durationSeconds)) {
            const minutes = Math.floor(durationSeconds / 60)
            const secs = Math.floor(durationSeconds % 60)
            durationFormatted = `${minutes}:${secs.toString().padStart(2, '0')}`
          }
        }).catch(() => {
          // If we can't get duration, use default
          durationSeconds = 60
          durationFormatted = '1:00'
        })
      } catch {
        // Use default duration
        durationSeconds = 60
        durationFormatted = '1:00'
      }
      
      const newVideo: VideoItem = {
        id: Date.now().toString(),
        title: urlTitle.trim() || (() => {
          // Extract filename from URL if available
          const urlParts = videoUrl.split('/')
          const lastPart = urlParts[urlParts.length - 1]
          const fileName = lastPart.split('?')[0]
          if (fileName.includes('.')) {
            return fileName.replace(/\.[^/.]+$/, '')
          }
          return 'Imported Video'
        })(),
        description: urlDescription.trim() || `Video imported from URL: ${videoUrl}`,
        url: videoUrl,
        thumbnail: randomThumbnail,
        duration: durationFormatted,
        durationSeconds: durationSeconds,
        views: '0',
        likes: 0,
        dislikes: 0,
        category: urlCategory,
        quality: ['Unknown'],
        subtitles: false,
        uploadDate: new Date(),
        liked: false,
        disliked: false,
        favorited: false,
        isExternalUrl: true,
      }
      
      setVideos(prev => [newVideo, ...prev])
      
      setVideoUrl('')
      setUrlTitle('')
      setUrlDescription('')
      setUrlTestStatus('idle')
      setShowUploadModal(false)
      
      playVideo(newVideo)
      
      alert('Video imported successfully from URL!')
    } catch (err) {
      console.error('Import error:', err)
      setUrlTestStatus('invalid')
      alert('Invalid video URL. Please make sure you entered a valid URL (e.g., https://example.com/video.mp4)')
    } finally {
      setIsImportingUrl(false)
    }
  }

  // Test URL on change
  const handleUrlChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const url = e.target.value
    setVideoUrl(url)
    if (url.trim()) {
      testVideoUrl(url)
    } else {
      setUrlTestStatus('idle')
    }
  }

  // Delete video from playlist
  const deleteVideo = (videoId: string, e: React.MouseEvent) => {
    e.stopPropagation()
    
    const videoToDelete = videos.find(v => v.id === videoId)
    
    if (videoToDelete?.isLocal && videoToDelete.url.startsWith('blob:')) {
      URL.revokeObjectURL(videoToDelete.url)
    }
    
    const newVideos = videos.filter(v => v.id !== videoId)
    setVideos(newVideos)
    
    if (currentVideo?.id === videoId) {
      if (newVideos.length > 0) {
        playVideo(newVideos[0])
      } else {
        setCurrentVideo(null)
      }
    }
  }

  // Voice recognition
  const startVoiceControl = () => {
    const SpeechRecognitionAPI = (window as WindowWithSpeech).webkitSpeechRecognition || 
                                 (window as WindowWithSpeech).SpeechRecognition
    
    if (!SpeechRecognitionAPI) {
      alert('Voice control not supported in this browser')
      return
    }

    if (recognitionRef.current) {
      recognitionRef.current.stop()
    }

    recognitionRef.current = new SpeechRecognitionAPI()
    recognitionRef.current.continuous = false
    recognitionRef.current.interimResults = false
    recognitionRef.current.lang = 'en-US'

    recognitionRef.current.onstart = () => {
      setIsListening(true)
    }

    recognitionRef.current.onresult = (event: SpeechRecognitionEvent) => {
      const command = event.results[0][0].transcript.toLowerCase()
      setTranscript(command)
      
      if (currentVideo) {
        if (command.includes('play') && !command.includes('pause')) {
          if (!isPlaying) togglePlay()
        } else if (command.includes('pause') || command.includes('stop')) {
          if (isPlaying) togglePlay()
        } else if (command.includes('volume up')) {
          setVolume(Math.min(100, volume + 10))
        } else if (command.includes('volume down')) {
          setVolume(Math.max(0, volume - 10))
        } else if (command.includes('mute')) {
          if (!isMuted) toggleMute()
        } else if (command.includes('unmute')) {
          if (isMuted) toggleMute()
        } else if (command.includes('fullscreen')) {
          if (!isFullscreen) toggleFullscreen()
        } else if (command.includes('next video')) {
          nextVideo()
        } else if (command.includes('previous video')) {
          previousVideo()
        } else if (command.includes('like')) {
          if (currentVideo && !currentVideo.liked) toggleLike(currentVideo.id)
        } else if (command.includes('dislike')) {
          if (currentVideo && !currentVideo.disliked) toggleDislike(currentVideo.id)
        } else if (command.includes('download')) {
          downloadCurrentVideo()
        }
      }
    }

    recognitionRef.current.onerror = () => {
      setIsListening(false)
    }

    recognitionRef.current.onend = () => {
      setIsListening(false)
      setTimeout(() => setTranscript(''), 3000)
    }

    recognitionRef.current.start()
  }

  const stopVoiceControl = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop()
    }
    setIsListening(false)
  }

  // Cleanup
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop()
      }
      if (videoRef.current) {
        videoRef.current.pause()
        videoRef.current.src = ''
      }
      if (loadingTimeoutRef.current) {
        clearTimeout(loadingTimeoutRef.current)
      }
      videos.forEach(video => {
        if (video.isLocal && video.url.startsWith('blob:')) {
          URL.revokeObjectURL(video.url)
        }
      })
    }
  }, [videos])

  return (
    <main className="min-h-screen bg-white">
      {/* Header - White/Brown Theme */}
      <header className="border-b border-amber-200 bg-white shadow-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <Link href="/">
              <Button variant="ghost" size="sm" className="text-amber-800 hover:text-amber-900 hover:bg-amber-50">
                <Home className="w-4 h-4 mr-2" />
                Home
              </Button>
            </Link>
            <div className="flex items-center gap-2">
              <Film className="w-5 h-5 text-amber-600" />
              <h1 className="text-2xl font-bold text-amber-800">
                Video Player
              </h1>
              <Tv className="w-5 h-5 text-amber-600" />
            </div>
            <div className="flex gap-2">
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => setShowUploadModal(true)}
                className="border-amber-300 text-amber-700 hover:bg-amber-50"
              >
                <Upload className="w-4 h-4 mr-2" />
                Add Video
              </Button>
              <Button 
                variant={isListening ? "destructive" : "outline"} 
                size="sm"
                onClick={isListening ? stopVoiceControl : startVoiceControl}
                className={!isListening ? "border-amber-300 text-amber-700 hover:bg-amber-50" : ""}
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
        <div className="fixed top-20 left-1/2 transform -translate-x-1/2 z-50">
          <div className="bg-amber-600 text-white px-4 py-2 rounded-full shadow-lg">
            Command: &quot;{transcript}&quot;
          </div>
        </div>
      )}

      {/* Upload/Import Modal - Custom Tabs without shadcn/ui */}
      {showUploadModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <Card className="max-w-md w-full bg-white border-amber-200">
            <CardHeader>
              <CardTitle className="flex items-center justify-between text-amber-800">
                <span>Add Video</span>
                <Button size="sm" variant="ghost" onClick={() => setShowUploadModal(false)} className="text-amber-600">
                  <X className="w-4 h-4" />
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {/* Custom Tab Buttons */}
              <div className="flex gap-2 mb-6 border-b border-amber-200">
                <button
                  onClick={() => setActiveTab('file')}
                  className={`px-4 py-2 text-sm font-medium transition-colors relative ${
                    activeTab === 'file' 
                      ? 'text-amber-600 border-b-2 border-amber-600' 
                      : 'text-gray-500 hover:text-amber-600'
                  }`}
                >
                  Upload File
                </button>
                <button
                  onClick={() => setActiveTab('link')}
                  className={`px-4 py-2 text-sm font-medium transition-colors relative ${
                    activeTab === 'link' 
                      ? 'text-amber-600 border-b-2 border-amber-600' 
                      : 'text-gray-500 hover:text-amber-600'
                  }`}
                >
                  Import URL
                </button>
              </div>
              
              {/* File Upload Tab */}
              {activeTab === 'file' && (
                <div className="space-y-4">
                  <div>
                    <label htmlFor="video-file" className="text-sm font-medium text-gray-700 block mb-2">Video File *</label>
                    <input
                      id="video-file"
                      type="file"
                      ref={fileInputRef}
                      accept="video/*"
                      onChange={handleFileSelect}
                      aria-label="Select video file to upload"
                      title="Select a video file"
                      className="w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-amber-600 file:text-white hover:file:bg-amber-700 cursor-pointer"
                    />
                    {uploadVideoFile && <p className="text-xs text-green-600 mt-1">Selected: {uploadVideoFile.name}</p>}
                  </div>
                  <div>
                    <label htmlFor="upload-title" className="text-sm font-medium text-gray-700 block mb-2">Title</label>
                    <Input 
                      id="upload-title"
                      value={uploadTitle} 
                      onChange={(e) => setUploadTitle(e.target.value)} 
                      placeholder="Video title" 
                      className="bg-white border-gray-300 focus:border-amber-500 focus:ring-amber-500"
                    />
                  </div>
                  <div>
                    <label htmlFor="upload-description" className="text-sm font-medium text-gray-700 block mb-2">Description</label>
                    <Input 
                      id="upload-description"
                      value={uploadDescription} 
                      onChange={(e) => setUploadDescription(e.target.value)} 
                      placeholder="Video description" 
                      className="bg-white border-gray-300 focus:border-amber-500 focus:ring-amber-500"
                    />
                  </div>
                  <div>
                    <label htmlFor="upload-category" className="text-sm font-medium text-gray-700 block mb-2">Category</label>
                    <select 
                      id="upload-category"
                      value={uploadCategory} 
                      onChange={(e) => setUploadCategory(e.target.value)}
                      title="Select video category"
                      aria-label="Video category"
                      className="w-full bg-white border border-gray-300 rounded-md px-3 py-2 text-gray-900 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                    >
                      <option value="Uploaded">Uploaded</option>
                      <option value="Documentary">Documentary</option>
                      <option value="Technology">Technology</option>
                      <option value="Music">Music</option>
                      <option value="Education">Education</option>
                      <option value="Gaming">Gaming</option>
                      <option value="Fitness">Fitness</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="upload-thumbnail" className="text-sm font-medium text-gray-700 block mb-2">Thumbnail (optional)</label>
                    <input 
                      id="upload-thumbnail"
                      type="file" 
                      ref={thumbnailInputRef} 
                      accept="image/*" 
                      onChange={handleThumbnailSelect}
                      aria-label="Select thumbnail image"
                      title="Select a thumbnail image"
                      className="w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-gray-600 file:text-white hover:file:bg-gray-700 cursor-pointer"
                    />
                    {uploadThumbnail && <img src={uploadThumbnail} alt="Thumbnail preview" className="mt-2 w-32 h-20 object-cover rounded" />}
                  </div>
                  <Button className="w-full bg-amber-600 hover:bg-amber-700" onClick={uploadVideo} disabled={isUploading || !uploadVideoFile}>
                    {isUploading ? 'Uploading...' : 'Upload Video'}
                  </Button>
                </div>
              )}
              
              {/* URL Import Tab - FIXED VERSION */}
              {activeTab === 'link' && (
                <div className="space-y-4">
                  <div>
                    <label htmlFor="video-url" className="text-sm font-medium text-gray-700 block mb-2">Video URL *</label>
                    <Input 
                      id="video-url"
                      value={videoUrl} 
                      onChange={handleUrlChange}
                      placeholder="https://example.com/video.mp4" 
                      className={`bg-white border-gray-300 focus:border-amber-500 focus:ring-amber-500 font-mono text-sm ${
                        urlTestStatus === 'valid' ? 'border-green-500 pr-8' : 
                        urlTestStatus === 'invalid' ? 'border-red-500' : ''
                      }`}
                    />
                    <div className="flex items-center gap-2 mt-1">
                      {urlTestStatus === 'testing' && (
                        <span className="text-xs text-amber-600 flex items-center gap-1">
                          <RefreshCw className="w-3 h-3 animate-spin" />
                          Validating URL...
                        </span>
                      )}
                      {urlTestStatus === 'valid' && (
                        <span className="text-xs text-green-600 flex items-center gap-1">
                          <CheckCircle className="w-3 h-3" />
                          URL format is valid
                        </span>
                      )}
                      {urlTestStatus === 'invalid' && (
                        <span className="text-xs text-red-500 flex items-center gap-1">
                          <AlertCircle className="w-3 h-3" />
                          Invalid URL format
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-gray-500 mt-2">
                      Enter a direct link to a video file (MP4, WebM, OGG, MOV).<br/>
                      Examples: *.mp4, *.webm, *.ogg files from cloud storage or direct links.
                    </p>
                  </div>
                  <div>
                    <label htmlFor="url-title" className="text-sm font-medium text-gray-700 block mb-2">Title (optional)</label>
                    <Input 
                      id="url-title"
                      value={urlTitle} 
                      onChange={(e) => setUrlTitle(e.target.value)} 
                      placeholder="Video title" 
                      className="bg-white border-gray-300 focus:border-amber-500 focus:ring-amber-500"
                    />
                  </div>
                  <div>
                    <label htmlFor="url-description" className="text-sm font-medium text-gray-700 block mb-2">Description (optional)</label>
                    <Input 
                      id="url-description"
                      value={urlDescription} 
                      onChange={(e) => setUrlDescription(e.target.value)} 
                      placeholder="Video description" 
                      className="bg-white border-gray-300 focus:border-amber-500 focus:ring-amber-500"
                    />
                  </div>
                  <div>
                    <label htmlFor="url-category" className="text-sm font-medium text-gray-700 block mb-2">Category</label>
                    <select 
                      id="url-category"
                      value={urlCategory} 
                      onChange={(e) => setUrlCategory(e.target.value)}
                      title="Select video category"
                      aria-label="Video category"
                      className="w-full bg-white border border-gray-300 rounded-md px-3 py-2 text-gray-900 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                    >
                      <option value="External">External</option>
                      <option value="Documentary">Documentary</option>
                      <option value="Technology">Technology</option>
                      <option value="Music">Music</option>
                      <option value="Education">Education</option>
                      <option value="Gaming">Gaming</option>
                      <option value="Fitness">Fitness</option>
                    </select>
                  </div>
                  <Button 
                    className="w-full bg-amber-600 hover:bg-amber-700" 
                    onClick={importVideoFromUrl} 
                    disabled={isImportingUrl || !videoUrl.trim() || urlTestStatus === 'invalid'}
                  >
                    {isImportingUrl ? <RefreshCw className="w-4 h-4 mr-2 animate-spin" /> : <LinkIcon className="w-4 h-4 mr-2" />}
                    {isImportingUrl ? 'Importing...' : 'Import from URL'}
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className={`grid ${showPlaylist ? 'grid-cols-1 lg:grid-cols-3' : 'grid-cols-1'} gap-6`}>
          
          {/* Video Player Section */}
          <div className={showPlaylist ? 'lg:col-span-2' : 'col-span-1'}>
            {currentVideo ? (
              <Card className="border-amber-200 bg-white shadow-lg overflow-hidden">
                <div ref={containerRef} className="relative">
                  <video
                    ref={videoRef}
                    className="w-full aspect-video bg-black"
                    onTimeUpdate={handleTimeUpdate}
                    onLoadedMetadata={handleLoadedMetadata}
                    onEnded={nextVideo}
                    onError={() => setError('Failed to load video')}
                    poster={currentVideo.thumbnail}
                    crossOrigin="anonymous"
                  />
                  
                  {isLoading && (
                    <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                      <RefreshCw className="w-8 h-8 animate-spin text-white" />
                    </div>
                  )}
                  
                  {error && (
                    <div className="absolute inset-0 bg-black/70 flex items-center justify-center">
                      <div className="text-center max-w-[80%]">
                        <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-3" />
                        <p className="text-white mb-2 text-sm">{error}</p>
                        <div className="flex gap-2 justify-center">
                          <Button onClick={retryLoad} size="sm">
                            <RefreshCw className="w-4 h-4 mr-2" />
                            Retry
                          </Button>
                          <Button onClick={() => setShowUploadModal(true)} size="sm" variant="outline" className="border-white text-white hover:bg-white/20">
                            <Upload className="w-4 h-4 mr-2" />
                            Add Different Video
                          </Button>
                        </div>
                      </div>
                    </div>
                  )}
                  
                  <CardContent className="p-4 space-y-4">
                    <div className="space-y-2">
                      <input
                        type="range"
                        min="0"
                        max={duration || 0}
                        value={currentTime}
                        onChange={handleProgressChange}
                        aria-label="Video seek bar"
                        className="w-full h-1 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-amber-600"
                      />
                      <div className="flex justify-between text-xs text-gray-500">
                        <span>{formatTime(currentTime)}</span>
                        <span>{formatTime(duration)}</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between flex-wrap gap-4">
                      <div className="flex items-center gap-2">
                        <Button size="icon" variant="ghost" onClick={previousVideo} className="text-amber-700 hover:text-amber-900 hover:bg-amber-50">
                          <SkipBack className="w-4 h-4" />
                        </Button>
                        <Button
                          size="icon"
                          className="h-12 w-12 bg-amber-600 hover:bg-amber-700 text-white"
                          onClick={togglePlay}
                        >
                          {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-1" />}
                        </Button>
                        <Button size="icon" variant="ghost" onClick={nextVideo} className="text-amber-700 hover:text-amber-900 hover:bg-amber-50">
                          <SkipForward className="w-4 h-4" />
                        </Button>
                      </div>

                      <div className="flex items-center gap-2">
                        <Button size="icon" variant="ghost" onClick={toggleMute} className="text-amber-700 hover:text-amber-900 hover:bg-amber-50">
                          {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                        </Button>
                        <input
                          type="range"
                          min="0"
                          max="100"
                          value={volume}
                          onChange={handleVolumeChange}
                          aria-label="Volume control"
                          className="w-24 h-1 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-amber-600"
                        />
                      </div>

                      <div className="flex items-center gap-2">
                        <Button size="icon" variant="ghost" onClick={downloadCurrentVideo} className="text-amber-700 hover:text-amber-900 hover:bg-amber-50">
                          <Download className="w-4 h-4" />
                        </Button>
                        <Button size="icon" variant="ghost" onClick={toggleFullscreen} className="text-amber-700 hover:text-amber-900 hover:bg-amber-50">
                          {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
                        </Button>
                        <div className="relative">
                          <Button size="icon" variant="ghost" onClick={() => setShowSettings(!showSettings)} className="text-amber-700 hover:text-amber-900 hover:bg-amber-50">
                            <Settings className="w-4 h-4" />
                          </Button>
                          {showSettings && (
                            <div className="absolute bottom-full right-0 mb-2 w-48 bg-white rounded-lg shadow-xl border border-amber-200 z-10">
                              <div className="p-2">
                                <p className="text-xs font-semibold text-gray-600 mb-2">Playback Speed</p>
                                {[0.5, 0.75, 1, 1.25, 1.5, 2].map(speed => (
                                  <button
                                    key={speed}
                                    onClick={() => changeSpeed(speed)}
                                    className={`w-full text-left px-2 py-1 text-sm rounded hover:bg-amber-50 ${
                                      playbackSpeed === speed ? 'text-amber-600 font-semibold' : 'text-gray-700'
                                    }`}
                                  >
                                    {speed}x
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="border-t border-amber-200 pt-4">
                      <div className="flex items-start justify-between">
                        <div>
                          <h2 className="text-xl font-bold text-gray-800">{currentVideo.title}</h2>
                          <p className="text-sm text-gray-600 mt-1">{currentVideo.description}</p>
                          <div className="flex gap-4 text-xs text-gray-500 mt-2">
                            <span>{currentVideo.views} views</span>
                            <span>{currentVideo.category}</span>
                            <span>{currentVideo.uploadDate.toLocaleDateString()}</span>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <Button size="sm" variant="ghost" onClick={() => toggleLike(currentVideo.id)} className={currentVideo.liked ? 'text-blue-500' : 'text-gray-600'}>
                            <ThumbsUp className="w-4 h-4 mr-1" />
                            {currentVideo.likes}
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => toggleDislike(currentVideo.id)} className={currentVideo.disliked ? 'text-red-500' : 'text-gray-600'}>
                            <ThumbsDown className="w-4 h-4 mr-1" />
                            {currentVideo.dislikes}
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => toggleFavorite(currentVideo.id)} className="text-gray-600">
                            <Heart className={`w-4 h-4 ${currentVideo.favorited ? 'fill-red-500 text-red-500' : ''}`} />
                          </Button>
                          <Button size="sm" variant="ghost" onClick={downloadCurrentVideo} className="text-gray-600">
                            <Download className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </div>
              </Card>
            ) : (
              <Card className="border-amber-200 bg-white shadow-lg">
                <CardContent className="p-12 text-center">
                  <Film className="w-16 h-16 mx-auto text-amber-300 mb-4" />
                  <p className="text-gray-500">No video selected</p>
                  <p className="text-sm text-gray-400 mt-2">Add a video by uploading a file or pasting a URL</p>
                  <Button className="mt-4 bg-amber-600 hover:bg-amber-700" onClick={() => setShowUploadModal(true)}>
                    <Upload className="w-4 h-4 mr-2" />
                    Add Video
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Playlist Section */}
          {showPlaylist && (
            <div>
              <Card className="border-amber-200 bg-white shadow-lg h-full">
                <CardHeader>
                  <CardTitle className="flex items-center justify-between text-amber-800">
                    <div className="flex items-center gap-2">
                      <ListVideo className="w-5 h-5 text-amber-600" />
                      Playlist ({filteredVideos.length})
                    </div>
                    <Button size="sm" variant="ghost" onClick={() => setShowPlaylist(false)} className="text-amber-600">
                      <X className="w-4 h-4" />
                    </Button>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4 mb-4">
                    <div className="relative">
                      <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                      <Input 
                        placeholder="Search videos..." 
                        value={searchQuery} 
                        onChange={(e) => setSearchQuery(e.target.value)} 
                        className="pl-9 bg-white border-gray-300 focus:border-amber-500 focus:ring-amber-500"
                      />
                    </div>
                    
                    <div className="flex gap-2 flex-wrap">
                      <Button variant={showFavoritesOnly ? 'default' : 'outline'} size="sm" onClick={() => setShowFavoritesOnly(!showFavoritesOnly)} className={showFavoritesOnly ? 'bg-amber-600 hover:bg-amber-700' : 'border-amber-300 text-amber-700 hover:bg-amber-50'}>
                        <Heart className="w-4 h-4 mr-1" />
                        Favorites
                      </Button>
                      {categories.map(cat => (
                        <Button 
                          key={cat} 
                          variant={selectedCategory === cat ? 'default' : 'outline'} 
                          size="sm" 
                          onClick={() => setSelectedCategory(cat)}
                          className={selectedCategory === cat ? 'bg-amber-600 hover:bg-amber-700' : 'border-amber-300 text-amber-700 hover:bg-amber-50'}
                        >
                          {cat}
                        </Button>
                      ))}
                    </div>

                    <div className="flex gap-2">
                      <Button variant={viewMode === 'grid' ? 'default' : 'outline'} size="sm" className={`flex-1 ${viewMode === 'grid' ? 'bg-amber-600 hover:bg-amber-700' : 'border-amber-300 text-amber-700 hover:bg-amber-50'}`} onClick={() => setViewMode('grid')}>
                        <Monitor className="w-4 h-4 mr-1" />
                        Grid
                      </Button>
                      <Button variant={viewMode === 'list' ? 'default' : 'outline'} size="sm" className={`flex-1 ${viewMode === 'list' ? 'bg-amber-600 hover:bg-amber-700' : 'border-amber-300 text-amber-700 hover:bg-amber-50'}`} onClick={() => setViewMode('list')}>
                        <ListVideo className="w-4 h-4 mr-1" />
                        List
                      </Button>
                    </div>
                  </div>

                  <div className="space-y-2 max-h-[500px] overflow-y-auto">
                    {filteredVideos.length === 0 ? (
                      <div className="text-center py-8">
                        <AlertCircle className="w-12 h-12 mx-auto text-gray-400 mb-3" />
                        <p className="text-gray-500">No videos found</p>
                      </div>
                    ) : viewMode === 'grid' ? (
                      <div className="grid grid-cols-2 gap-2">
                        {filteredVideos.map((video) => (
                          <div key={video.id} className={`cursor-pointer rounded-lg overflow-hidden transition-all bg-white border ${currentVideo?.id === video.id ? 'border-amber-500 ring-2 ring-amber-500' : 'border-amber-200 hover:border-amber-300'}`} onClick={() => playVideo(video)}>
                            <img src={video.thumbnail} alt={video.title} className="w-full h-24 object-cover" />
                            <div className="p-2">
                              <p className="text-xs font-medium text-gray-800 truncate">{video.title}</p>
                              <div className="flex justify-between items-center mt-1">
                                <p className="text-xs text-gray-500">{video.duration}</p>
                                <div className="flex gap-1">
                                  <Button size="icon" variant="ghost" className="h-6 w-6" onClick={(e) => { e.stopPropagation(); toggleFavorite(video.id) }}>
                                    <Heart className={`w-3 h-3 ${video.favorited ? 'fill-red-500 text-red-500' : 'text-gray-500'}`} />
                                  </Button>
                                  <Button size="icon" variant="ghost" className="h-6 w-6 text-red-500 hover:text-red-700" onClick={(e) => deleteVideo(video.id, e)}>
                                    <Trash2 className="w-3 h-3" />
                                  </Button>
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      filteredVideos.map((video) => (
                        <div key={video.id} className={`p-3 rounded-lg cursor-pointer transition-all border ${currentVideo?.id === video.id ? 'bg-amber-50 border-amber-500' : 'bg-white border-amber-200 hover:border-amber-300'}`} onClick={() => playVideo(video)}>
                          <div className="flex gap-3">
                            <img src={video.thumbnail} alt={video.title} className="w-20 h-14 rounded object-cover" />
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium text-gray-800 truncate">{video.title}</p>
                              <div className="flex gap-2 text-xs text-gray-500 mt-1">
                                <span>{video.duration}</span>
                                <span>{video.views}</span>
                              </div>
                              <p className="text-xs text-gray-400 truncate">{video.category}</p>
                            </div>
                            <div className="flex gap-1">
                              <Button size="icon" variant="ghost" className="h-8 w-8" onClick={(e) => { e.stopPropagation(); toggleFavorite(video.id) }}>
                                <Heart className={`w-4 h-4 ${video.favorited ? 'fill-red-500 text-red-500' : 'text-gray-500'}`} />
                              </Button>
                              <Button size="icon" variant="ghost" className="h-8 w-8 text-red-500 hover:text-red-700" onClick={(e) => deleteVideo(video.id, e)}>
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </div>

        {!showPlaylist && (
          <Button className="fixed bottom-4 right-4 bg-amber-600 hover:bg-amber-700" onClick={() => setShowPlaylist(true)}>
            <ListVideo className="w-4 h-4 mr-2" />
            Show Playlist
          </Button>
        )}

        <Card className="mt-6 border-amber-200 bg-white shadow-lg">
          <CardHeader className="py-3">
            <CardTitle className="flex items-center gap-2 text-sm text-amber-800">
              <Mic className="w-4 h-4 text-amber-600" />
              Voice Commands & Features
            </CardTitle>
          </CardHeader>
          <CardContent className="py-0 pb-3">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs text-gray-600">
              <p>• &quot;Play/Pause&quot;</p>
              <p>• &quot;Volume up/down&quot;</p>
              <p>• &quot;Mute/Unmute&quot;</p>
              <p>• &quot;Fullscreen&quot;</p>
              <p>• &quot;Next/Previous video&quot;</p>
              <p>• &quot;Like/Dislike&quot;</p>
              <p>• &quot;Download&quot; (voice)</p>
              <p>• Upload files or paste URL links</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </main>
  )
}