'use client'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  Home, Play, Pause, Volume2, SkipBack, SkipForward,
  Heart, Repeat, Shuffle, ListMusic, Mic, MicOff,
  Search, Plus, Trash2, VolumeX, Clock,
  Headphones, Radio, Disc3, AlertCircle, CheckCircle2,
  Upload, Download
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
  onstart: (() => void) | null
  onresult: ((event: SpeechRecognitionEvent) => void) | null
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null
  onend: (() => void) | null
}

interface WindowWithSpeech extends Window {
  webkitSpeechRecognition?: new () => SpeechRecognitionInstance
  SpeechRecognition?: new () => SpeechRecognitionInstance
}

interface AudioTrack {
  id: string
  title: string
  artist: string
  album: string
  duration: string
  durationSeconds: number
  url: string
  coverArt: string
  liked: boolean
  file?: File
}

// Default demo tracks
const defaultTracks: AudioTrack[] = [
  {
    id: '1',
    title: 'Midnight Dreams',
    artist: 'Electronic Waves',
    album: 'Night Sessions',
    duration: '3:45',
    durationSeconds: 225,
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
    coverArt: 'https://picsum.photos/id/100/200/200',
    liked: false,
  },
  {
    id: '2',
    title: 'Ocean Breeze',
    artist: 'Calm Waters',
    album: 'Relaxation',
    duration: '4:20',
    durationSeconds: 260,
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3',
    coverArt: 'https://picsum.photos/id/101/200/200',
    liked: false,
  },
  {
    id: '3',
    title: 'Urban Nights',
    artist: 'City Lights',
    album: 'Metropolis',
    duration: '5:10',
    durationSeconds: 310,
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3',
    coverArt: 'https://picsum.photos/id/102/200/200',
    liked: false,
  },
]

