'use client'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  Home, Send, Mic, MicOff, Video, VideoOff,
  MessageSquare, Users, Smile, Paperclip, X,
  Crown, Monitor, LogOut, Copy, Check,
  Link as LinkIcon, StopCircle, AlertCircle,
  Shield, UserX, Volume2, VolumeX, Settings,
  Camera, CameraOff, Loader2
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

interface Message {
  id: string
  userId: string
  userName: string
  userAvatar: string
  text: string
  timestamp: Date
  reactions: Reaction[]
  type: 'text' | 'image' | 'file'
  fileUrl?: string
  fileName?: string
}

interface Reaction {
  type: string
  userId: string
}

interface Participant {
  id: string
  name: string
  avatar: string
  isVideoOn: boolean
  isAudioOn: boolean
  isScreenSharing: boolean
  isRaisedHand: boolean
  joinedAt: Date
  isMuted: boolean
}

interface Room {
  id: string
  name: string
  code: string
  hostId: string
  hostName: string
  createdAt: Date
  isLocked: boolean
  participantCount: number
  inviteLink: string
}

const emojis = ['👍', '❤️', '😂', '😮', '😢', '🙏', '🎉', '🔥']

// Generate random room code
const generateRoomCode = (): string => {
  return Math.random().toString(36).substring(2, 8).toUpperCase()
}

