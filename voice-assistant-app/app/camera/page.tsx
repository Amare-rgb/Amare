'use client'

import { useRef, useState, useEffect, useCallback } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { 
  Home, Camera, CameraOff, Download, RefreshCw, Image as ImageIcon, 
  Trash2, Mic, MicOff, CheckCircle2, AlertCircle, Grid3x3, 
  ZoomIn, ZoomOut, Sun, SunMoon, FlipHorizontal,
  Star, Copy, Film, Aperture
} from 'lucide-react'
import Link from 'next/link'
import Webcam from 'react-webcam'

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

interface CapturedImage {
  id: string
  src: string
  timestamp: Date
  liked: boolean
}

interface SavedImage {
  id: string
  src: string
  timestamp: string
  liked: boolean
}

export default function CameraPage() {
  const webcamRef = useRef<Webcam>(null)
  const [isActive, setIsActive] = useState(false)
  const [capturedImages, setCapturedImages] = useState<CapturedImage[]>([])
  const [error, setError] = useState<string | null>(null)
  const [isListening, setIsListening] = useState(false)
  const [transcript, setTranscript] = useState('')
  const [voiceFeedback, setVoiceFeedback] = useState('')
  const [showSuccess, setShowSuccess] = useState(false)
  const [successMessage, setSuccessMessage] = useState('')
  const [zoom, setZoom] = useState(1)
  const [brightness, setBrightness] = useState(100)
  const [gridEnabled, setGridEnabled] = useState(false)
  const [mirrorEnabled, setMirrorEnabled] = useState(true)
  const [countdownActive, setCountdownActive] = useState(false)
  const [countdownValue, setCountdownValue] = useState(0)
  const [burstMode, setBurstMode] = useState(false)
  const [selectedImageId, setSelectedImageId] = useState<string | null>(null)

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null)
  const zoomSliderRef = useRef<HTMLInputElement>(null)
  const brightnessSliderRef = useRef<HTMLInputElement>(null)

  // Display temporary success message
  const showTempSuccess = useCallback((message: string) => {
    setSuccessMessage(message)
    setShowSuccess(true)
    setTimeout(() => setShowSuccess(false), 2000)
  }, [])

  // Load saved images from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem('camera_captured_images')
    if (saved) {
      try {
        const parsed: SavedImage[] = JSON.parse(saved)
        setCapturedImages(parsed.map((img) => ({
          ...img,
          timestamp: new Date(img.timestamp)
        })))
      } catch (error) {
        console.error('Failed to parse saved images:', error)
      }
    }
  }, [])

  // Save images to localStorage when updated
  useEffect(() => {
    if (capturedImages.length > 0) {
      localStorage.setItem('camera_captured_images', JSON.stringify(capturedImages))
    } else if (capturedImages.length === 0) {
      localStorage.removeItem('camera_captured_images')
    }
  }, [capturedImages])

  const startCamera = useCallback(async () => {
    try {
      setIsActive(true)
      setError(null)
      showTempSuccess('Camera started')
    } catch {
      setError('Failed to access camera. Please check permissions.')
    }
  }, [showTempSuccess])

  const stopCamera = useCallback(() => {
    setIsActive(false)
    showTempSuccess('Camera stopped')
  }, [showTempSuccess])

  const performCapture = useCallback(() => {
    if (webcamRef.current) {
      const imageSrc = webcamRef.current.getScreenshot()
      if (imageSrc) {
        const newImage: CapturedImage = {
          id: Date.now().toString(),
          src: imageSrc,
          timestamp: new Date(),
          liked: false
        }
        setCapturedImages(prev => [newImage, ...prev])
        showTempSuccess('Photo captured!')
        return true
      }
    }
    setError('Failed to capture photo')
    setTimeout(() => setError(null), 2000)
    return false
  }, [showTempSuccess])

  const captureWithCountdown = useCallback(async (seconds: number = 3) => {
    setCountdownActive(true)
    for (let i = seconds; i > 0; i--) {
      setCountdownValue(i)
      await new Promise(resolve => setTimeout(resolve, 1000))
    }
    setCountdownValue(0)
    setCountdownActive(false)
    performCapture()
  }, [performCapture])

  const capturePhoto = useCallback(() => {
    if (burstMode) {
      let count = 0
      const interval = setInterval(() => {
        performCapture()
        count++
        if (count >= 5) {
          clearInterval(interval)
          showTempSuccess('Burst complete! 5 photos taken')
        }
      }, 300)
    } else {
      performCapture()
    }
  }, [burstMode, performCapture, showTempSuccess])

  const downloadPhoto = useCallback((image: CapturedImage) => {
    const link = document.createElement('a')
    link.href = image.src
    link.download = `camera-${image.timestamp.toISOString().slice(0, 19).replace(/:/g, '-')}.png`
    link.click()
    showTempSuccess('Photo downloaded')
  }, [showTempSuccess])

  const deletePhoto = useCallback((id: string) => {
    setCapturedImages(prev => prev.filter(img => img.id !== id))
    if (selectedImageId === id) setSelectedImageId(null)
    showTempSuccess('Photo deleted')
  }, [selectedImageId, showTempSuccess])

  const deleteAllPhotos = useCallback(() => {
    if (capturedImages.length > 0 && confirm('Delete all photos?')) {
      setCapturedImages([])
      setSelectedImageId(null)
      showTempSuccess('All photos deleted')
    }
  }, [capturedImages.length, showTempSuccess])

  const toggleLike = useCallback((id: string) => {
    setCapturedImages(prev => prev.map(img =>
      img.id === id ? { ...img, liked: !img.liked } : img
    ))
    const img = capturedImages.find(i => i.id === id)
    showTempSuccess(img?.liked ? 'Removed from favorites' : 'Added to favorites')
  }, [capturedImages, showTempSuccess])

  const copyToClipboard = useCallback(async (src: string) => {
    try {
      const response = await fetch(src)
      const blob = await response.blob()
      await navigator.clipboard.write([
        new ClipboardItem({
          [blob.type]: blob
        })
      ])
      showTempSuccess('Copied to clipboard!')
    } catch {
      setError('Failed to copy')
      setTimeout(() => setError(null), 2000)
    }
  }, [showTempSuccess])

  const selectedImage = capturedImages.find(img => img.id === selectedImageId)

  // Voice Recognition
  const startVoiceControl = useCallback(() => {
    const SpeechRecognitionAPI = (window as WindowWithSpeech).webkitSpeechRecognition || 
                                 (window as WindowWithSpeech).SpeechRecognition
    
    if (!SpeechRecognitionAPI) {
      setError('Voice control not supported in this browser. Try Chrome, Edge, or Safari.')
      setTimeout(() => setError(null), 3000)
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
        setTranscript(command)
        setVoiceFeedback(`🗣️ "${finalTranscript}"`)
        setTimeout(() => setVoiceFeedback(''), 2000)

        // Camera control commands
        if (command.includes('start camera') || command.includes('turn on camera') || command === 'camera on') {
          if (!isActive) startCamera()
          else showTempSuccess('Camera already on')
        }
        else if (command.includes('stop camera') || command.includes('turn off camera') || command === 'camera off') {
          if (isActive) stopCamera()
          else showTempSuccess('Camera already off')
        }
        // Capture commands
        else if (command.includes('capture') || command.includes('take photo') || command.includes('take picture') || command === 'shoot') {
          if (isActive) capturePhoto()
          else showTempSuccess('Start camera first')
        }
        else if (command.includes('countdown') || command.includes('timer')) {
          if (isActive) captureWithCountdown(3)
          else showTempSuccess('Start camera first')
        }
        else if (command.includes('burst') || command.includes('burst mode')) {
          setBurstMode(prev => !prev)
          showTempSuccess(burstMode ? 'Burst mode off' : 'Burst mode on - will take 5 photos')
        }
        // Zoom commands
        else if (command.includes('zoom in')) {
          setZoom(prev => Math.min(2, prev + 0.1))
          showTempSuccess(`Zoom ${Math.round((zoom + 0.1) * 100)}%`)
        }
        else if (command.includes('zoom out')) {
          setZoom(prev => Math.max(0.5, prev - 0.1))
          showTempSuccess(`Zoom ${Math.round((zoom - 0.1) * 100)}%`)
        }
        else if (command.match(/zoom (\d+)/)) {
          const match = command.match(/zoom (\d+)/)
          if (match) {
            const newZoom = parseInt(match[1]) / 100
            if (!isNaN(newZoom) && newZoom >= 0.5 && newZoom <= 2) {
              setZoom(newZoom)
              showTempSuccess(`Zoom ${match[1]}%`)
            }
          }
        }
        // Settings commands
        else if (command.includes('grid') || command.includes('show grid')) {
          setGridEnabled(prev => !prev)
          showTempSuccess(gridEnabled ? 'Grid off' : 'Grid on')
        }
        else if (command.includes('mirror') || command.includes('flip')) {
          setMirrorEnabled(prev => !prev)
          showTempSuccess(mirrorEnabled ? 'Mirror off' : 'Mirror on')
        }
        else if (command.includes('brightness up') || command.includes('brighter')) {
          setBrightness(prev => Math.min(200, prev + 10))
          showTempSuccess(`Brightness ${Math.min(200, brightness + 10)}%`)
        }
        else if (command.includes('brightness down') || command.includes('darker')) {
          setBrightness(prev => Math.max(50, prev - 10))
          showTempSuccess(`Brightness ${Math.max(50, brightness - 10)}%`)
        }
        // Photo management
        else if (command.includes('delete last') || command.includes('remove last photo')) {
          if (capturedImages.length > 0) {
            deletePhoto(capturedImages[0].id)
          } else {
            showTempSuccess('No photos to delete')
          }
        }
        else if (command.includes('delete all') || command.includes('clear all photos')) {
          deleteAllPhotos()
        }
        else if (command.includes('download last') || command.includes('save last photo')) {
          if (capturedImages.length > 0) {
            downloadPhoto(capturedImages[0])
          } else {
            showTempSuccess('No photos to download')
          }
        }
        else if (command.includes('like') || command.includes('favorite')) {
          if (capturedImages.length > 0) {
            toggleLike(capturedImages[0].id)
          } else {
            showTempSuccess('No photos to like')
          }
        }
        // Gallery navigation
        else if (command.includes('show gallery') || command.includes('show photos')) {
          const galleryElement = document.getElementById('gallery-section')
          galleryElement?.scrollIntoView({ behavior: 'smooth' })
          showTempSuccess('Scrolling to gallery')
        }
        else if (command.includes('history') || command.includes('past photos')) {
          showTempSuccess(`${capturedImages.length} photos in gallery`)
        }
        // Help
        else if (command.includes('help') || command === 'what can I say') {
          setVoiceFeedback('📸 Say: Start camera, Stop camera, Take photo, Countdown, Zoom in/out, Grid on/off, Mirror, Delete last, Delete all, Download last, Like')
          setTimeout(() => setVoiceFeedback(''), 4000)
        }
        else {
          showTempSuccess(`Command: "${finalTranscript}"`)
        }
      }
    }

    recognitionRef.current.onerror = (event: SpeechRecognitionErrorEvent) => {
      console.error('Speech error:', event.error)
      setIsListening(false)
      if (event.error === 'not-allowed') {
        setError('Microphone access denied')
        setTimeout(() => setError(null), 3000)
      } else {
        setVoiceFeedback('🎤 Voice command failed. Try again.')
        setTimeout(() => setVoiceFeedback(''), 2000)
      }
    }

    recognitionRef.current.onend = () => {
      setIsListening(false)
      setTimeout(() => {
        if (transcript) setTranscript('')
      }, 1000)
    }

    try {
      recognitionRef.current.start()
    } catch (error) {
      console.error('Failed to start:', error)
      setError('Could not start voice recognition')
      setTimeout(() => setError(null), 2000)
    }
  }, [isActive, capturedImages, zoom, brightness, gridEnabled, mirrorEnabled, burstMode, startCamera, stopCamera, capturePhoto, captureWithCountdown, deletePhoto, deleteAllPhotos, downloadPhoto, toggleLike, showTempSuccess, transcript])

  const stopVoiceControl = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop()
      } catch (error) {
        console.error('Error stopping voice control:', error)
      }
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
        } catch (error) {
          console.error('Error stopping recognition:', error)
        }
      }
    }
  }, [])

  const videoConstraints = {
    facingMode: 'user',
    aspectRatio: 16/9
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900/20 to-slate-900">
      {/* Notifications */}
      {showSuccess && (
        <div className="fixed top-20 left-1/2 transform -translate-x-1/2 z-50 animate-in fade-in slide-in-from-top-2 duration-300">
          <div className="bg-green-600 text-white px-4 py-2 rounded-full shadow-lg flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            {successMessage}
          </div>
        </div>
      )}

      {error && (
        <div className="fixed top-20 left-1/2 transform -translate-x-1/2 z-50 animate-in fade-in slide-in-from-top-2 duration-300">
          <div className="bg-red-600 text-white px-4 py-2 rounded-full shadow-lg flex items-center gap-2">
            <AlertCircle className="w-4 h-4" />
            {error}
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

      {countdownActive && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center">
          <div className="text-8xl font-bold text-white animate-ping">
            {countdownValue}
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
              <Aperture className="w-5 h-5 text-blue-400" />
              <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
                Camera Studio
              </h1>
              <Film className="w-5 h-5 text-cyan-400" />
            </div>
            <div className="flex gap-2">
              <Button
                variant={isListening ? "destructive" : "default"}
                size="sm"
                onClick={isListening ? stopVoiceControl : startVoiceControl}
                className={isListening ? "animate-pulse" : ""}
              >
                {isListening ? <MicOff className="w-4 h-4 mr-2" /> : <Mic className="w-4 h-4 mr-2" />}
                {isListening ? 'Stop' : 'Voice Control'}
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Camera Section */}
          <div className="lg:col-span-2">
            <Card className="border-slate-700/50 bg-slate-800/30 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Camera className="w-5 h-5 text-blue-400" />
                    Camera Control
                  </div>
                  <div className="flex gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => setGridEnabled(!gridEnabled)}
                      title="Toggle Grid"
                      aria-label="Toggle grid overlay"
                    >
                      <Grid3x3 className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => setMirrorEnabled(!mirrorEnabled)}
                      title="Toggle Mirror"
                      aria-label="Toggle mirror mode"
                    >
                      <FlipHorizontal className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => setBurstMode(!burstMode)}
                      title={burstMode ? "Burst Mode On" : "Burst Mode Off"}
                      aria-label={burstMode ? "Turn burst mode off" : "Turn burst mode on"}
                    >
                      <span className={`text-xs font-bold ${burstMode ? 'text-red-400' : 'text-slate-400'}`}>
                        {burstMode ? '5x' : 'Burst'}
                      </span>
                    </Button>
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div 
                  className="bg-black rounded-lg overflow-hidden aspect-video relative"
                  style={{ filter: `brightness(${brightness}%)` }}
                >
                  {isActive ? (
                    <div className="relative w-full h-full">
                      <Webcam
                        ref={webcamRef}
                        screenshotFormat="image/png"
                        videoConstraints={videoConstraints}
                        className={`w-full h-full object-cover ${mirrorEnabled ? 'scale-x-[-1]' : ''}`}
                        style={{ transform: `scale(${zoom})` }}
                        mirrored={mirrorEnabled}
                        aria-label="Camera view"
                      />
                      {gridEnabled && (
                        <div className="absolute inset-0 pointer-events-none">
                          <div className="absolute top-1/3 left-0 right-0 h-px bg-white/30"></div>
                          <div className="absolute top-2/3 left-0 right-0 h-px bg-white/30"></div>
                          <div className="absolute left-1/3 top-0 bottom-0 w-px bg-white/30"></div>
                          <div className="absolute left-2/3 top-0 bottom-0 w-px bg-white/30"></div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="text-center">
                        <CameraOff className="w-16 h-16 mx-auto text-slate-600 mb-4" />
                        <p className="text-slate-400">Camera is off</p>
                        <p className="text-sm text-slate-500">Click &quot;Start Camera&quot; to begin</p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Controls */}
                <div className="flex flex-wrap gap-2 mt-4">
                  {!isActive ? (
                    <Button onClick={startCamera} className="flex-1">
                      <Camera className="w-4 h-4 mr-2" />
                      Start Camera
                    </Button>
                  ) : (
                    <>
                      <Button onClick={capturePhoto} className="flex-1 bg-green-600 hover:bg-green-700">
                        <Camera className="w-4 h-4 mr-2" />
                        {burstMode ? 'Burst (5x)' : 'Capture'}
                      </Button>
                      <Button onClick={() => captureWithCountdown(3)} variant="outline">
                        <RefreshCw className="w-4 h-4 mr-2" />
                        3s
                      </Button>
                      <Button onClick={stopCamera} variant="destructive">
                        <CameraOff className="w-4 h-4 mr-2" />
                        Stop
                      </Button>
                    </>
                  )}
                </div>

                {/* Zoom and Brightness sliders */}
                {isActive && (
                  <div className="mt-4 space-y-3">
                    <div className="flex items-center gap-2">
                      <ZoomOut className="w-4 h-4 text-slate-400" aria-hidden="true" />
                      <label htmlFor="zoom-slider" className="sr-only">Zoom level</label>
                      <input
                        id="zoom-slider"
                        ref={zoomSliderRef}
                        type="range"
                        min="50"
                        max="200"
                        step="5"
                        value={zoom * 100}
                        onChange={(e) => setZoom(parseInt(e.target.value) / 100)}
                        className="flex-1 h-1 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-blue-500"
                        aria-label="Zoom control"
                        title="Adjust camera zoom"
                      />
                      <ZoomIn className="w-4 h-4 text-slate-400" aria-hidden="true" />
                      <span className="text-xs text-slate-400 w-12" aria-live="polite">{Math.round(zoom * 100)}%</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Sun className="w-4 h-4 text-slate-400" aria-hidden="true" />
                      <label htmlFor="brightness-slider" className="sr-only">Brightness level</label>
                      <input
                        id="brightness-slider"
                        ref={brightnessSliderRef}
                        type="range"
                        min="50"
                        max="200"
                        step="5"
                        value={brightness}
                        onChange={(e) => setBrightness(parseInt(e.target.value))}
                        className="flex-1 h-1 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-blue-500"
                        aria-label="Brightness control"
                        title="Adjust camera brightness"
                      />
                      <SunMoon className="w-4 h-4 text-slate-400" aria-hidden="true" />
                      <span className="text-xs text-slate-400 w-12" aria-live="polite">{brightness}%</span>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Gallery Section */}
          <div id="gallery-section">
            <Card className="border-slate-700/50 bg-slate-800/30 backdrop-blur-sm h-full">
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ImageIcon className="w-5 h-5 text-purple-400" />
                    Gallery ({capturedImages.length})
                  </div>
                  {capturedImages.length > 0 && (
                    <Button variant="ghost" size="sm" onClick={deleteAllPhotos} aria-label="Delete all photos">
                      <Trash2 className="w-4 h-4 text-red-400" />
                    </Button>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3 max-h-[500px] overflow-y-auto">
                  {capturedImages.length === 0 ? (
                    <div className="text-center py-8">
                      <ImageIcon className="w-12 h-12 mx-auto text-slate-600 mb-3" />
                      <p className="text-slate-500">No photos yet</p>
                      <p className="text-sm text-slate-600 mt-2">Click &quot;Capture Photo&quot; or say &quot;Take photo&quot;</p>
                    </div>
                  ) : (
                    capturedImages.map((img, idx) => (
                      <div
                        key={img.id}
                        className={`bg-slate-700/30 rounded-lg overflow-hidden transition-all cursor-pointer ${
                          selectedImageId === img.id ? 'ring-2 ring-blue-500' : ''
                        }`}
                        onClick={() => setSelectedImageId(selectedImageId === img.id ? null : img.id)}
                      >
                        <img src={img.src} alt={`Photo ${idx + 1}`} className="w-full h-32 object-cover" />
                        <div className="p-2">
                          <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
                            <span>{img.timestamp.toLocaleTimeString()}</span>
                            <button 
                              onClick={(e) => {
                                e.stopPropagation()
                                toggleLike(img.id)
                              }} 
                              aria-label={img.liked ? "Remove from favorites" : "Add to favorites"}
                              className="hover:scale-110 transition-transform"
                            >
                              <Star className={`w-3 h-3 ${img.liked ? 'fill-yellow-500 text-yellow-500' : ''}`} />
                            </button>
                          </div>
                          <div className="flex gap-2">
                            <Button size="sm" variant="outline" className="flex-1" onClick={() => downloadPhoto(img)}>
                              <Download className="w-3 h-3 mr-1" />
                              Save
                            </Button>
                            <Button size="sm" variant="outline" onClick={() => copyToClipboard(img.src)} aria-label="Copy to clipboard">
                              <Copy className="w-3 h-3" />
                            </Button>
                            <Button size="sm" variant="destructive" onClick={() => deletePhoto(img.id)} aria-label="Delete photo">
                              <Trash2 className="w-3 h-3" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Selected Image Preview */}
                {selectedImage && (
                  <div className="mt-4 pt-4 border-t border-slate-700">
                    <p className="text-xs text-slate-400 mb-2">Selected Photo</p>
                    <img src={selectedImage.src} alt="Selected photo preview" className="w-full rounded-lg" />
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Voice Commands Help */}
        <Card className="mt-6 border-slate-700/50 bg-slate-800/30">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Mic className="w-5 h-5 text-yellow-400" />
              Voice Commands for Camera
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              {[
                'Start camera', 'Stop camera', 'Take photo', 'Countdown',
                'Zoom in', 'Zoom out', 'Grid on/off', 'Mirror on/off',
                'Burst mode', 'Delete last', 'Delete all', 'Download last',
                'Like', 'Show gallery', 'Brighter', 'Darker'
              ].map((cmd) => (
                <div key={cmd} className="px-3 py-2 bg-slate-700/30 rounded-lg text-sm text-slate-300 text-center hover:bg-slate-700/50 transition-colors">
                  “{cmd}”
                </div>
              ))}
            </div>
            <p className="text-xs text-slate-400 text-center mt-4">
              🎤 Click Voice Control and speak naturally. Say &quot;Help&quot; for all commands.
            </p>
          </CardContent>
        </Card>
      </div>
    </main>
  )
}