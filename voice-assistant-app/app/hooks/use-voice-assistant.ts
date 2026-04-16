'use client'

import { useState, useCallback, useRef, useEffect } from 'react'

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

// Type for event handlers
type SpeechRecognitionEventHandler = (this: SpeechRecognitionInstance, ev: Event) => void
type SpeechRecognitionResultHandler = (this: SpeechRecognitionInstance, ev: SpeechRecognitionEvent) => void
type SpeechRecognitionErrorHandler = (this: SpeechRecognitionInstance, ev: SpeechRecognitionErrorEvent) => void

interface SpeechRecognitionInstance extends EventTarget {
  continuous: boolean
  interimResults: boolean
  lang: string
  maxAlternatives: number
  start: () => void
  stop: () => void
  abort: () => void
  onstart: SpeechRecognitionEventHandler | null
  onresult: SpeechRecognitionResultHandler | null
  onerror: SpeechRecognitionErrorHandler | null
  onend: SpeechRecognitionEventHandler | null
}

interface WindowWithSpeech extends Window {
  webkitSpeechRecognition?: new () => SpeechRecognitionInstance
  SpeechRecognition?: new () => SpeechRecognitionInstance
}

export type VoiceCommand = 
  | 'open google' | 'open youtube' | 'open chat' | 'show images'
  | 'record voice' | 'open camera' | 'capture photo' | 'live discussion'
  | 'open pdf' | 'play audio' | 'open files' | 'open settings'
  | 'go home' | 'back' | 'refresh' | 'scroll up' | 'scroll down'
  | 'take screenshot' | 'read text' | 'stop reading' | 'help'

export interface VoiceAssistantState {
  isListening: boolean
  transcript: string
  lastCommand: VoiceCommand | null
  error: string | null
  isRecording: boolean
  audioUrl: string | null
  isSpeaking: boolean
  supportedCommands: VoiceCommand[]
}

export interface ToastEventDetail {
  title: string
  description: string
  type?: 'success' | 'error' | 'info'
}

declare global {
  interface WindowEventMap {
    'toast': CustomEvent<ToastEventDetail>
    'voice-command': CustomEvent<{ command: VoiceCommand; transcript: string }>
    'take-screenshot': CustomEvent<Record<string, never>>
  }
}