// Generate unique ID
const generateId = (): string => {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`
}

// Store active rooms globally with video streams
const activeRooms: Map<string, { 
  room: Room
  messages: Message[]
  participants: Participant[]
  participantStreams: Map<string, MediaStream>
}> = new Map()

export default function LiveDiscussionPage() {
  // Room state
  const [room, setRoom] = useState<Room | null>(null)
  const [joinCode, setJoinCode] = useState('')
  const [showJoinDialog, setShowJoinDialog] = useState(true)
  const [roomError, setRoomError] = useState('')

  // Discussion state
  const [messages, setMessages] = useState<Message[]>([])
  const [participants, setParticipants] = useState<Participant[]>([])
  const [currentUser, setCurrentUser] = useState<Participant | null>(null)
  const [inputValue, setInputValue] = useState('')
  const [isVideoOn, setIsVideoOn] = useState(false)
  const [isAudioOn, setIsAudioOn] = useState(false)
  const [isScreenSharing, setIsScreenSharing] = useState(false)
  const [showParticipants, setShowParticipants] = useState(true)
  const [showChat, setShowChat] = useState(true)
  const [isRaisedHand, setIsRaisedHand] = useState(false)
  const [isListening, setIsListening] = useState(false)
  const [transcript, setTranscript] = useState('')
  const [showEmojiPicker, setShowEmojiPicker] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [isRecording, setIsRecording] = useState(false)
  const [recordingTime, setRecordingTime] = useState(0)
  const [isHost, setIsHost] = useState(false)
  const [showNotification, setShowNotification] = useState('')
  const [notificationType, setNotificationType] = useState<'success' | 'error' | 'info'>('info')
  const [showAdminPanel, setShowAdminPanel] = useState(false)
  const [cameraError, setCameraError] = useState<string | null>(null)
  const [micError, setMicError] = useState<string | null>(null)
  const [screenError, setScreenError] = useState<string | null>(null)
  const [isCameraInitializing, setIsCameraInitializing] = useState(false)
  const [isMicrophoneInitializing, setIsMicrophoneInitializing] = useState(false)

  // Media streams
  const [localVideoStream, setLocalVideoStream] = useState<MediaStream | null>(null)
  const [localAudioStream, setLocalAudioStream] = useState<MediaStream | null>(null)
  const [screenStream, setScreenStream] = useState<MediaStream | null>(null)

  const messagesEndRef = useRef<HTMLDivElement>(null)
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null)
  const localVideoRef = useRef<HTMLVideoElement>(null)
  const screenVideoRef = useRef<HTMLVideoElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const recordingIntervalRef = useRef<NodeJS.Timeout | null>(null)
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const recordedChunksRef = useRef<Blob[]>([])
  const participantVideoRefs = useRef<Map<string, HTMLVideoElement>>(new Map())

  // Auto-scroll to bottom of messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // Show notification
  const showToast = useCallback((message: string, type: 'success' | 'error' | 'info' = 'info') => {
    setNotificationType(type)
    setShowNotification(message)
    setTimeout(() => setShowNotification(''), 3000)
  }, [])

  // Get random avatar
  const getRandomAvatar = useCallback(() => {
    const avatars = ['😎', '👩', '👨', '🧑', '👩‍🦰', '🧔', '👩‍💻', '👨‍🎨']
    return avatars[Math.floor(Math.random() * avatars.length)]
  }, [])

  // Add system message
  const addSystemMessage = useCallback((text: string) => {
    const systemMessage: Message = {
      id: generateId(),
      userId: 'system',
      userName: 'System',
      userAvatar: '🤖',
      text: text,
      timestamp: new Date(),
      reactions: [],
      type: 'text',
    }
    setMessages(prev => [...prev, systemMessage])

    if (room && activeRooms.has(room.id)) {
      const roomData = activeRooms.get(room.id)!
      roomData.messages = [...roomData.messages, systemMessage]
      activeRooms.set(room.id, roomData)
    }
  }, [room])

  // Initialize video camera - FIXED with better error handling and video settings
  const initCamera = useCallback(async () => {
    if (isCameraInitializing) return

    try {
      setIsCameraInitializing(true)
      setCameraError(null)

      // Stop any existing stream
      if (localVideoStream) {
        localVideoStream.getTracks().forEach(track => track.stop())
      }

      // Request camera with optimal settings
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          facingMode: 'user',
          frameRate: { ideal: 30 }
        },
        audio: false
      })

      setLocalVideoStream(stream)
      setIsVideoOn(true)

      // Store stream in global state for other participants
      if (room && activeRooms.has(room.id) && currentUser) {
        const roomData = activeRooms.get(room.id)!
        roomData.participantStreams.set(currentUser.id, stream)
        // Update participant video status
        roomData.participants = roomData.participants.map(p =>
          p.id === currentUser.id ? { ...p, isVideoOn: true } : p
        )
        activeRooms.set(room.id, roomData)
        setParticipants(roomData.participants)
      }

      // Attach stream to video element with proper settings
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream
        localVideoRef.current.onloadedmetadata = () => {
          localVideoRef.current?.play().catch(e => console.log('Video play error:', e))
        }
        // Force video to be visible
        localVideoRef.current.style.opacity = '1'
        localVideoRef.current.style.visibility = 'visible'
      }

      addSystemMessage(`${currentUser?.name || 'You'} turned on camera`)
      showToast('Camera is active', 'success')
    } catch (err: unknown) {
      const error = err as { name?: string; message?: string }
      console.error('Camera error:', err)
      if (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError') {
        setCameraError('Camera access denied. Please allow camera permissions and refresh.')
      } else if (error.name === 'NotFoundError' || error.name === 'DevicesNotFoundError') {
        setCameraError('No camera found on your device. Please connect a camera.')
      } else if (error.name === 'NotReadableError' || error.name === 'TrackStartError') {
        setCameraError('Camera is in use by another application. Please close other apps using the camera.')
      } else {
        setCameraError(`Could not access camera: ${error.message || 'Unknown error'}`)
      }
      showToast(cameraError || 'Could not access camera', 'error')
      setIsVideoOn(false)
    } finally {
      setIsCameraInitializing(false)
    }
  }, [currentUser, addSystemMessage, showToast, localVideoStream, isCameraInitializing, room, cameraError])

  // Stop camera
  const stopCamera = useCallback(() => {
    if (localVideoStream) {
      localVideoStream.getTracks().forEach(track => track.stop())
      setLocalVideoStream(null)
    }
    if (localVideoRef.current) {
      localVideoRef.current.srcObject = null
    }
    setIsVideoOn(false)

    // Remove stream from global state
    if (room && activeRooms.has(room.id) && currentUser) {
      const roomData = activeRooms.get(room.id)!
      roomData.participantStreams.delete(currentUser.id)
      roomData.participants = roomData.participants.map(p =>
        p.id === currentUser.id ? { ...p, isVideoOn: false } : p
      )
      activeRooms.set(room.id, roomData)
      setParticipants(roomData.participants)
    }

    addSystemMessage(`${currentUser?.name || 'You'} turned off camera`)
  }, [localVideoStream, currentUser, addSystemMessage, room])

  // Initialize microphone
  const initMicrophone = useCallback(async () => {
    if (isMicrophoneInitializing) return

    try {
      setIsMicrophoneInitializing(true)
      setMicError(null)

      // Stop any existing stream
      if (localAudioStream) {
        localAudioStream.getTracks().forEach(track => track.stop())
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        },
        video: false
      })

      setLocalAudioStream(stream)
      setIsAudioOn(true)

      // Update participant in global state
      if (room && activeRooms.has(room.id) && currentUser) {
        const roomData = activeRooms.get(room.id)!
        roomData.participants = roomData.participants.map(p =>
          p.id === currentUser.id ? { ...p, isAudioOn: true } : p
        )
        activeRooms.set(room.id, roomData)
        setParticipants(roomData.participants)
      }

      addSystemMessage(`${currentUser?.name || 'You'} turned on microphone`)
      showToast('Microphone is active', 'success')
    } catch (err: unknown) {
      const error = err as { name?: string }
      console.error('Microphone error:', err)
      if (error.name === 'NotAllowedError') {
        setMicError('Microphone access denied. Please allow microphone permissions.')
      } else {
        setMicError('Could not access microphone. Please check permissions.')
      }
      showToast('Could not access microphone', 'error')
      setIsAudioOn(false)
    } finally {
      setIsMicrophoneInitializing(false)
    }
  }, [currentUser, addSystemMessage, showToast, localAudioStream, isMicrophoneInitializing, room])

  // Stop microphone
  const stopMicrophone = useCallback(() => {
    if (localAudioStream) {
      localAudioStream.getTracks().forEach(track => track.stop())
      setLocalAudioStream(null)
    }
    setIsAudioOn(false)

    // Update participant in global state
    if (room && activeRooms.has(room.id) && currentUser) {
      const roomData = activeRooms.get(room.id)!
      roomData.participants = roomData.participants.map(p =>
        p.id === currentUser.id ? { ...p, isAudioOn: false } : p
      )
      activeRooms.set(room.id, roomData)
      setParticipants(roomData.participants)
    }

    addSystemMessage(`${currentUser?.name || 'You'} turned off microphone`)
  }, [localAudioStream, currentUser, addSystemMessage, room])

  // Toggle video
  const toggleVideo = useCallback(() => {
    if (isVideoOn) {
      stopCamera()
    } else {
      initCamera()
    }
  }, [isVideoOn, initCamera, stopCamera])

  // Toggle audio
  const toggleAudio = useCallback(() => {
    if (isAudioOn) {
      stopMicrophone()
    } else {
      initMicrophone()
    }
  }, [isAudioOn, initMicrophone, stopMicrophone])

  // Stop screen share
  const stopScreenShare = useCallback(() => {
    if (screenStream) {
      screenStream.getTracks().forEach(track => track.stop())
      setScreenStream(null)
    }
    if (screenVideoRef.current) {
      screenVideoRef.current.srcObject = null
    }
    setIsScreenSharing(false)

    // Update participant in global state
    if (room && activeRooms.has(room.id) && currentUser) {
      const roomData = activeRooms.get(room.id)!
      roomData.participants = roomData.participants.map(p =>
        p.id === currentUser.id ? { ...p, isScreenSharing: false } : p
      )
      activeRooms.set(room.id, roomData)
      setParticipants(roomData.participants)
    }

    addSystemMessage(`${currentUser?.name || 'You'} stopped screen sharing`)
  }, [screenStream, currentUser, addSystemMessage, room])

  // Initialize screen share
  const initScreenShare = useCallback(async () => {
    try {
      setScreenError(null)
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: true
      })

      setScreenStream(stream)
      if (screenVideoRef.current) {
        screenVideoRef.current.srcObject = stream
        screenVideoRef.current.onloadedmetadata = () => {
          screenVideoRef.current?.play().catch(e => console.log('Screen share play error:', e))
        }
      }
      setIsScreenSharing(true)

      // Update participant in global state
      if (room && activeRooms.has(room.id) && currentUser) {
        const roomData = activeRooms.get(room.id)!
        roomData.participants = roomData.participants.map(p =>
          p.id === currentUser.id ? { ...p, isScreenSharing: true } : p
        )
        activeRooms.set(room.id, roomData)
        setParticipants(roomData.participants)
      }

      addSystemMessage(`${currentUser?.name || 'You'} started screen sharing`)
      showToast('Screen sharing started', 'success')

      // Stop screen share when user clicks stop in browser UI
      stream.getVideoTracks()[0].onended = () => {
        stopScreenShare()
      }
    } catch (err: unknown) {
      const error = err as { name?: string }
      console.error('Screen share error:', err)
      if (error.name === 'NotAllowedError') {
        setScreenError('Screen sharing denied. Please allow permissions.')
      } else {
        setScreenError('Could not share screen. Please check permissions.')
      }
      showToast('Could not share screen', 'error')
    }
  }, [currentUser, addSystemMessage, showToast, stopScreenShare, room])

  // Toggle screen share
  const toggleScreenShare = useCallback(() => {
    if (isScreenSharing) {
      stopScreenShare()
    } else {
      initScreenShare()
    }
  }, [isScreenSharing, initScreenShare, stopScreenShare])

  const toggleRaiseHand = useCallback(() => {
    if (!currentUser || !room) return
    setIsRaisedHand(!isRaisedHand)
    addSystemMessage(`${currentUser.name} ${!isRaisedHand ? 'raised' : 'lowered'} hand`)

    if (activeRooms.has(room.id)) {
      const roomData = activeRooms.get(room.id)!
      roomData.participants = roomData.participants.map(p =>
        p.id === currentUser.id ? { ...p, isRaisedHand: !isRaisedHand } : p
      )
      activeRooms.set(room.id, roomData)
      setParticipants(roomData.participants)
    }
  }, [isRaisedHand, currentUser, room, addSystemMessage])

  const sendMessage = useCallback((text: string) => {
    if (!text.trim() || !currentUser || !room) return

    const newMessage: Message = {
      id: generateId(),
      userId: currentUser.id,
      userName: currentUser.name,
      userAvatar: currentUser.avatar,
      text: text,
      timestamp: new Date(),
      reactions: [],
      type: 'text',
    }
    setMessages(prev => [...prev, newMessage])
    setInputValue('')

    if (activeRooms.has(room.id)) {
      const roomData = activeRooms.get(room.id)!
      roomData.messages = [...roomData.messages, newMessage]
      activeRooms.set(room.id, roomData)
    }
  }, [currentUser, room])

  const addReaction = useCallback((messageId: string, reactionType: string) => {
    if (!currentUser || !room) return
    setMessages(prev => prev.map(msg => {
      if (msg.id === messageId) {
        const existingReaction = msg.reactions.find(r => r.type === reactionType && r.userId === currentUser.id)
        if (existingReaction) {
          const newReactions = msg.reactions.filter(r => !(r.type === reactionType && r.userId === currentUser.id))
          return { ...msg, reactions: newReactions }
        } else {
          return { ...msg, reactions: [...msg.reactions, { type: reactionType, userId: currentUser.id }] }
        }
      }
      return msg
    }))
    setShowEmojiPicker(null)
  }, [currentUser, room])

  const handleFileUpload = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files
    if (files && currentUser && room) {
      Array.from(files).forEach(file => {
        const reader = new FileReader()
        reader.onloadend = () => {
          const fileMessage: Message = {
            id: generateId(),
            userId: currentUser.id,
            userName: currentUser.name,
            userAvatar: currentUser.avatar,
            text: `Shared ${file.name}`,
            timestamp: new Date(),
            reactions: [],
            type: file.type.startsWith('image/') ? 'image' : 'file',
            fileUrl: reader.result as string,
            fileName: file.name,
          }
          setMessages(prev => [...prev, fileMessage])
          addSystemMessage(`${currentUser.name} shared file: ${file.name}`)

          if (activeRooms.has(room.id)) {
            const roomData = activeRooms.get(room.id)!
            roomData.messages = [...roomData.messages, fileMessage]
            activeRooms.set(room.id, roomData)
          }
        }
        reader.readAsDataURL(file)
      })
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }, [currentUser, room, addSystemMessage])

  // Start recording
  const startRecording = useCallback(async () => {
    try {
      recordedChunksRef.current = []

      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: true
      })

      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: MediaRecorder.isTypeSupported('video/webm') ? 'video/webm' : 'video/mp4'
      })

      mediaRecorderRef.current = mediaRecorder

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          recordedChunksRef.current.push(event.data)
        }
      }

      mediaRecorder.onstop = () => {
        const blob = new Blob(recordedChunksRef.current, {
          type: mediaRecorder.mimeType
        })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `discussion-recording-${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.webm`
        a.click()
        URL.revokeObjectURL(url)

        stream.getTracks().forEach(track => track.stop())

        showToast('Recording saved successfully!', 'success')
        addSystemMessage('Discussion recording completed')
      }

      mediaRecorder.start(1000)
      setIsRecording(true)
      setRecordingTime(0)

      recordingIntervalRef.current = setInterval(() => {
        setRecordingTime(prev => prev + 1)
      }, 1000)

      addSystemMessage('Started recording discussion')
      showToast('Recording started...', 'success')

      stream.getVideoTracks()[0].onended = () => {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
          stopRecording()
        }
      }

    } catch (err) {
      console.error('Recording error:', err)
      showToast('Could not start recording. Please grant screen sharing permission.', 'error')
      addSystemMessage('Failed to start recording')
    }
  }, [addSystemMessage, showToast])

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop()
      setIsRecording(false)

      if (recordingIntervalRef.current) {
        clearInterval(recordingIntervalRef.current)
        recordingIntervalRef.current = null
      }

      addSystemMessage('Stopped recording discussion')
    }
  }, [addSystemMessage])

  const formatTime = useCallback((seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }, [])

  // Create new room
  const createRoom = useCallback(() => {
    const userName = prompt('Enter your name:') || 'Guest'
    const roomName = prompt('Enter room name:') || 'Live Discussion'

    if (!userName || !roomName) return

    const roomId = generateId()
    const roomCode = generateRoomCode()
    const inviteLink = `${window.location.origin}/live-discussion?join=${roomCode}`

    const newRoom: Room = {
      id: roomId,
      name: roomName,
      code: roomCode,
      hostId: roomId,
      hostName: userName,
      createdAt: new Date(),
      isLocked: false,
      participantCount: 1,
      inviteLink: inviteLink,
    }

    const newUser: Participant = {
      id: roomId,
      name: userName,
      avatar: getRandomAvatar(),
      isVideoOn: false,
      isAudioOn: false,
      isScreenSharing: false,
      isRaisedHand: false,
      joinedAt: new Date(),
      isMuted: false,
    }

    activeRooms.set(roomId, {
      room: newRoom,
      messages: [],
      participants: [newUser],
      participantStreams: new Map(),
    })

    setRoom(newRoom)
    setParticipants([newUser])
    setCurrentUser(newUser)
    setIsHost(true)
    setShowJoinDialog(false)
    showToast(`Room "${roomName}" created successfully! Share code: ${roomCode}`, 'success')
    addSystemMessage(`${userName} created the room and is now the host`)
  }, [getRandomAvatar, showToast, addSystemMessage])

  // Join existing room by code
  const joinRoomByCode = useCallback((code: string, userName: string) => {
    let foundRoom: Room | null = null
    let foundRoomId: string | null = null

    for (const [id, data] of activeRooms.entries()) {
      if (data.room.code === code.toUpperCase()) {
        foundRoom = data.room
        foundRoomId = id
        break
      }
    }

    if (!foundRoom) {
      setRoomError('Room not found. Please check the code and try again.')
      return false
    }

    const newUser: Participant = {
      id: generateId(),
      name: userName,
      avatar: getRandomAvatar(),
      isVideoOn: false,
      isAudioOn: false,
      isScreenSharing: false,
      isRaisedHand: false,
      joinedAt: new Date(),
      isMuted: false,
    }

    const roomData = activeRooms.get(foundRoomId!)!
    roomData.participants.push(newUser)
    roomData.room.participantCount = roomData.participants.length
    activeRooms.set(foundRoomId!, roomData)

    setRoom(foundRoom)
    setMessages(roomData.messages)
    setParticipants(roomData.participants)
    setCurrentUser(newUser)
    setIsHost(false)
    setShowJoinDialog(false)
    showToast(`Joined room "${foundRoom.name}" successfully!`, 'success')
    addSystemMessage(`${userName} joined the room`)

    return true
  }, [getRandomAvatar, showToast, addSystemMessage])

  // Join room from URL parameter
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search)
    const joinParam = urlParams.get('join')
    if (joinParam) {
      setTimeout(() => {
        setJoinCode(joinParam.toUpperCase())
        const userName = prompt('Enter your name to join the room:') || 'Guest'
        if (userName) {
          joinRoomByCode(joinParam, userName)
        }
      }, 0)
    }
  }, [joinRoomByCode])

  const joinRoom = useCallback(() => {
    if (!joinCode.trim()) {
      setRoomError('Please enter a room code')
      return
    }

    const userName = prompt('Enter your name:') || 'Guest'
    if (!userName) return

    joinRoomByCode(joinCode, userName)
  }, [joinCode, joinRoomByCode])

  const copyRoomCode = useCallback(() => {
    if (room) {
      navigator.clipboard.writeText(room.code)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
      showToast('Room code copied to clipboard', 'success')
    }
  }, [room, showToast])

  const copyRoomLink = useCallback(() => {
    if (room) {
      const link = `${window.location.origin}/live-discussion?join=${room.code}`
      navigator.clipboard.writeText(link)
      showToast('Room link copied to clipboard', 'success')
    }
  }, [room, showToast])

  const kickParticipant = useCallback((participantId: string) => {
    if (!isHost || !room) return
    const kickedParticipant = participants.find(p => p.id === participantId)
    setParticipants(prev => prev.filter(p => p.id !== participantId))
    addSystemMessage(`${kickedParticipant?.name} was removed from the room by the host`)
    showToast(`${kickedParticipant?.name} was removed`, 'info')

    if (activeRooms.has(room.id)) {
      const roomData = activeRooms.get(room.id)!
      roomData.participants = roomData.participants.filter(p => p.id !== participantId)
      roomData.participantStreams.delete(participantId)
      roomData.room.participantCount = roomData.participants.length
      activeRooms.set(room.id, roomData)
    }
  }, [isHost, participants, room, addSystemMessage, showToast])

  const muteParticipant = useCallback((participantId: string) => {
    if (!isHost || !room) return
    setParticipants(prev => prev.map(p =>
      p.id === participantId ? { ...p, isMuted: !p.isMuted } : p
    ))
    const participant = participants.find(p => p.id === participantId)
    addSystemMessage(`${participant?.name} was ${participant?.isMuted ? 'unmuted' : 'muted'} by the host`)

    if (activeRooms.has(room.id)) {
      const roomData = activeRooms.get(room.id)!
      roomData.participants = roomData.participants.map(p =>
        p.id === participantId ? { ...p, isMuted: !p.isMuted } : p
      )
      activeRooms.set(room.id, roomData)
    }
  }, [isHost, participants, room, addSystemMessage])

  const leaveRoom = useCallback(() => {
    if (confirm('Are you sure you want to leave the discussion?')) {
      if (localVideoStream) {
        localVideoStream.getTracks().forEach(track => track.stop())
      }
      if (localAudioStream) {
        localAudioStream.getTracks().forEach(track => track.stop())
      }
      if (screenStream) {
        screenStream.getTracks().forEach(track => track.stop())
      }
      if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
        mediaRecorderRef.current.stop()
      }
      if (recordingIntervalRef.current) {
        clearInterval(recordingIntervalRef.current)
      }

      if (room && currentUser) {
        if (activeRooms.has(room.id)) {
          const roomData = activeRooms.get(room.id)!
          roomData.participants = roomData.participants.filter(p => p.id !== currentUser.id)
          roomData.participantStreams.delete(currentUser.id)
          roomData.room.participantCount = roomData.participants.length

          if (isHost && roomData.participants.length > 0) {
            const newHost = roomData.participants[0]
            roomData.room.hostId = newHost.id
            roomData.room.hostName = newHost.name
          }
          activeRooms.set(room.id, roomData)
        }
      }

      window.location.href = '/'
    }
  }, [isHost, currentUser, room, localVideoStream, localAudioStream, screenStream])

  // Voice recognition
  const startVoiceControl = useCallback(() => {
    const SpeechRecognitionAPI = (window as WindowWithSpeech).webkitSpeechRecognition ||
      (window as WindowWithSpeech).SpeechRecognition

    if (!SpeechRecognitionAPI) {
      showToast('Voice control not supported in this browser', 'error')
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
      showToast('Voice control activated', 'success')
    }

    recognitionRef.current.onresult = (event: SpeechRecognitionEvent) => {
      let finalTranscript = ''
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          finalTranscript += event.results[i][0].transcript
        }
      }

      if (finalTranscript) {
        setTranscript(finalTranscript)
        const command = finalTranscript.toLowerCase().trim()

        if (command.includes('mute')) {
          if (isAudioOn) toggleAudio()
        } else if (command.includes('unmute')) {
          if (!isAudioOn) toggleAudio()
        } else if (command.includes('turn off camera')) {
          if (isVideoOn) toggleVideo()
        } else if (command.includes('turn on camera')) {
          if (!isVideoOn) toggleVideo()
        } else if (command.includes('share screen')) {
          if (!isScreenSharing) toggleScreenShare()
        } else if (command.includes('stop sharing')) {
          if (isScreenSharing) toggleScreenShare()
        } else if (command.includes('raise hand')) {
          if (!isRaisedHand) toggleRaiseHand()
        } else if (command.includes('lower hand')) {
          if (isRaisedHand) toggleRaiseHand()
        } else if (command.includes('send message')) {
          const messageText = command.replace(/send message /i, '').trim()
          if (messageText) {
            sendMessage(messageText)
          }
        }

        setTimeout(() => setTranscript(''), 3000)
      }
    }

    recognitionRef.current.onerror = () => {
      setIsListening(false)
      showToast('Voice recognition error', 'error')
    }

    recognitionRef.current.onend = () => {
      setIsListening(false)
    }

    try {
      recognitionRef.current.start()
    } catch (error) {
      console.error('Failed to start recognition:', error)
      showToast('Failed to start voice control', 'error')
    }
  }, [isAudioOn, isVideoOn, isScreenSharing, isRaisedHand, toggleAudio, toggleVideo, toggleScreenShare, toggleRaiseHand, sendMessage, showToast])

  const stopVoiceControl = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.stop()
      recognitionRef.current = null
    }
    setIsListening(false)
    showToast('Voice control deactivated', 'info')
  }, [showToast])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop()
      }
      if (recordingIntervalRef.current) {
        clearInterval(recordingIntervalRef.current)
      }
      if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
        mediaRecorderRef.current.stop()
      }
      if (localVideoStream) {
        localVideoStream.getTracks().forEach(track => track.stop())
      }
      if (localAudioStream) {
        localAudioStream.getTracks().forEach(track => track.stop())
      }
      if (screenStream) {
        screenStream.getTracks().forEach(track => track.stop())
      }
    }
  }, [localVideoStream, localAudioStream, screenStream])

  // Join dialog
  if (showJoinDialog) {
    return (
      <main className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900/20 to-slate-900 flex items-center justify-center">
        <Card className="border-slate-700/50 bg-slate-800/30 backdrop-blur-sm shadow-xl max-w-md w-full mx-4">
          <CardHeader>
            <CardTitle className="text-center text-white">
              <Users className="w-12 h-12 mx-auto text-blue-400 mb-2" />
              Live Discussion
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button onClick={createRoom} className="w-full bg-gradient-to-r from-blue-600 to-purple-600 text-white" size="lg">
              <Crown className="w-4 h-4 mr-2" />
              Create New Room
            </Button>

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-600"></div>
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-slate-800/30 px-2 text-slate-400">Or join existing</span>
              </div>
            </div>

            <div className="space-y-3">
              <Input
                placeholder="Enter room code"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                className="text-center text-lg font-mono text-white bg-slate-700/50 border-slate-600"
                maxLength={6}
              />
              {roomError && <p className="text-sm text-red-400 text-center">{roomError}</p>}
              <Button onClick={joinRoom} variant="outline" className="w-full border-slate-600 text-white hover:bg-slate-700">
                <LinkIcon className="w-4 h-4 mr-2" />
                Join Room
              </Button>
            </div>

            <div className="text-center text-xs text-slate-400 pt-4">
              <p>Create a room and share the code or invite link with others</p>
              <p className="mt-2 text-yellow-400">🎤 Voice commands available!</p>
              <p className="text-blue-400">📹 Video & Screen Sharing • 🎙️ Audio Chat • 📝 File Sharing</p>
            </div>
          </CardContent>
        </Card>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900/20 to-slate-900">
      {/* Notification Toast */}
      {showNotification && (
        <div className="fixed top-20 left-1/2 transform -translate-x-1/2 z-50 animate-in fade-in slide-in-from-top-2 duration-300">
          <div className={`px-4 py-2 rounded-full shadow-lg flex items-center gap-2 ${notificationType === 'success' ? 'bg-green-600' :
              notificationType === 'error' ? 'bg-red-600' : 'bg-blue-600'
            } text-white`}>
            <AlertCircle className="w-4 h-4" />
            {showNotification}
          </div>
        </div>
      )}

      {/* Header */}
      <header className="border-b border-slate-700/50 bg-slate-900/50 backdrop-blur-xl sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <Link href="/">
              <Button variant="ghost" size="sm" className="text-white hover:text-blue-400">
                <Home className="w-4 h-4 mr-2" />
                Home
              </Button>
            </Link>
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5 text-blue-400" />
              <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
                {room?.name || 'Live Discussion'}
              </h1>
              {isHost && <Crown className="w-5 h-5 text-yellow-500" />}
            </div>
            <div className="flex gap-2">
              {isHost && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowAdminPanel(!showAdminPanel)}
                  className="border-slate-600 text-white hover:bg-slate-700"
                >
                  <Shield className="w-4 h-4 mr-2" />
                  Admin
                </Button>
              )}
              <Button
                variant={isListening ? "destructive" : "outline"}
                size="sm"
                onClick={isListening ? stopVoiceControl : startVoiceControl}
                className={isListening ? "animate-pulse" : "border-slate-600 text-white hover:bg-slate-700"}
              >
                {isListening ? <MicOff className="w-4 h-4 mr-2" /> : <Mic className="w-4 h-4 mr-2" />}
                {isListening ? 'Listening...' : 'Voice Control'}
              </Button>
              <Button variant="outline" size="sm" onClick={copyRoomCode} className="border-slate-600 text-white hover:bg-slate-700">
                {copied ? <Check className="w-4 h-4 mr-2" /> : <Copy className="w-4 h-4 mr-2" />}
                {room?.code}
              </Button>
              <Button variant="outline" size="sm" onClick={copyRoomLink} className="border-slate-600 text-white hover:bg-slate-700">
                <LinkIcon className="w-4 h-4 mr-2" />
                Invite
              </Button>
              <Button variant="outline" size="sm" onClick={leaveRoom} className="border-red-500 text-red-400 hover:bg-red-500/10">
                <LogOut className="w-4 h-4 mr-2" />
                Leave
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Voice Command Feedback */}
      {transcript && (
        <div className="fixed top-20 left-1/2 transform -translate-x-1/2 z-50 animate-in fade-in slide-in-from-top-2 duration-300">
          <div className="bg-blue-600 text-white px-4 py-2 rounded-full shadow-lg flex items-center gap-2">
            <Mic className="w-4 h-4 animate-pulse" />
            &quot;{transcript}&quot;
          </div>
        </div>
      )}

      {/* Recording Indicator */}
      {isRecording && (
        <div className="fixed top-20 right-4 z-50 animate-in fade-in slide-in-from-right-2 duration-300">
          <div className="bg-red-600 text-white px-4 py-2 rounded-full shadow-lg flex items-center gap-2">
            <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
            Recording {formatTime(recordingTime)}
            <Button size="sm" variant="ghost" className="text-white hover:text-white hover:bg-red-700" onClick={stopRecording}>
              <StopCircle className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Admin Panel */}
      {showAdminPanel && isHost && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center">
          <Card className="max-w-md w-full mx-4 max-h-[80vh] overflow-y-auto bg-slate-800 border-slate-700">
            <CardHeader>
              <CardTitle className="flex justify-between items-center text-white">
                <span>Admin Panel</span>
                <Button variant="ghost" size="sm" onClick={() => setShowAdminPanel(false)} className="text-white">
                  <X className="w-4 h-4" />
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h3 className="font-semibold mb-2 text-white">Room Settings</h3>
                <div className="space-y-2">
                  <Button variant="outline" className="w-full justify-start border-slate-600 text-white hover:bg-slate-700" onClick={() => {
                    const newName = prompt('Enter new room name:', room?.name)
                    if (newName && room) {
                      const updatedRoom = { ...room, name: newName }
                      setRoom(updatedRoom)
                      if (activeRooms.has(room.id)) {
                        const roomData = activeRooms.get(room.id)!
                        roomData.room = updatedRoom
                        activeRooms.set(room.id, roomData)
                      }
                      showToast('Room name updated', 'success')
                    }
                    setShowAdminPanel(false)
                  }}>
                    <Settings className="w-4 h-4 mr-2" />
                    Change Room Name
                  </Button>
                </div>
              </div>

              <div>
                <h3 className="font-semibold mb-2 text-white">Manage Participants ({participants.length})</h3>
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {participants.map(participant => (
                    <div key={participant.id} className="flex items-center justify-between p-2 bg-slate-700/50 rounded-lg">
                      <div className="flex items-center gap-2">
                        <span className="text-xl">{participant.avatar}</span>
                        <span className="text-sm font-medium text-white">
                          {participant.name}
                          {participant.id === room?.hostId && <Crown className="w-3 h-3 text-yellow-500 inline ml-1" />}
                        </span>
                      </div>
                      <div className="flex gap-1">
                        {participant.id !== room?.hostId && (
                          <>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => muteParticipant(participant.id)}
                              className="h-8 w-8 p-0 text-white"
                            >
                              {participant.isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => kickParticipant(participant.id)}
                              className="h-8 w-8 p-0 text-red-400"
                            >
                              <UserX className="w-4 h-4" />
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Room Info Bar */}
        <Card className="border-slate-700/50 bg-slate-800/30 mb-6 shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div>
                <p className="text-sm text-slate-400">Room Name</p>
                <p className="font-semibold text-white">{room?.name}</p>
              </div>
              <div>
                <p className="text-sm text-slate-400">Room Code</p>
                <p className="font-mono font-semibold text-white">{room?.code}</p>
              </div>
              <div>
                <p className="text-sm text-slate-400">Host</p>
                <p className="font-semibold text-white">{room?.hostName} {isHost && '(You)'}</p>
              </div>
              <div>
                <p className="text-sm text-slate-400">Participants</p>
                <p className="font-semibold text-white">{participants.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Main Content Area */}
        <div className="flex gap-6 flex-wrap lg:flex-nowrap">
          {/* Video Area */}
          <div className={`flex-1 min-w-0 transition-all duration-300 ${!showChat ? 'w-full' : ''}`}>
            <Card className="border-slate-700/50 bg-slate-800/30 shadow-sm">
              <CardHeader className="pb-2">
                <CardTitle className="text-lg flex items-center justify-between text-white">
                  <span>Video Conference</span>
                  <div className="flex gap-2">
                    {isScreenSharing && <Monitor className="w-4 h-4 text-green-500" />}
                    {isRaisedHand && <span className="text-yellow-500 text-sm">✋ Hand raised</span>}
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {/* Screen Share - Full width when active */}
                  {isScreenSharing && (
                    <div className="relative bg-black rounded-lg overflow-hidden aspect-video md:col-span-2 lg:col-span-3">
                      <video
                        ref={screenVideoRef}
                        autoPlay
                        playsInline
                        className="w-full h-full object-contain"
                      />
                      <div className="absolute bottom-2 left-2 bg-black/70 text-white text-xs px-2 py-1 rounded">
                        Screen Share
                      </div>
                    </div>
                  )}

                  {/* Local Video - FIXED with better visibility */}
                  <div className="relative bg-slate-900 rounded-lg overflow-hidden aspect-video">
                    {isVideoOn && localVideoStream ? (
                      <video
                        ref={localVideoRef}
                        autoPlay
                        playsInline
                        muted
                        className="w-full h-full object-cover"
                        style={{ transform: 'scaleX(-1)' }}
                      />
                    ) : (
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <div className="text-6xl mb-2">{currentUser?.avatar}</div>
                        <p className="text-white text-sm font-medium">{currentUser?.name}</p>
                        <p className="text-slate-400 text-xs mt-1">Camera is off</p>
                        {cameraError && <p className="text-red-400 text-xs mt-2 max-w-[90%] text-center">{cameraError}</p>}
                        {!isCameraInitializing && !cameraError && (
                          <Button
                            onClick={toggleVideo}
                            size="sm"
                            variant="outline"
                            className="mt-3 border-slate-600 text-white hover:bg-slate-700"
                          >
                            <Camera className="w-3 h-3 mr-1" />
                            Turn On Camera
                          </Button>
                        )}
                      </div>
                    )}
                    <div className="absolute bottom-2 left-2 bg-black/70 text-white text-xs px-2 py-1 rounded flex items-center gap-1">
                      {isAudioOn ? <Mic className="w-3 h-3 text-green-400" /> : <MicOff className="w-3 h-3 text-red-400" />}
                      <span className="max-w-[100px] truncate">{currentUser?.name}</span>
                      {isHost && <Crown className="w-3 h-3 ml-1 text-yellow-500" />}
                    </div>
                    {isRaisedHand && (
                      <div className="absolute top-2 right-2 bg-yellow-500 text-white text-xs px-2 py-1 rounded-full">
                        ✋
                      </div>
                    )}
                    {isCameraInitializing && (
                      <div className="absolute inset-0 bg-black/80 flex items-center justify-center">
                        <Loader2 className="w-8 h-8 animate-spin text-blue-400" />
                      </div>
                    )}
                  </div>

                  {/* Other Participants - Show live video from global streams */}
                  {participants.filter(p => p.id !== currentUser?.id).map(participant => {
                    const participantStream = room && activeRooms.has(room.id) 
                      ? activeRooms.get(room.id)!.participantStreams.get(participant.id) 
                      : null
                    
                    return (
                      <div key={participant.id} className="relative bg-slate-900 rounded-lg overflow-hidden aspect-video">
                        {participant.isVideoOn && participantStream ? (
                          <video
                            ref={el => {
                              if (el && participantStream) {
                                el.srcObject = participantStream
                                el.play().catch(e => console.log('Participant video play error:', e))
                              }
                            }}
                            autoPlay
                            playsInline
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="absolute inset-0 flex flex-col items-center justify-center">
                            <div className="text-6xl mb-2">{participant.avatar}</div>
                            <p className="text-white text-sm font-medium text-center px-2">{participant.name}</p>
                            <div className="flex items-center justify-center gap-1 text-slate-400 text-xs mt-1">
                              {participant.isAudioOn ? <Mic className="w-3 h-3 text-green-400" /> : <MicOff className="w-3 h-3 text-red-400" />}
                              {participant.isMuted && <VolumeX className="w-3 h-3" />}
                            </div>
                            {!participant.isVideoOn && (
                              <p className="text-slate-500 text-xs mt-1">Camera off</p>
                            )}
                          </div>
                        )}
                        <div className="absolute bottom-2 left-2 bg-black/70 text-white text-xs px-2 py-1 rounded flex items-center gap-1">
                          {participant.isAudioOn ? <Mic className="w-3 h-3 text-green-400" /> : <MicOff className="w-3 h-3 text-red-400" />}
                          <span className="max-w-[100px] truncate">{participant.name}</span>
                        </div>
                        {participant.isRaisedHand && (
                          <div className="absolute top-2 right-2 bg-yellow-500 text-white text-xs px-2 py-1 rounded-full">
                            ✋
                          </div>
                        )}
                        {participant.id === room?.hostId && (
                          <div className="absolute bottom-2 right-2">
                            <Crown className="w-4 h-4 text-yellow-500" />
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
                {participants.filter(p => p.id !== currentUser?.id).length === 0 && (
                  <div className="text-center py-8 text-slate-400">
                    <Users className="w-12 h-12 mx-auto mb-2 opacity-50" />
                    <p>Waiting for others to join...</p>
                    <p className="text-xs mt-1">Share the room code or invite link</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Control Bar */}
            <div className="flex justify-center gap-3 mt-6 flex-wrap">
              <Button
                onClick={toggleAudio}
                variant={isAudioOn ? "default" : "outline"}
                className={isAudioOn ? "bg-blue-600 hover:bg-blue-700 text-white" : "border-slate-600 text-white hover:bg-slate-700"}
                disabled={isMicrophoneInitializing}
              >
                {isMicrophoneInitializing ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : (isAudioOn ? <Mic className="w-4 h-4 mr-2" /> : <MicOff className="w-4 h-4 mr-2" />)}
                {isMicrophoneInitializing ? "Initializing..." : (isAudioOn ? "Mute" : "Unmute")}
              </Button>
              <Button
                onClick={toggleVideo}
                variant={isVideoOn ? "default" : "outline"}
                className={isVideoOn ? "bg-blue-600 hover:bg-blue-700 text-white" : "border-slate-600 text-white hover:bg-slate-700"}
                disabled={isCameraInitializing}
              >
                {isCameraInitializing ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : (isVideoOn ? <Video className="w-4 h-4 mr-2" /> : <VideoOff className="w-4 h-4 mr-2" />)}
                {isCameraInitializing ? "Initializing..." : (isVideoOn ? "Turn Off" : "Turn On")}
              </Button>
              <Button
                onClick={toggleScreenShare}
                variant={isScreenSharing ? "destructive" : "outline"}
                className={isScreenSharing ? "bg-red-600 hover:bg-red-700 text-white" : "border-slate-600 text-white hover:bg-slate-700"}
              >
                <Monitor className="w-4 h-4 mr-2" />
                {isScreenSharing ? "Stop Sharing" : "Share Screen"}
              </Button>
              <Button
                onClick={toggleRaiseHand}
                variant={isRaisedHand ? "default" : "outline"}
                className={isRaisedHand ? "bg-yellow-500 hover:bg-yellow-600 text-white" : "border-slate-600 text-white hover:bg-slate-700"}
              >
                <MessageSquare className="w-4 h-4 mr-2" />
                {isRaisedHand ? "Lower Hand" : "Raise Hand"}
              </Button>
              <Button
                onClick={isRecording ? stopRecording : startRecording}
                variant="outline"
                className={isRecording ? "bg-red-600 text-white hover:bg-red-700 border-red-600" : "border-slate-600 text-white hover:bg-slate-700"}
              >
                <StopCircle className="w-4 h-4 mr-2" />
                {isRecording ? `Recording ${formatTime(recordingTime)}` : "Record Discussion"}
              </Button>
            </div>
            {cameraError && (
              <p className="text-center text-red-400 text-xs mt-2">{cameraError}</p>
            )}
            {micError && (
              <p className="text-center text-red-400 text-xs mt-1">{micError}</p>
            )}
            {screenError && (
              <p className="text-center text-red-400 text-xs mt-1">{screenError}</p>
            )}
          </div>

          {/* Chat Panel */}
          {showChat && (
            <div className="w-96 flex-shrink-0">
              <Card className="border-slate-700/50 bg-slate-800/30 shadow-sm h-[600px] flex flex-col">
                <CardHeader className="pb-2 flex-row justify-between items-center">
                  <CardTitle className="text-lg flex items-center gap-2 text-white">
                    <MessageSquare className="w-4 h-4" />
                    Chat
                  </CardTitle>
                  <Button variant="ghost" size="sm" onClick={() => setShowChat(false)} className="text-white">
                    <X className="w-4 h-4" />
                  </Button>
                </CardHeader>
                <CardContent className="flex-1 overflow-y-auto">
                  <div className="space-y-4">
                    {messages.map((message) => (
                      <div key={message.id} className={`flex ${message.userId === 'system' ? 'justify-center' : 'justify-start'}`}>
                        {message.userId === 'system' ? (
                          <div className="bg-slate-700/50 text-slate-300 text-xs px-3 py-1 rounded-full">
                            {message.text}
                          </div>
                        ) : (
                          <div className="flex gap-2 max-w-[85%]">
                            <div className="text-2xl">{message.userAvatar}</div>
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-1">
                                <span className="font-semibold text-sm text-white">{message.userName}</span>
                                <span className="text-xs text-slate-400">
                                  {new Date(message.timestamp).toLocaleTimeString()}
                                </span>
                              </div>
                              {message.type === 'text' && (
                                <div className="bg-slate-700 rounded-lg p-2">
                                  <p className="text-sm text-white break-words">{message.text}</p>
                                </div>
                              )}
                              {message.type === 'image' && message.fileUrl && (
                                <div className="bg-slate-700 rounded-lg p-2">
                                  <img src={message.fileUrl} alt={message.fileName} className="max-w-full rounded max-h-48 object-cover" />
                                  <p className="text-xs text-slate-300 mt-1">{message.fileName}</p>
                                </div>
                              )}
                              {message.type === 'file' && message.fileUrl && (
                                <div className="bg-slate-700 rounded-lg p-2">
                                  <Paperclip className="w-4 h-4 inline mr-1 text-slate-400" />
                                  <a href={message.fileUrl} download={message.fileName} className="text-blue-400 text-sm underline break-all">
                                    {message.fileName}
                                  </a>
                                </div>
                              )}
                              {message.reactions.length > 0 && (
                                <div className="flex gap-1 mt-1">
                                  {message.reactions.map((reaction, idx) => (
                                    <span key={idx} className="text-xs bg-slate-800 rounded-full px-1">
                                      {reaction.type}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>
                            <div className="relative">
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-6 w-6 p-0 opacity-0 hover:opacity-100 transition-opacity text-white"
                                onClick={() => setShowEmojiPicker(showEmojiPicker === message.id ? null : message.id)}
                              >
                                <Smile className="w-3 h-3" />
                              </Button>
                              {showEmojiPicker === message.id && (
                                <div className="absolute bottom-full right-0 mb-1 bg-slate-700 border border-slate-600 rounded-lg shadow-lg p-1 flex gap-1 z-10">
                                  {emojis.map(emoji => (
                                    <button
                                      key={emoji}
                                      onClick={() => addReaction(message.id, emoji)}
                                      className="hover:bg-slate-600 p-1 rounded text-lg"
                                    >
                                      {emoji}
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                    <div ref={messagesEndRef} />
                  </div>
                </CardContent>
                <div className="p-4 border-t border-slate-700">
                  <div className="flex gap-2">
                    <Input
                      placeholder="Type a message..."
                      value={inputValue}
                      onChange={(e) => setInputValue(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && sendMessage(inputValue)}
                      className="flex-1 bg-slate-700 border-slate-600 text-white placeholder:text-slate-400"
                    />
                    <Input
                      type="file"
                      ref={fileInputRef}
                      onChange={handleFileUpload}
                      className="hidden"
                      multiple
                      accept="image/*,application/pdf,.doc,.docx,.txt"
                    />
                    <Button variant="outline" size="icon" onClick={() => fileInputRef.current?.click()} className="border-slate-600 text-white hover:bg-slate-700">
                      <Paperclip className="w-4 h-4" />
                    </Button>
                    <Button onClick={() => sendMessage(inputValue)} size="icon" className="bg-blue-600 hover:bg-blue-700 text-white">
                      <Send className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </Card>
            </div>
          )}

          {/* Participants Panel */}
          {showParticipants && (
            <div className="w-80 flex-shrink-0">
              <Card className="border-slate-700/50 bg-slate-800/30 shadow-sm">
                <CardHeader className="pb-2 flex-row justify-between items-center">
                  <CardTitle className="text-lg flex items-center gap-2 text-white">
                    <Users className="w-4 h-4" />
                    Participants ({participants.length})
                  </CardTitle>
                  <Button variant="ghost" size="sm" onClick={() => setShowParticipants(false)} className="text-white">
                    <X className="w-4 h-4" />
                  </Button>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2 max-h-[500px] overflow-y-auto">
                    {participants.map((participant) => (
                      <div key={participant.id} className="flex items-center justify-between p-2 hover:bg-slate-700/30 rounded-lg transition-colors">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-2xl flex-shrink-0">{participant.avatar}</span>
                          <div className="min-w-0">
                            <p className="font-medium text-sm flex items-center gap-1 text-white">
                              <span className="truncate">{participant.name}</span>
                              {participant.id === room?.hostId && <Crown className="w-3 h-3 text-yellow-500 flex-shrink-0" />}
                              {participant.id === currentUser?.id && <span className="text-xs text-slate-400 flex-shrink-0">(You)</span>}
                            </p>
                            <div className="flex items-center gap-1 text-xs">
                              {participant.isAudioOn ? <Mic className="w-3 h-3 text-green-400" /> : <MicOff className="w-3 h-3 text-red-400" />}
                              {participant.isVideoOn ? <Video className="w-3 h-3 text-green-400" /> : <VideoOff className="w-3 h-3 text-red-400" />}
                              {participant.isScreenSharing && <Monitor className="w-3 h-3 text-blue-400" />}
                              {participant.isRaisedHand && <span className="text-yellow-500 text-xs">✋</span>}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </div>

        {/* Toggle Buttons for Panels */}
        {!showChat && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowChat(true)}
            className="fixed bottom-4 right-4 shadow-lg bg-slate-800 border-slate-600 text-white hover:bg-slate-700 z-20"
          >
            <MessageSquare className="w-4 h-4 mr-2" />
            Show Chat
          </Button>
        )}
        {!showParticipants && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowParticipants(true)}
            className="fixed bottom-4 right-28 shadow-lg bg-slate-800 border-slate-600 text-white hover:bg-slate-700 z-20"
          >
            <Users className="w-4 h-4 mr-2" />
            Show Participants
          </Button>
        )}
      </div>
    </main>
  )
}