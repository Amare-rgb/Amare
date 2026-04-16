'use client'

import { useState, useEffect, useCallback } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Switch } from '@/components/ui/switch'
import { Input } from '@/components/ui/input'

import { 
  Home, Volume2, Mic, Moon, Bell, Save, RotateCcw, 
  User, Globe, Shield, Database, Trash2, Download,
  Palette, Languages, Zap, CheckCircle2, AlertCircle,
  Loader2, Smartphone, Wifi, Battery, Cloud, Lock, Eye
} from 'lucide-react'
import Link from 'next/link'

interface Settings {
  darkMode: boolean
  voiceNotifications: boolean
  soundEnabled: boolean
  autoTranscript: boolean
  notifications: boolean
  autoSaveChats: boolean
  voiceActivation: boolean
  language: string
  themeColor: string
  highContrast: boolean
  reduceMotion: boolean
  autoBackup: boolean
  cloudSync: boolean
  privacyMode: boolean
}

export default function SettingsPage() {
  const [settings, setSettings] = useState<Settings>({
    darkMode: true,
    voiceNotifications: true,
    soundEnabled: true,
    autoTranscript: true,
    notifications: true,
    autoSaveChats: true,
    voiceActivation: false,
    language: 'en',
    themeColor: 'blue',
    highContrast: false,
    reduceMotion: false,
    autoBackup: true,
    cloudSync: false,
    privacyMode: false,
  })

  const [username, setUsername] = useState('User')
  const [email, setEmail] = useState('')
  const [exportData, setExportData] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [saveMessage, setSaveMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  // Load settings on mount - using a separate effect without setState warnings
  useEffect(() => {
    const loadSettings = () => {
      try {
        const savedSettings = localStorage.getItem('voiceAssistantSettings')
        if (savedSettings) {
          const parsedSettings = JSON.parse(savedSettings)
          setSettings(prev => ({ ...prev, ...parsedSettings }))
        }
        
        const savedName = localStorage.getItem('username')
        if (savedName) setUsername(savedName)
        
        const savedEmail = localStorage.getItem('userEmail')
        if (savedEmail) setEmail(savedEmail)
      } catch (error) {
        console.error('Failed to load settings:', error)
      } finally {
        setIsLoading(false)
      }
    }
    
    loadSettings()
  }, []) // Empty dependency array - runs once on mount

  const toggleSetting = useCallback((key: keyof Settings) => {
    setSettings(prev => ({ ...prev, [key]: !prev[key] }))
  }, [])

  const handleSave = useCallback(async () => {
    setIsSaving(true)
    setSaveMessage(null)
    
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 500))
      
      localStorage.setItem('voiceAssistantSettings', JSON.stringify(settings))
      localStorage.setItem('username', username)
      localStorage.setItem('userEmail', email)
      
      setSaveMessage({ type: 'success', text: 'Settings saved successfully!' })
      setTimeout(() => setSaveMessage(null), 3000)
    } catch (error) {
      setSaveMessage({ type: 'error', text: 'Failed to save settings' })
      setTimeout(() => setSaveMessage(null), 3000)
    } finally {
      setIsSaving(false)
    }
  }, [settings, username, email])

  const handleReset = useCallback(() => {
    if (confirm('Reset all settings to default?')) {
      setSettings({
        darkMode: true,
        voiceNotifications: true,
        soundEnabled: true,
        autoTranscript: true,
        notifications: true,
        autoSaveChats: true,
        voiceActivation: false,
        language: 'en',
        themeColor: 'blue',
        highContrast: false,
        reduceMotion: false,
        autoBackup: true,
        cloudSync: false,
        privacyMode: false,
      })
      setUsername('User')
      setEmail('')
      setSaveMessage({ type: 'success', text: 'Settings reset to default' })
      setTimeout(() => setSaveMessage(null), 3000)
    }
  }, [])

  const exportUserData = useCallback(async () => {
    try {
      const data = {
        user: username,
        email: email,
        settings,
        exportDate: new Date().toISOString(),
        version: '1.0.0',
      }
      const jsonStr = JSON.stringify(data, null, 2)
      setExportData(jsonStr)
      const blob = new Blob([jsonStr], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `voice-assistant-settings-${Date.now()}.json`
      a.click()
      URL.revokeObjectURL(url)
      setSaveMessage({ type: 'success', text: 'Data exported successfully!' })
      setTimeout(() => setSaveMessage(null), 3000)
    } catch (error) {
      console.error('Export failed:', error)
      setSaveMessage({ type: 'error', text: 'Export failed' })
      setTimeout(() => setSaveMessage(null), 3000)
    }
  }, [username, email, settings])

  const clearAllData = useCallback(() => {
    if (confirm('⚠️ Warning: This will permanently delete all your data. Are you absolutely sure?')) {
      localStorage.clear()
      sessionStorage.clear()
      setSaveMessage({ type: 'success', text: 'All data cleared. Page will reload...' })
      setTimeout(() => {
        window.location.reload()
      }, 1500)
    }
  }, [])

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900/20 to-slate-900 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="animate-spin w-12 h-12 text-blue-500 mx-auto mb-4" />
          <p className="text-slate-400">Loading settings...</p>
        </div>
      </div>
    )
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900/20 to-slate-900">
      {/* Header */}
      <header className="border-b border-slate-700/50 bg-slate-900/50 backdrop-blur-xl sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <Link href="/">
              <Button variant="ghost" size="sm">
                <Home className="w-4 h-4 mr-2" />
                Home
              </Button>
            </Link>
            <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
              Settings
            </h1>
            <div className="w-16"></div>
          </div>
        </div>
      </header>

      {/* Save Message Toast */}
      {saveMessage && (
        <div className="fixed top-20 left-1/2 transform -translate-x-1/2 z-50 animate-in fade-in slide-in-from-top-2 duration-300">
          <div className={`px-4 py-2 rounded-full shadow-lg flex items-center gap-2 ${
            saveMessage.type === 'success' ? 'bg-green-600' : 'bg-red-600'
          } text-white`}>
            {saveMessage.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
            {saveMessage.text}
          </div>
        </div>
      )}

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Profile Settings */}
        <Card className="border-slate-700/50 bg-slate-800/30">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="w-5 h-5 text-blue-400" />
              Profile Information
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                
                <Input 
                  id="username"
                  value={username} 
                  onChange={(e) => setUsername(e.target.value)} 
                  placeholder="Enter username"
                  className="bg-slate-700/50 border-slate-600"
                />
              </div>
              <div>
                
                <Input 
                  id="email"
                  type="email"
                  value={email} 
                  onChange={(e) => setEmail(e.target.value)} 
                  placeholder="Enter email for sync"
                  className="bg-slate-700/50 border-slate-600"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Voice Settings */}
        <Card className="border-slate-700/50 bg-slate-800/30">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Mic className="w-5 h-5 text-purple-400" />
              Voice Recognition
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-slate-700/30 rounded-lg hover:bg-slate-700/40 transition-colors">
              <div>
                <p className="font-medium">Auto Transcript</p>
                <p className="text-sm text-slate-400">Automatically show transcribed text</p>
              </div>
              <Switch 
                checked={settings.autoTranscript} 
                onCheckedChange={() => toggleSetting('autoTranscript')} 
              />
            </div>
            <div className="flex items-center justify-between p-4 bg-slate-700/30 rounded-lg hover:bg-slate-700/40 transition-colors">
              <div>
                <p className="font-medium">Voice Notifications</p>
                <p className="text-sm text-slate-400">Audio feedback when commands execute</p>
              </div>
              <Switch 
                checked={settings.voiceNotifications} 
                onCheckedChange={() => toggleSetting('voiceNotifications')} 
              />
            </div>
            <div className="flex items-center justify-between p-4 bg-slate-700/30 rounded-lg hover:bg-slate-700/40 transition-colors">
              <div>
                <p className="font-medium">Voice Activation</p>
                <p className="text-sm text-slate-400">Say &quot;Hey Assistant&quot; to activate</p>
              </div>
              <Switch 
                checked={settings.voiceActivation} 
                onCheckedChange={() => toggleSetting('voiceActivation')} 
              />
            </div>
          </CardContent>
        </Card>

        {/* Audio Settings */}
        <Card className="border-slate-700/50 bg-slate-800/30">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Volume2 className="w-5 h-5 text-green-400" />
              Audio & Sound
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between p-4 bg-slate-700/30 rounded-lg hover:bg-slate-700/40 transition-colors">
              <div>
                <p className="font-medium">Sound Effects</p>
                <p className="text-sm text-slate-400">Enable system sounds and feedback</p>
              </div>
              <Switch 
                checked={settings.soundEnabled} 
                onCheckedChange={() => toggleSetting('soundEnabled')} 
              />
            </div>
          </CardContent>
        </Card>

        {/* Appearance Settings */}
        <Card className="border-slate-700/50 bg-slate-800/30">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Palette className="w-5 h-5 text-pink-400" />
              Appearance
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-slate-700/30 rounded-lg hover:bg-slate-700/40 transition-colors">
              <div>
                <p className="font-medium">Dark Mode</p>
                <p className="text-sm text-slate-400">Use dark color scheme</p>
              </div>
              <Switch 
                checked={settings.darkMode} 
                onCheckedChange={() => toggleSetting('darkMode')} 
              />
            </div>
            <div className="flex items-center justify-between p-4 bg-slate-700/30 rounded-lg hover:bg-slate-700/40 transition-colors">
              <div>
                <p className="font-medium">High Contrast</p>
                <p className="text-sm text-slate-400">Increase contrast for better visibility</p>
              </div>
              <Switch 
                checked={settings.highContrast} 
                onCheckedChange={() => toggleSetting('highContrast')} 
              />
            </div>
            <div className="flex items-center justify-between p-4 bg-slate-700/30 rounded-lg hover:bg-slate-700/40 transition-colors">
              <div>
                <p className="font-medium">Reduce Motion</p>
                <p className="text-sm text-slate-400">Minimize animations and transitions</p>
              </div>
              <Switch 
                checked={settings.reduceMotion} 
                onCheckedChange={() => toggleSetting('reduceMotion')} 
              />
            </div>
          </CardContent>
        </Card>

        {/* Notification Settings */}
        <Card className="border-slate-700/50 bg-slate-800/30">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bell className="w-5 h-5 text-yellow-400" />
              Notifications
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between p-4 bg-slate-700/30 rounded-lg hover:bg-slate-700/40 transition-colors">
              <div>
                <p className="font-medium">Enable Notifications</p>
                <p className="text-sm text-slate-400">Receive alerts and updates</p>
              </div>
              <Switch 
                checked={settings.notifications} 
                onCheckedChange={() => toggleSetting('notifications')} 
              />
            </div>
          </CardContent>
        </Card>

        {/* Privacy & Security */}
        <Card className="border-slate-700/50 bg-slate-800/30">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-emerald-400" />
              Privacy & Security
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-slate-700/30 rounded-lg hover:bg-slate-700/40 transition-colors">
              <div>
                <p className="font-medium">Privacy Mode</p>
                <p className="text-sm text-slate-400">Don&apos;t save conversation history</p>
              </div>
              <Switch 
                checked={settings.privacyMode} 
                onCheckedChange={() => toggleSetting('privacyMode')} 
              />
            </div>
          </CardContent>
        </Card>

        {/* Data Management */}
        <Card className="border-slate-700/50 bg-slate-800/30">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="w-5 h-5 text-cyan-400" />
              Data Management
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-slate-700/30 rounded-lg hover:bg-slate-700/40 transition-colors">
              <div>
                <p className="font-medium">Auto Save Chats</p>
                <p className="text-sm text-slate-400">Automatically save chat history</p>
              </div>
              <Switch 
                checked={settings.autoSaveChats} 
                onCheckedChange={() => toggleSetting('autoSaveChats')} 
              />
            </div>
            <div className="flex items-center justify-between p-4 bg-slate-700/30 rounded-lg hover:bg-slate-700/40 transition-colors">
              <div>
                <p className="font-medium">Auto Backup</p>
                <p className="text-sm text-slate-400">Automatically backup your data</p>
              </div>
              <Switch 
                checked={settings.autoBackup} 
                onCheckedChange={() => toggleSetting('autoBackup')} 
              />
            </div>
            <div className="flex items-center justify-between p-4 bg-slate-700/30 rounded-lg hover:bg-slate-700/40 transition-colors">
              <div>
                <p className="font-medium">Cloud Sync</p>
                <p className="text-sm text-slate-400">Sync data across devices</p>
              </div>
              <Switch 
                checked={settings.cloudSync} 
                onCheckedChange={() => toggleSetting('cloudSync')} 
              />
            </div>
            <div className="flex gap-3 pt-2">
              <Button onClick={exportUserData} variant="outline" className="flex-1">
                <Download className="w-4 h-4 mr-2" />
                Export Data
              </Button>
              <Button onClick={clearAllData} variant="destructive" className="flex-1">
                <Trash2 className="w-4 h-4 mr-2" />
                Clear All Data
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Save/Reset Buttons */}
        <div className="flex gap-3 justify-end">
          <Button variant="outline" onClick={handleReset} disabled={isSaving}>
            <RotateCcw className="w-4 h-4 mr-2" />
            Reset All
          </Button>
          <Button onClick={handleSave} disabled={isSaving}>
            {isSaving ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <Save className="w-4 h-4 mr-2" />
            )}
            {isSaving ? 'Saving...' : 'Save Changes'}
          </Button>
        </div>

        {/* Version Info */}
        <div className="text-center text-xs text-slate-500 pt-4">
          <p>Voice Assistant v2.0.0 | Last updated: December 2024</p>
        </div>
      </div>
    </main>
  )
}