export default function AudioPage() {
  const [tracks, setTracks] = useState<AudioTrack[]>(defaultTracks)
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [volume, setVolume] = useState(70)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [isShuffle, setIsShuffle] = useState(false)
  const [isRepeat, setIsRepeat] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [showPlaylist, setShowPlaylist] = useState(true)
  const [isListening, setIsListening] = useState(false)
  const [transcript, setTranscript] = useState('')
  const [voiceFeedback, setVoiceFeedback] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [showSuccess, setShowSuccess] = useState(false)
  const [successMessage, setSuccessMessage] = useState('')
  const [uploading, setUploading] = useState(false)

  const audioRef = useRef<HTMLAudioElement>(null)
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const currentTrack = tracks[currentTrackIndex]
  const filteredTracks = tracks.filter(track =>
    track.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    track.artist.toLowerCase().includes(searchQuery.toLowerCase())
  )

  // Display temporary success message
  const showTempSuccess = useCallback((message: string) => {
    setSuccessMessage(message)
    setShowSuccess(true)
    setTimeout(() => setShowSuccess(false), 2000)
  }, [])

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume / 100
    }
  }, [volume])

  useEffect(() => {
    if (audioRef.current && currentTrack?.url) {
      if (isPlaying) {
        const playPromise = audioRef.current.play()
        if (playPromise !== undefined) {
          playPromise.catch((error) => {
            console.error('Playback error:', error)
            setIsPlaying(false)
            setErrorMessage('Unable to play. Click play to try again.')
            setTimeout(() => setErrorMessage(''), 3000)
          })
        }
      } else {
        audioRef.current.pause()
      }
    }
  }, [isPlaying, currentTrackIndex, currentTrack?.url])

  const togglePlay = useCallback(() => {
    setIsPlaying(!isPlaying)
    showTempSuccess(isPlaying ? 'Paused' : 'Playing')
  }, [isPlaying, showTempSuccess])

  const nextTrack = useCallback(() => {
    if (tracks.length === 0) return
    let newIndex: number
    if (isShuffle) {
      let randomIndex
      do {
        randomIndex = Math.floor(Math.random() * tracks.length)
      } while (tracks.length > 1 && randomIndex === currentTrackIndex)
      newIndex = randomIndex
    } else {
      newIndex = (currentTrackIndex + 1) % tracks.length
    }
    setCurrentTrackIndex(newIndex)
    setIsPlaying(true)
    setCurrentTime(0)
    showTempSuccess(`Now playing: ${tracks[newIndex].title}`)
  }, [isShuffle, tracks, currentTrackIndex, showTempSuccess])

  const handleTrackEnd = useCallback(() => {
    if (isRepeat) {
      if (audioRef.current) {
        audioRef.current.currentTime = 0
        audioRef.current.play()
      }
    } else {
      nextTrack()
    }
  }, [isRepeat, nextTrack])

  useEffect(() => {
    if (audioRef.current) {
      const audio = audioRef.current

      const handleTimeUpdate = () => setCurrentTime(audio.currentTime)
      const handleLoadedMetadata = () => {
        setDuration(audio.duration)
        if (currentTrack?.durationSeconds === 0 && !isNaN(audio.duration)) {
          const mins = Math.floor(audio.duration / 60)
          const secs = Math.floor(audio.duration % 60)
          const newDuration = `${mins}:${secs.toString().padStart(2, '0')}`
          setTracks(prev => prev.map((t, idx) => 
            idx === currentTrackIndex ? { ...t, duration: newDuration, durationSeconds: audio.duration } : t
          ))
        }
      }
      const handleError = () => {
        setErrorMessage('Playback error. Trying next track...')
        setTimeout(() => {
          setErrorMessage('')
          nextTrack()
        }, 2000)
      }

      audio.addEventListener('timeupdate', handleTimeUpdate)
      audio.addEventListener('loadedmetadata', handleLoadedMetadata)
      audio.addEventListener('ended', handleTrackEnd)
      audio.addEventListener('error', handleError)

      return () => {
        audio.removeEventListener('timeupdate', handleTimeUpdate)
        audio.removeEventListener('loadedmetadata', handleLoadedMetadata)
        audio.removeEventListener('ended', handleTrackEnd)
        audio.removeEventListener('error', handleError)
      }
    }
  }, [currentTrackIndex, handleTrackEnd, nextTrack, currentTrack?.durationSeconds])

  const prevTrack = useCallback(() => {
    if (tracks.length === 0) return
    if (currentTime > 3) {
      if (audioRef.current) {
        audioRef.current.currentTime = 0
        setCurrentTime(0)
      }
      showTempSuccess('Restarted track')
    } else {
      const newIndex = currentTrackIndex === 0 ? tracks.length - 1 : currentTrackIndex - 1
      setCurrentTrackIndex(newIndex)
      setIsPlaying(true)
      setCurrentTime(0)
      showTempSuccess(`Now playing: ${tracks[newIndex].title}`)
    }
  }, [currentTime, currentTrackIndex, tracks, showTempSuccess])

  const handleProgressChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newTime = parseFloat(e.target.value)
    setCurrentTime(newTime)
    if (audioRef.current) {
      audioRef.current.currentTime = newTime
    }
  }

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newVolume = parseInt(e.target.value)
    setVolume(newVolume)
    if (audioRef.current) {
      audioRef.current.volume = newVolume / 100
    }
    showTempSuccess(`Volume ${newVolume}%`)
  }

  const formatTime = (seconds: number) => {
    if (isNaN(seconds)) return '0:00'
    const mins = Math.floor(seconds / 60)
    const secs = Math.floor(seconds % 60)
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  const toggleLike = useCallback((id: string) => {
    setTracks(prev => prev.map(track =>
      track.id === id ? { ...track, liked: !track.liked } : track
    ))
    const track = tracks.find(t => t.id === id)
    showTempSuccess(track?.liked ? `Removed ${track?.title} from favorites` : `Added ${track?.title} to favorites`)
  }, [tracks, showTempSuccess])

  const removeTrack = useCallback((id: string) => {
    const trackName = tracks.find(t => t.id === id)?.title
    setTracks(prev => {
      const newTracks = prev.filter(track => track.id !== id)
      if (currentTrack?.id === id) {
        if (newTracks.length > 0) {
          setCurrentTrackIndex(0)
          setIsPlaying(true)
        } else {
          setIsPlaying(false)
        }
      } else if (currentTrackIndex > prev.findIndex(t => t.id === id)) {
        setCurrentTrackIndex(prevIndex => Math.max(0, prevIndex - 1))
      }
      return newTracks
    })
    showTempSuccess(`Removed ${trackName}`)
  }, [tracks, currentTrack?.id, currentTrackIndex, showTempSuccess])

  const playTrack = useCallback((index: number) => {
    setCurrentTrackIndex(index)
    setIsPlaying(true)
    setCurrentTime(0)
    showTempSuccess(`Playing: ${tracks[index].title}`)
  }, [tracks, showTempSuccess])

  // Handle audio file upload
  const handleFileUpload = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files
    if (!files || files.length === 0) return

    setUploading(true)
    const newTracks: AudioTrack[] = []
    let hasNonAudio = false

    Array.from(files).forEach((file, idx) => {
      if (file.type.startsWith('audio/')) {
        const url = URL.createObjectURL(file)
        const fileName = file.name.replace(/\.[^/.]+$/, '')
        
        // Create audio element to get duration
        const tempAudio = new Audio(url)
        tempAudio.addEventListener('loadedmetadata', () => {
          const durationSec = tempAudio.duration
          const mins = Math.floor(durationSec / 60)
          const secs = Math.floor(durationSec % 60)
          const durationStr = `${mins}:${secs.toString().padStart(2, '0')}`
          
          const newTrack: AudioTrack = {
            id: `upload-${Date.now()}-${idx}`,
            title: fileName,
            artist: 'Uploaded Audio',
            album: 'My Library',
            duration: durationStr,
            durationSeconds: durationSec,
            url: url,
            coverArt: `https://picsum.photos/id/${Math.floor(Math.random() * 100) + 200}/200/200`,
            liked: false,
            file: file,
          }
          
          setTracks(prev => [...prev, newTrack])
          showTempSuccess(`Added: ${fileName}`)
          
          if (tracks.length === 0 && idx === files.length - 1) {
            setCurrentTrackIndex(0)
          }
        })
      } else {
        hasNonAudio = true
      }
    })

    if (hasNonAudio) {
      setErrorMessage('Some files were skipped. Only audio files (MP3, WAV, etc.) are supported.')
      setTimeout(() => setErrorMessage(''), 3000)
    }

    setTimeout(() => {
      setUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }, 500)
  }, [tracks.length, showTempSuccess])

  // Voice Recognition
  const startVoiceControl = useCallback(() => {
    const SpeechRecognitionAPI = (window as WindowWithSpeech).webkitSpeechRecognition || 
                                 (window as WindowWithSpeech).SpeechRecognition
    
    if (!SpeechRecognitionAPI) {
      setErrorMessage('Voice control is not supported in this browser. Try Chrome, Edge, or Safari.')
      setTimeout(() => setErrorMessage(''), 3000)
      return
    }

    recognitionRef.current = new SpeechRecognitionAPI()
    recognitionRef.current.continuous = false
    recognitionRef.current.interimResults = true
    recognitionRef.current.lang = 'en-US'
    recognitionRef.current.maxAlternatives = 1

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

        // Play/Pause commands
        if (command.includes('play') && !command.includes('pause')) {
          if (!isPlaying) togglePlay()
          else showTempSuccess('Already playing')
        }
        else if (command.includes('pause') || command.includes('stop')) {
          if (isPlaying) togglePlay()
          else showTempSuccess('Already paused')
        }
        // Navigation commands
        else if (command.includes('next') || command.includes('skip')) {
          nextTrack()
        }
        else if (command.includes('previous') || command.includes('back') || command === 'go back') {
          prevTrack()
        }
        else if (command.includes('restart') || command.includes('start over')) {
          if (audioRef.current) {
            audioRef.current.currentTime = 0
            setCurrentTime(0)
            showTempSuccess('Restarted track')
          }
        }
        // Volume commands
        else if (command.includes('volume up') || command.includes('louder')) {
          setVolume(prev => Math.min(100, prev + 10))
          showTempSuccess(`Volume ${Math.min(100, volume + 10)}%`)
        }
        else if (command.includes('volume down') || command.includes('quieter')) {
          setVolume(prev => Math.max(0, prev - 10))
          showTempSuccess(`Volume ${Math.max(0, volume - 10)}%`)
        }
        else if (command.includes('mute') || command.includes('silence')) {
          setVolume(0)
          showTempSuccess('Muted')
        }
        else if (command.includes('unmute') || command.includes('sound on')) {
          setVolume(70)
          showTempSuccess('Unmuted')
        }
        else if (command.match(/volume (\d+)/)) {
          const match = command.match(/volume (\d+)/)
          if (match) {
            const newVol = parseInt(match[1])
            if (!isNaN(newVol) && newVol >= 0 && newVol <= 100) {
              setVolume(newVol)
              showTempSuccess(`Volume ${newVol}%`)
            }
          }
        }
        // Mode commands
        else if (command.includes('shuffle') || command.includes('random')) {
          setIsShuffle(prev => !prev)
          showTempSuccess(isShuffle ? 'Shuffle off' : 'Shuffle on')
        }
        else if (command.includes('repeat') || command.includes('loop')) {
          setIsRepeat(prev => !prev)
          showTempSuccess(isRepeat ? 'Repeat off' : 'Repeat on')
        }
        // Like/Unlike
        else if (command.includes('like') || command.includes('favorite')) {
          if (currentTrack && !currentTrack.liked) {
            toggleLike(currentTrack.id)
          } else if (currentTrack?.liked) {
            showTempSuccess(`${currentTrack.title} already liked`)
          }
        }
        else if (command.includes('unlike') || command.includes('remove favorite')) {
          if (currentTrack && currentTrack.liked) {
            toggleLike(currentTrack.id)
          } else if (currentTrack) {
            showTempSuccess(`${currentTrack.title} not in favorites`)
          }
        }
        // Play specific song
        else if (command.match(/play (song|track|music) (.+)/i)) {
          const match = command.match(/play (?:song|track|music) (.+)/i)
          if (match && tracks.length > 0) {
            const searchTerm = match[1].trim()
            const trackIndex = tracks.findIndex(t => 
              t.title.toLowerCase().includes(searchTerm) ||
              t.artist.toLowerCase().includes(searchTerm)
            )
            if (trackIndex !== -1) {
              playTrack(trackIndex)
            } else {
              showTempSuccess(`Could not find "${searchTerm}"`)
            }
          }
        }
        else if (command.match(/play (.+)/i) && !command.includes('playlist')) {
          const match = command.match(/play (.+)/i)
          if (match && tracks.length > 0) {
            const searchTerm = match[1].trim()
            const trackIndex = tracks.findIndex(t => 
              t.title.toLowerCase().includes(searchTerm) ||
              t.artist.toLowerCase().includes(searchTerm)
            )
            if (trackIndex !== -1) {
              playTrack(trackIndex)
            } else {
              showTempSuccess(`Could not find "${searchTerm}"`)
            }
          }
        }
        // What's playing
        else if (command.includes('what\'s playing') || command.includes('current song') || command === 'what is this') {
          if (currentTrack) {
            showTempSuccess(`Now playing: ${currentTrack.title} by ${currentTrack.artist}`)
          }
        }
        // Show playlist
        else if (command.includes('show playlist') || command.includes('open playlist')) {
          if (!showPlaylist) setShowPlaylist(true)
          showTempSuccess('Playlist opened')
        }
        else if (command.includes('hide playlist') || command.includes('close playlist')) {
          if (showPlaylist) setShowPlaylist(false)
          showTempSuccess('Playlist closed')
        }
        // Help
        else if (command.includes('help') || command === 'what can I say') {
          setVoiceFeedback('🎵 Say: Play, Pause, Next, Previous, Volume up/down, Shuffle, Repeat, Like, or Play [song name]')
          setTimeout(() => setVoiceFeedback(''), 4000)
        }
        else {
          showTempSuccess(`Command not recognized: "${finalTranscript}"`)
        }
      }
    }

    recognitionRef.current.onerror = (event: SpeechRecognitionErrorEvent) => {
      console.error('Speech recognition error:', event.error)
      setIsListening(false)
      if (event.error === 'not-allowed') {
        setErrorMessage('Microphone access denied. Please allow microphone access.')
        setTimeout(() => setErrorMessage(''), 3000)
      } else if (event.error === 'network') {
        setErrorMessage('Network error. Check your connection.')
        setTimeout(() => setErrorMessage(''), 3000)
      } else {
        setVoiceFeedback('🎤 Voice command failed. Try again.')
        setTimeout(() => setVoiceFeedback(''), 2000)
      }
    }

    recognitionRef.current.onend = () => {
      setIsListening(false)
      setTimeout(() => {
        if (transcript) setTranscript('')
        if (voiceFeedback === '🎤 Listening... Say a command') setVoiceFeedback('')
      }, 1000)
    }

    try {
      recognitionRef.current.start()
    } catch (e) {
      console.error('Failed to start recognition:', e)
      setErrorMessage('Could not start voice recognition')
      setTimeout(() => setErrorMessage(''), 2000)
    }
  }, [isPlaying, currentTrack, tracks, volume, isShuffle, isRepeat, showPlaylist, togglePlay, nextTrack, prevTrack, toggleLike, playTrack, showTempSuccess, transcript, voiceFeedback])

  const stopVoiceControl = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop()
      } catch (e) {
        console.error('Error stopping recognition:', e)
      }
      recognitionRef.current = null
    }
    setIsListening(false)
    setVoiceFeedback('')
  }, [])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop()
        } catch (e) {}
      }
      // Cleanup object URLs
      tracks.forEach(track => {
        if (track.url.startsWith('blob:')) {
          URL.revokeObjectURL(track.url)
        }
      })
    }
  }, [tracks])

  const addNewTrack = () => {
    const newTitle = prompt('Enter song title:')
    if (newTitle && newTitle.trim()) {
      const newArtist = prompt('Enter artist name:') || 'Unknown Artist'
      const newAlbum = prompt('Enter album name:') || 'Unknown Album'
      const newTrack: AudioTrack = {
        id: Date.now().toString(),
        title: newTitle.trim(),
        artist: newArtist,
        album: newAlbum,
        duration: '3:00',
        durationSeconds: 180,
        url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
        coverArt: `https://picsum.photos/id/${Math.floor(Math.random() * 200)}/200/200`,
        liked: false,
      }
      setTracks(prev => [...prev, newTrack])
      showTempSuccess(`Added "${newTitle.trim()}"`)
    }
  }

  // Get playlist tracks with shuffle handling
  const getPlaylistTracks = useCallback(() => {
    if (isShuffle) {
      return [...filteredTracks].sort(() => Math.random() - 0.5)
    }
    return filteredTracks
  }, [isShuffle, filteredTracks])

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900/20 to-slate-900">
      <audio ref={audioRef} src={currentTrack?.url} preload="auto" />

      {/* Floating Notifications */}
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
              <Headphones className="w-5 h-5 text-blue-400" />
              <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
                Audio Player
              </h1>
              <Disc3 className="w-5 h-5 text-purple-400" />
            </div>
            <div className="flex gap-2">
              <Button
                variant={isListening ? "destructive" : "default"}
                size="sm"
                onClick={isListening ? stopVoiceControl : startVoiceControl}
                className={isListening ? "animate-pulse" : ""}
              >
                {isListening ? <MicOff className="w-4 h-4 mr-2" /> : <Mic className="w-4 h-4 mr-2" />}
                {isListening ? 'Stop Listening' : 'Voice Control'}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowPlaylist(!showPlaylist)}
              >
                <ListMusic className="w-4 h-4 mr-2" />
                {showPlaylist ? 'Hide' : 'Show'} Playlist
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className={`grid ${showPlaylist ? 'grid-cols-1 lg:grid-cols-3' : 'grid-cols-1'} gap-6 transition-all duration-300`}>

          {/* Now Playing Section */}
          <div className={showPlaylist ? 'lg:col-span-2' : 'col-span-1'}>
            <Card className="border-slate-700/50 bg-slate-800/30 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Radio className="w-5 h-5 text-green-400 animate-pulse" />
                  Now Playing
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {tracks.length === 0 ? (
                  <div className="text-center py-12">
                    <p className="text-slate-400 mb-4">No tracks available</p>
                    <Button onClick={() => fileInputRef.current?.click()}>
                      <Upload className="w-4 h-4 mr-2" />
                      Upload Your First Audio
                    </Button>
                  </div>
                ) : (
                  <>
                    {/* Album Art */}
                    <div className="flex justify-center">
                      <div className="relative group">
                        <img
                          src={currentTrack?.coverArt}
                          alt={currentTrack?.title}
                          className="w-48 h-48 rounded-xl shadow-2xl object-cover transition-transform group-hover:scale-105"
                        />
                        {isPlaying && (
                          <div className="absolute inset-0 rounded-xl bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                            <div className="flex gap-1">
                              <span className="w-2 h-2 bg-white rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
                              <span className="w-2 h-2 bg-white rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
                              <span className="w-2 h-2 bg-white rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Track Info */}
                    <div className="text-center">
                      <h2 className="text-2xl font-bold">{currentTrack?.title}</h2>
                      <p className="text-slate-400 mt-1">{currentTrack?.artist}</p>
                      <p className="text-sm text-slate-500">{currentTrack?.album}</p>
                    </div>

                    {/* Progress Bar */}
                    <div className="space-y-2">
                      <label htmlFor="progress-slider" className="sr-only">Progress slider</label>
                      <input
                        id="progress-slider"
                        type="range"
                        min="0"
                        max={duration || currentTrack?.durationSeconds || 0}
                        value={currentTime}
                        onChange={handleProgressChange}
                        className="w-full h-1 bg-slate-700 rounded-lg appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-blue-500"
                        aria-label="Playback progress"
                      />
                      <div className="flex justify-between text-xs text-slate-400">
                        <span>{formatTime(currentTime)}</span>
                        <span>{currentTrack?.duration || formatTime(duration)}</span>
                      </div>
                    </div>

                    {/* Controls */}
                    <div className="flex items-center justify-center gap-4">
                      <Button
                        onClick={() => setIsShuffle(!isShuffle)}
                        variant={isShuffle ? "default" : "outline"}
                        size="icon"
                        className="h-10 w-10"
                        aria-label={isShuffle ? "Shuffle off" : "Shuffle on"}
                      >
                        <Shuffle className="w-4 h-4" />
                      </Button>
                      <Button
                        onClick={prevTrack}
                        variant="outline"
                        size="icon"
                        className="h-12 w-12"
                        aria-label="Previous track"
                      >
                        <SkipBack className="w-5 h-5" />
                      </Button>
                      <Button
                        onClick={togglePlay}
                        className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 h-14 w-14 shadow-lg shadow-blue-500/25"
                        size="icon"
                        aria-label={isPlaying ? "Pause" : "Play"}
                      >
                        {isPlaying ? (
                          <Pause className="w-6 h-6" />
                        ) : (
                          <Play className="w-6 h-6 ml-1" />
                        )}
                      </Button>
                      <Button
                        onClick={nextTrack}
                        variant="outline"
                        size="icon"
                        className="h-12 w-12"
                        aria-label="Next track"
                      >
                        <SkipForward className="w-5 h-5" />
                      </Button>
                      <Button
                        onClick={() => setIsRepeat(!isRepeat)}
                        variant={isRepeat ? "default" : "outline"}
                        size="icon"
                        className="h-10 w-10"
                        aria-label={isRepeat ? "Repeat off" : "Repeat on"}
                      >
                        <Repeat className="w-4 h-4" />
                      </Button>
                    </div>

                    {/* Volume Control */}
                    <div className="flex items-center gap-4">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => setVolume(volume === 0 ? 70 : 0)}
                        aria-label={volume === 0 ? "Unmute" : "Mute"}
                      >
                        {volume === 0 ? (
                          <VolumeX className="w-4 h-4 text-slate-400" />
                        ) : (
                          <Volume2 className="w-4 h-4 text-slate-400" />
                        )}
                      </Button>
                      <label htmlFor="volume-slider" className="sr-only">Volume control</label>
                      <input
                        id="volume-slider"
                        type="range"
                        min="0"
                        max="100"
                        value={volume}
                        onChange={handleVolumeChange}
                        className="flex-1 h-1 bg-slate-700 rounded-lg appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-blue-500"
                        aria-label="Volume"
                      />
                      <span className="text-xs text-slate-400 w-12">{volume}%</span>
                    </div>

                    {/* Like Button */}
                    <div className="flex justify-center pt-2">
                      <Button
                        variant="ghost"
                        onClick={() => toggleLike(currentTrack.id)}
                        className="gap-2"
                        aria-label={currentTrack?.liked ? "Unlike" : "Like"}
                      >
                        <Heart className={`w-5 h-5 ${currentTrack?.liked ? 'fill-red-500 text-red-500' : ''}`} />
                        {currentTrack?.liked ? 'Liked' : 'Like'}
                      </Button>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Playlist Section */}
          {showPlaylist && (
            <div>
              <Card className="border-slate-700/50 bg-slate-800/30 backdrop-blur-sm h-full">
                <CardHeader>
                  <CardTitle className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-2">
                      <ListMusic className="w-5 h-5 text-purple-400" />
                      Playlist ({filteredTracks.length})
                    </div>
                    <div className="relative">
                      <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" />
                      <Input
                        placeholder="Search songs..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="pl-9 w-40 text-sm"
                        id="search-songs"
                      />
                      <label htmlFor="search-songs" className="sr-only">Search songs</label>
                    </div>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2 max-h-[500px] overflow-y-auto pr-2">
                    {/* Upload Button */}
                    <div className="mb-4">
                      <label htmlFor="audio-upload" className="sr-only">Upload audio files</label>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="audio/*"
                        multiple
                        onChange={handleFileUpload}
                        className="hidden"
                        id="audio-upload"
                      />
                      <Button 
                        variant="outline" 
                        className="w-full"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={uploading}
                      >
                        <Upload className="w-4 h-4 mr-2" />
                        {uploading ? 'Uploading...' : 'Upload Audio Files (MP3, WAV, etc.)'}
                      </Button>
                    </div>

                    {filteredTracks.length === 0 ? (
                      <div className="text-center text-slate-400 py-8">
                        No tracks found. Upload some music!
                      </div>
                    ) : (
                      getPlaylistTracks().map((track) => {
                        const originalIndex = tracks.findIndex(t => t.id === track.id)
                        return (
                          <div
                            key={track.id}
                            className={`p-3 rounded-lg transition-all cursor-pointer group ${
                              currentTrack?.id === track.id
                                ? 'bg-gradient-to-r from-blue-600/20 to-purple-600/20 border border-blue-500/50'
                                : 'hover:bg-slate-700/50'
                            }`}
                            onClick={() => playTrack(originalIndex)}
                          >
                            <div className="flex items-center gap-3">
                              <img
                                src={track.coverArt}
                                alt={track.title}
                                className="w-10 h-10 rounded object-cover"
                              />
                              <div className="flex-1 min-w-0">
                                <p className={`text-sm font-medium truncate ${
                                  currentTrack?.id === track.id ? 'text-blue-400' : 'text-white'
                                }`}>
                                  {track.title}
                                </p>
                                <p className="text-xs text-slate-400 truncate">{track.artist}</p>
                              </div>
                              <div className="flex items-center gap-1">
                                <Clock className="w-3 h-3 text-slate-500" />
                                <span className="text-xs text-slate-500 mr-2">{track.duration}</span>
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    toggleLike(track.id)
                                  }}
                                  aria-label={track.liked ? "Unlike" : "Like"}
                                >
                                  <Heart className={`w-4 h-4 ${track.liked ? 'fill-red-500 text-red-500' : 'text-slate-400'}`} />
                                </Button>
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    removeTrack(track.id)
                                  }}
                                  aria-label="Delete track"
                                >
                                  <Trash2 className="w-4 h-4 text-red-400" />
                                </Button>
                              </div>
                            </div>
                          </div>
                        )
                      })
                    )}
                  </div>

                  {/* Add New Track via Prompt */}
                  {tracks.length > 0 && (
                    <div className="mt-4 pt-4 border-t border-slate-700">
                      <Button variant="outline" className="w-full" onClick={addNewTrack}>
                        <Plus className="w-4 h-4 mr-2" />
                        Add Demo Track
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}
        </div>

        {/* Voice Commands Help */}
        <Card className="mt-6 border-slate-700/50 bg-slate-800/30">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Mic className="w-5 h-5 text-yellow-400" />
              Voice Commands - Click the microphone and speak
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              {[
                'Play', 'Pause', 'Next', 'Previous',
                'Volume up', 'Volume down', 'Mute', 'Unmute',
                'Shuffle', 'Repeat', 'Like', 'Unlike',
                'Play [song name]', 'What\'s playing', 'Restart', 'Show playlist'
              ].map((cmd) => (
                <div key={cmd} className="px-3 py-2 bg-slate-700/30 rounded-lg text-sm text-slate-300 text-center hover:bg-slate-700/50 transition-colors">
                  “{cmd}”
                </div>
              ))}
            </div>
            <p className="text-xs text-slate-400 text-center mt-4">
              🎤 Click the Voice Control button and speak naturally. Works best in Chrome, Edge, or Safari.
              📁 Upload your own MP3, WAV, or other audio files using the upload button in the playlist.
            </p>
          </CardContent>
        </Card>
      </div>
    </main>
  )
}