export function useVoiceAssistant() {
  const [state, setState] = useState<VoiceAssistantState>({
    isListening: false,
    transcript: '',
    lastCommand: null,
    error: null,
    isRecording: false,
    audioUrl: null,
    isSpeaking: false,
    supportedCommands: [
      'open google', 'open youtube', 'open chat', 'show images',
      'record voice', 'open camera', 'capture photo', 'live discussion',
      'open pdf', 'play audio', 'open files', 'open settings',
      'go home', 'back', 'refresh', 'scroll up', 'scroll down',
      'take screenshot', 'read text', 'stop reading', 'help'
    ],
  })
  
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null)
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const audioChunksRef = useRef<Blob[]>([])
  const speechSynthRef = useRef<SpeechSynthesis | null>(null)

  // Initialize speech synthesis
  useEffect(() => {
    if (typeof window !== 'undefined') {
      speechSynthRef.current = window.speechSynthesis
    }
    return () => {
      if (speechSynthRef.current) {
        speechSynthRef.current.cancel()
      }
    }
  }, [])

  const logCommand = useCallback(async (command: string, action: string, status: 'success' | 'error' = 'success') => {
    try {
      const response = await fetch('/api/logs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          command, 
          action_executed: action, 
          status,
          timestamp: new Date().toISOString(),
          userAgent: navigator.userAgent
        }),
      })
      if (!response.ok) {
        console.warn('Failed to log command, but continuing execution')
      }
    } catch (error) {
      console.error('Failed to log command:', error)
      // Don't throw - logging is non-critical
    }
  }, [])

  const showToast = useCallback((title: string, description: string, type: 'success' | 'error' | 'info' = 'success') => {
    if (typeof window !== 'undefined') {
      const event = new CustomEvent('toast', { 
        detail: { title, description, type } 
      })
      window.dispatchEvent(event)
    }
  }, [])

  const speakText = useCallback((text: string) => {
    if (speechSynthRef.current) {
      // Cancel any ongoing speech
      speechSynthRef.current.cancel()
      
      const utterance = new SpeechSynthesisUtterance(text)
      utterance.lang = 'en-US'
      utterance.rate = 1
      utterance.pitch = 1
      utterance.volume = 1
      
      utterance.onstart = () => {
        setState(prev => ({ ...prev, isSpeaking: true }))
      }
      
      utterance.onend = () => {
        setState(prev => ({ ...prev, isSpeaking: false }))
      }
      
      utterance.onerror = () => {
        setState(prev => ({ ...prev, isSpeaking: false }))
      }
      
      speechSynthRef.current.speak(utterance)
    }
  }, [])

  const stopSpeaking = useCallback(() => {
    if (speechSynthRef.current) {
      speechSynthRef.current.cancel()
      setState(prev => ({ ...prev, isSpeaking: false }))
    }
  }, [])

  const executeCommand = useCallback(async (command: VoiceCommand) => {
    let action = ''
    let url = ''
    let shouldSpeak = true
    let feedback = ''

    try {
      switch (command) {
        case 'open google':
          window.open('https://google.com', '_blank')
          action = 'Opened Google'
          feedback = 'Opening Google'
          break
        case 'open youtube':
          window.open('https://youtube.com', '_blank')
          action = 'Opened YouTube'
          feedback = 'Opening YouTube'
          break
        case 'open chat':
          url = '/chat'
          action = 'Opened AI Chat'
          feedback = 'Opening AI Chat Assistant'
          break
        case 'show images':
          url = '/images'
          action = 'Opened Image Gallery'
          feedback = 'Opening Image Gallery'
          break
        case 'record voice':
          action = 'Starting voice recording...'
          feedback = 'Starting voice recording'
          // Trigger voice recording
          const recordButton = document.querySelector('[aria-label="Start voice recording"]') as HTMLButtonElement
          if (recordButton) recordButton.click()
          break
        case 'open camera':
          url = '/camera'
          action = 'Opened Camera'
          feedback = 'Opening Camera'
          break
        case 'capture photo':
          action = 'Capture photo triggered'
          feedback = 'Taking photo'
          // Trigger photo capture
          const captureButton = document.querySelector('[aria-label="Capture photo"]') as HTMLButtonElement
          if (captureButton) captureButton.click()
          break
        case 'live discussion':
          url = '/live-discussion'
          action = 'Opened Live Discussion'
          feedback = 'Opening Live Discussion'
          break
        case 'open pdf':
          url = '/pdf-viewer'
          action = 'Opened PDF Viewer'
          feedback = 'Opening PDF Viewer'
          break
        case 'play audio':
          url = '/audio'
          action = 'Opened Audio Player'
          feedback = 'Opening Audio Player'
          break
        case 'open files':
          url = '/files'
          action = 'Opened File Manager'
          feedback = 'Opening File Manager'
          break
        case 'open settings':
          url = '/settings'
          action = 'Opened Settings'
          feedback = 'Opening Settings'
          break
        case 'go home':
          url = '/'
          action = 'Navigated to Home'
          feedback = 'Going home'
          break
        case 'back':
          window.history.back()
          action = 'Navigated back'
          feedback = 'Going back'
          break
        case 'refresh':
          window.location.reload()
          action = 'Refreshed page'
          feedback = 'Refreshing page'
          shouldSpeak = false
          break
        case 'scroll up':
          window.scrollBy({ top: -300, behavior: 'smooth' })
          action = 'Scrolled up'
          feedback = 'Scrolling up'
          break
        case 'scroll down':
          window.scrollBy({ top: 300, behavior: 'smooth' })
          action = 'Scrolled down'
          feedback = 'Scrolling down'
          break
        case 'take screenshot':
          action = 'Screenshot taken'
          feedback = 'Taking screenshot'
          // Trigger screenshot
          const screenshotEvent = new CustomEvent('take-screenshot')
          window.dispatchEvent(screenshotEvent)
          break
        case 'read text':
          const selectedText = window.getSelection()?.toString()
          if (selectedText && selectedText.length > 0) {
            speakText(selectedText)
            action = 'Reading selected text'
            feedback = `Reading: ${selectedText.substring(0, 50)}...`
          } else {
            const mainContent = document.querySelector('main')?.innerText || document.body.innerText
            speakText(mainContent.substring(0, 500))
            action = 'Reading page content'
            feedback = 'Reading page content'
          }
          break
        case 'stop reading':
          stopSpeaking()
          action = 'Stopped reading'
          feedback = 'Stopped reading'
          shouldSpeak = false
          break
        case 'help':
          const helpMessage = `Available voice commands: ${state.supportedCommands.join(', ')}. Say any of these commands to control the app.`
          speakText(helpMessage)
          action = 'Showed help'
          feedback = helpMessage
          break
      }

      if (url) {
        if (url.startsWith('http')) {
          window.open(url, '_blank')
        } else {
          window.location.href = url
        }
      }

      await logCommand(command, action, 'success')
      setState(prev => ({ ...prev, lastCommand: command }))
      
      // Dispatch custom event for other components
      const commandEvent = new CustomEvent('voice-command', { 
        detail: { command, transcript: state.transcript } 
      })
      window.dispatchEvent(commandEvent)
      
      // Show notification
      showToast('Command Executed', action, 'success')
      
      // Speak feedback
      if (shouldSpeak && feedback) {
        speakText(feedback)
      }
    } catch (error) {
      console.error('Error executing command:', error)
      showToast('Command Failed', `Failed to execute: ${command}`, 'error')
      await logCommand(command, action, 'error')
    }
  }, [logCommand, showToast, speakText, stopSpeaking, state.supportedCommands, state.transcript])

  const startListening = useCallback(() => {
    const SpeechRecognitionAPI = (window as WindowWithSpeech).SpeechRecognition || 
                                 (window as WindowWithSpeech).webkitSpeechRecognition
    
    if (!SpeechRecognitionAPI) {
      const errorMsg = 'Speech recognition not supported. Please use Chrome, Edge, or Safari.'
      setState(prev => ({ ...prev, error: errorMsg }))
      showToast('Not Supported', errorMsg, 'error')
      return
    }

    if (recognitionRef.current) {
      recognitionRef.current.stop()
    }

    recognitionRef.current = new SpeechRecognitionAPI()
    recognitionRef.current.continuous = false
    recognitionRef.current.interimResults = true
    recognitionRef.current.lang = 'en-US'
    recognitionRef.current.maxAlternatives = 1

    recognitionRef.current.onstart = () => {
      setState(prev => ({ ...prev, isListening: true, transcript: '', error: null }))
      showToast('Listening', 'Say a command...', 'info')
    }

    recognitionRef.current.onresult = (event: SpeechRecognitionEvent) => {
      let finalTranscript = ''
      let interimTranscript = ''
      
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript
        if (event.results[i].isFinal) {
          finalTranscript += transcript
        } else {
          interimTranscript += transcript
        }
      }

      const displayTranscript = finalTranscript || interimTranscript
      if (displayTranscript) {
        setState(prev => ({ ...prev, transcript: displayTranscript }))
      }

      if (finalTranscript) {
        const lowerTranscript = finalTranscript.toLowerCase().trim()
        
        // Check for matching commands
        let matchedCommand: VoiceCommand | null = null
        for (const cmd of state.supportedCommands) {
          if (lowerTranscript.includes(cmd) || 
              (cmd === 'open google' && lowerTranscript.includes('google')) ||
              (cmd === 'open youtube' && lowerTranscript.includes('youtube'))) {
            matchedCommand = cmd
            break
          }
        }

        if (matchedCommand) {
          executeCommand(matchedCommand)
        } else if (lowerTranscript.includes('help')) {
          executeCommand('help')
        } else {
          showToast('Command Not Recognized', `Try: ${state.supportedCommands.slice(0, 3).join(', ')}...`, 'info')
        }
      }
    }

    recognitionRef.current.onerror = (event: SpeechRecognitionErrorEvent) => {
      let errorMsg = `Error: ${event.error}`
      if (event.error === 'not-allowed') {
        errorMsg = 'Microphone access denied. Please allow microphone access.'
      } else if (event.error === 'network') {
        errorMsg = 'Network error. Check your connection.'
      }
      setState(prev => ({ ...prev, error: errorMsg }))
      showToast('Recognition Error', errorMsg, 'error')
    }

    recognitionRef.current.onend = () => {
      setState(prev => ({ ...prev, isListening: false }))
    }

    try {
      recognitionRef.current.start()
    } catch (error) {
      console.error('Failed to start recognition:', error)
      setState(prev => ({ ...prev, error: 'Could not start voice recognition' }))
    }
  }, [executeCommand, showToast, state.supportedCommands])

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop()
      } catch (error) {
        console.error('Error stopping recognition:', error)
      }
      recognitionRef.current = null
    }
    setState(prev => ({ ...prev, isListening: false }))
  }, [])

  const startVoiceRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      mediaRecorderRef.current = new MediaRecorder(stream)
      audioChunksRef.current = []

      mediaRecorderRef.current.ondataavailable = (event: BlobEvent) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data)
        }
      }

      mediaRecorderRef.current.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/wav' })
        const audioUrl = URL.createObjectURL(audioBlob)
        setState(prev => ({ ...prev, audioUrl, isRecording: false }))
        showToast('Recording Saved', 'Audio recording completed', 'success')
      }

      mediaRecorderRef.current.start()
      setState(prev => ({ ...prev, isRecording: true }))
      showToast('Recording', 'Recording started...', 'info')
    } catch (error) {
      console.error('Error accessing microphone:', error)
      const errorMsg = 'Could not access microphone. Please check permissions.'
      setState(prev => ({ ...prev, error: errorMsg }))
      showToast('Recording Error', errorMsg, 'error')
    }
  }, [showToast])

  const stopVoiceRecording = useCallback(() => {
    if (mediaRecorderRef.current && state.isRecording) {
      mediaRecorderRef.current.stop()
      if (mediaRecorderRef.current.stream) {
        mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop())
      }
      mediaRecorderRef.current = null
    }
  }, [state.isRecording])

  const clearAudioRecording = useCallback(() => {
    if (state.audioUrl) {
      URL.revokeObjectURL(state.audioUrl)
      setState(prev => ({ ...prev, audioUrl: null }))
    }
  }, [state.audioUrl])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop()
        } catch (error) {
          console.error('Error cleaning up recognition:', error)
        }
      }
      if (mediaRecorderRef.current && state.isRecording) {
        try {
          mediaRecorderRef.current.stop()
          if (mediaRecorderRef.current.stream) {
            mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop())
          }
        } catch (error) {
          console.error('Error cleaning up recorder:', error)
        }
      }
      if (speechSynthRef.current) {
        speechSynthRef.current.cancel()
      }
    }
  }, [state.isRecording])

  return {
    ...state,
    startListening,
    stopListening,
    startVoiceRecording,
    stopVoiceRecording,
    clearAudioRecording,
    executeCommand,
    speakText,
    stopSpeaking,
  }
}