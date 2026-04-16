"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import {
  MessageCircle,
  Mic,
  Camera,
  Folder,
  Image,
  Users,
  FileText,
  Settings,
  Video,
  Sparkles,
  ChevronRight,
  Star,
  TrendingUp,
  Clock,
  LogOut,
  User,
  Bell,
  Moon,
  Sun,
  Search,
  Menu,
  X,
  ChevronDown,
} from "lucide-react";

export default function HomePage() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(() => {
    if (typeof window !== "undefined") {
      const savedMode = localStorage.getItem("darkMode");
      const systemPrefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
      return savedMode === "true" || (savedMode === null && systemPrefersDark);
    }
    return false;
  });
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [isDarkMode]);

  const apps = [
    {
      name: "AI Chat Assistant",
      description: "Chat with advanced AI models",
      href: "/chat",
      icon: MessageCircle,
      gradient: "from-sky-500 to-blue-600",
      lightBg: "bg-sky-50",
      darkBg: "dark:bg-sky-950",
      iconColor: "text-sky-600 dark:text-sky-400",
      stats: "2.3k chats today",
      popular: true,
    },
    {
      name: "Audio Recorder",
      description: "Record and manage audio files",
      href: "/audio",
      icon: Mic,
      gradient: "from-violet-500 to-purple-600",
      lightBg: "bg-violet-50",
      darkBg: "dark:bg-violet-950",
      iconColor: "text-violet-600 dark:text-violet-400",
      stats: "156 recordings",
      popular: false,
    },
    {
      name: "Camera",
      description: "Take photos and videos",
      href: "/camera",
      icon: Camera,
      gradient: "from-emerald-500 to-teal-600",
      lightBg: "bg-emerald-50",
      darkBg: "dark:bg-emerald-950",
      iconColor: "text-emerald-600 dark:text-emerald-400",
      stats: "342 photos",
      popular: true,
    },
    {
      name: "File Manager",
      description: "Organize your files",
      href: "/files",
      icon: Folder,
      gradient: "from-amber-500 to-orange-600",
      lightBg: "bg-amber-50",
      darkBg: "dark:bg-amber-950",
      iconColor: "text-amber-600 dark:text-amber-400",
      stats: "1.2k files",
      popular: false,
    },
    {
      name: "Image Tools",
      description: "Edit and enhance images",
      href: "/images",
      icon: Image,
      gradient: "from-fuchsia-500 to-pink-600",
      lightBg: "bg-fuchsia-50",
      darkBg: "dark:bg-fuchsia-950",
      iconColor: "text-fuchsia-600 dark:text-fuchsia-400",
      stats: "89 edits",
      popular: true,
    },
    {
      name: "Live Discussion",
      description: "Real-time conversations",
      href: "/live-discussion",
      icon: Users,
      gradient: "from-cyan-500 to-blue-600",
      lightBg: "bg-cyan-50",
      darkBg: "dark:bg-cyan-950",
      iconColor: "text-cyan-600 dark:text-cyan-400",
      stats: "47 online",
      popular: false,
    },
    {
      name: "PDF Viewer",
      description: "View and annotate PDFs",
      href: "/pdf-viewer",
      icon: FileText,
      gradient: "from-rose-500 to-red-600",
      lightBg: "bg-rose-50",
      darkBg: "dark:bg-rose-950",
      iconColor: "text-rose-600 dark:text-rose-400",
      stats: "23 documents",
      popular: false,
    },
    {
      name: "Video Tools",
      description: "Edit and play videos",
      href: "/video",
      icon: Video,
      gradient: "from-indigo-500 to-purple-600",
      lightBg: "bg-indigo-50",
      darkBg: "dark:bg-indigo-950",
      iconColor: "text-indigo-600 dark:text-indigo-400",
      stats: "12 videos",
      popular: true,
    },
  ];

  const query = searchQuery.trim().toLowerCase();
  const filteredApps = apps.filter(
    (app) =>
      app.name.toLowerCase().includes(query) ||
      app.description.toLowerCase().includes(query)
  );

  const noResultsMessage = query
    ? `No apps found matching "${searchQuery}"`
    : "No apps available.";

  const toggleDarkMode = () => {
    const newDarkMode = !isDarkMode;
    setIsDarkMode(newDarkMode);
    localStorage.setItem("darkMode", String(newDarkMode));
    if (newDarkMode) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors duration-300">
      {/* Navigation Bar - Blue Color Scheme */}
      <nav className="sticky top-0 z-50 bg-blue-600 dark:bg-blue-800 border-b border-blue-500 dark:border-blue-700 shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* Logo */}
            <Link href="/" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
              <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center shadow-lg">
                <Sparkles className="w-5 h-5 text-blue-600" />
              </div>
              <span className="text-xl font-bold text-white">
                Voice Assistant
              </span>
            </Link>

            {/* Desktop Navigation Links */}
            <div className="hidden md:flex items-center gap-1">
              <Link
                href="/"
                className="px-3 py-2 text-white/90 hover:text-white hover:bg-blue-500 dark:hover:bg-blue-700 rounded-lg font-medium transition-all duration-200"
              >
                Home
              </Link>
              <Link
                href="/chat"
                className="px-3 py-2 text-white/80 hover:text-white hover:bg-blue-500 dark:hover:bg-blue-700 rounded-lg transition-all duration-200"
              >
                Chat
              </Link>
              <Link
                href="/audio"
                className="px-3 py-2 text-white/80 hover:text-white hover:bg-blue-500 dark:hover:bg-blue-700 rounded-lg transition-all duration-200"
              >
                Audio
              </Link>
              <Link
                href="/video"
                className="px-3 py-2 text-white/80 hover:text-white hover:bg-blue-500 dark:hover:bg-blue-700 rounded-lg transition-all duration-200"
              >
                Video
              </Link>
              <Link
                href="/files"
                className="px-3 py-2 text-white/80 hover:text-white hover:bg-blue-500 dark:hover:bg-blue-700 rounded-lg transition-all duration-200"
              >
                Files
              </Link>
            </div>

            {/* Right side actions */}
            <div className="flex items-center gap-3">
              {/* Search Bar */}
              <div className="relative hidden md:block">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/70" />
                <input
                  type="text"
                  placeholder="Search apps..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-64 pl-9 pr-4 py-1.5 text-sm bg-white/20 dark:bg-white/10 border border-white/30 rounded-full focus:outline-none focus:ring-2 focus:ring-white focus:border-transparent text-white placeholder:text-white/70"
                  aria-label="Search apps"
                />
              </div>

              {/* Dark Mode Toggle */}
              <button
                onClick={toggleDarkMode}
                className="p-2 rounded-full bg-white/20 hover:bg-white/30 transition-all duration-200"
                aria-label={isDarkMode ? "Switch to light mode" : "Switch to dark mode"}
                title={isDarkMode ? "Switch to light mode" : "Switch to dark mode"}
              >
                {isDarkMode ? (
                  <Sun className="w-5 h-5 text-yellow-300" />
                ) : (
                  <Moon className="w-5 h-5 text-white" />
                )}
              </button>

              {/* Notification Bell */}
              <button
                className="relative p-2 rounded-full bg-white/20 hover:bg-white/30 transition-all duration-200"
                aria-label="Notifications"
                title="Notifications"
              >
                <Bell className="w-5 h-5 text-white" />
                <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
              </button>

              {/* Profile Dropdown */}
              <div className="relative">
                <button
                  onClick={() => setIsProfileOpen(!isProfileOpen)}
                  className="flex items-center gap-2 p-1 rounded-full bg-white/20 hover:bg-white/30 transition-all duration-200"
                  aria-label="Profile menu"
                  title="Profile menu"
                >
                  <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-blue-600 text-sm font-semibold shadow-md">
                    JD
                  </div>
                  <ChevronDown
                    className={`w-4 h-4 text-white transition-transform duration-200 ${
                      isProfileOpen ? "rotate-180" : ""
                    }`}
                    aria-hidden="true"
                  />
                </button>

                {/* Dropdown Menu */}
                {isProfileOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setIsProfileOpen(false)}
                      aria-hidden="true"
                    />
                    <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 overflow-hidden z-50">
                      <div className="p-3 border-b border-gray-200 dark:border-gray-700">
                        <div className="font-medium text-gray-900 dark:text-white">
                          John Doe
                        </div>
                        <div className="text-sm text-gray-500 dark:text-gray-400">
                          john@example.com
                        </div>
                      </div>
                      <div className="py-1">
                        <button
                          className="w-full flex items-center gap-3 px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                          aria-label="Profile Settings"
                        >
                          <User className="w-4 h-4" aria-hidden="true" />
                          Profile Settings
                        </button>
                        <Link
                          href="/settings"
                          className="w-full flex items-center gap-3 px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                          onClick={() => setIsProfileOpen(false)}
                        >
                          <Settings className="w-4 h-4" aria-hidden="true" />
                          Account Settings
                        </Link>
                        <hr className="my-1 border-gray-200 dark:border-gray-700" />
                        <button
                          className="w-full flex items-center gap-3 px-4 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                          aria-label="Sign Out"
                        >
                          <LogOut className="w-4 h-4" aria-hidden="true" />
                          Sign Out
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Mobile Menu Button */}
              <button
                onClick={() => setIsMenuOpen(!isMenuOpen)}
                className="md:hidden p-2 rounded-lg bg-white/20 hover:bg-white/30 transition-all duration-200"
                aria-label={isMenuOpen ? "Close menu" : "Open menu"}
                title={isMenuOpen ? "Close menu" : "Open menu"}
              >
                {isMenuOpen ? (
                  <X className="w-6 h-6 text-white" aria-hidden="true" />
                ) : (
                  <Menu className="w-6 h-6 text-white" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Menu */}
        {isMenuOpen && (
          <div className="md:hidden border-t border-blue-500 dark:border-blue-700 bg-blue-600 dark:bg-blue-800">
            <div className="px-4 py-3 space-y-1">
              <Link
                href="/"
                className="block px-3 py-2 text-white/90 hover:text-white hover:bg-blue-500 dark:hover:bg-blue-700 rounded-lg font-medium"
                onClick={() => setIsMenuOpen(false)}
              >
                Home
              </Link>
              <Link
                href="/chat"
                className="block px-3 py-2 text-white/80 hover:text-white hover:bg-blue-500 dark:hover:bg-blue-700 rounded-lg"
                onClick={() => setIsMenuOpen(false)}
              >
                Chat
              </Link>
              <Link
                href="/audio"
                className="block px-3 py-2 text-white/80 hover:text-white hover:bg-blue-500 dark:hover:bg-blue-700 rounded-lg"
                onClick={() => setIsMenuOpen(false)}
              >
                Audio
              </Link>
              <Link
                href="/video"
                className="block px-3 py-2 text-white/80 hover:text-white hover:bg-blue-500 dark:hover:bg-blue-700 rounded-lg"
                onClick={() => setIsMenuOpen(false)}
              >
                Video
              </Link>
              <Link
                href="/files"
                className="block px-3 py-2 text-white/80 hover:text-white hover:bg-blue-500 dark:hover:bg-blue-700 rounded-lg"
                onClick={() => setIsMenuOpen(false)}
              >
                Files
              </Link>
              <div className="pt-2">
                <input
                  type="text"
                  placeholder="Search apps..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full px-4 py-2 text-sm bg-white/20 border border-white/30 rounded-lg focus:outline-none focus:ring-2 focus:ring-white text-white placeholder:text-white/70"
                  aria-label="Search apps"
                />
              </div>
            </div>
          </div>
        )}
      </nav>

      {/* Hero Section */}
      <div className="bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-gray-900 dark:via-gray-900 dark:to-gray-800 border-b border-gray-200 dark:border-gray-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="text-center">
            <div className="inline-flex items-center gap-2 bg-white dark:bg-gray-800 px-4 py-2 rounded-full border border-gray-200 dark:border-gray-700 mb-6 shadow-sm">
              <Sparkles className="w-4 h-4 text-blue-500" aria-hidden="true" />
              <span className="text-sm text-gray-600 dark:text-gray-400">
                AI-Powered Voice Assistant
              </span>
            </div>
            <h1 className="text-5xl md:text-6xl font-bold text-gray-900 dark:text-white mb-6">
              Welcome to{" "}
              <span className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                Voice Assistant
              </span>
            </h1>
            <p className="text-xl text-gray-600 dark:text-gray-400 max-w-2xl mx-auto mb-8">
              Your all-in-one platform for AI chat, audio recording, video
              editing, and document management
            </p>
            <div className="flex gap-4 justify-center">
              <Link
                href="/chat"
                className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl font-medium hover:shadow-lg transition-all hover:scale-105"
              >
                Get Started
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </Link>
              <Link
                href="/settings"
                className="inline-flex items-center gap-2 px-6 py-3 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-xl font-medium border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700 transition-all"
              >
                Configure
                <Settings className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {[
            {
              label: "Active Users",
              value: "10K+",
              icon: Users,
              color: "text-blue-600 dark:text-blue-400",
            },
            {
              label: "Apps Available",
              value: "9",
              icon: Folder,
              color: "text-purple-600 dark:text-purple-400",
            },
            {
              label: "AI Models",
              value: "5",
              icon: Sparkles,
              color: "text-emerald-600 dark:text-emerald-400",
            },
            {
              label: "Happy Users",
              value: "98%",
              icon: Star,
              color: "text-amber-600 dark:text-amber-400",
            },
          ].map((stat, idx) => (
            <div
              key={idx}
              className="bg-white dark:bg-gray-800 rounded-2xl p-6 text-center border border-gray-200 dark:border-gray-700 shadow-sm hover:shadow-md transition-all duration-300"
            >
              <stat.icon className={`w-8 h-8 ${stat.color} mx-auto mb-3`} aria-hidden="true" />
              <div className="text-2xl font-bold text-gray-900 dark:text-white">
                {stat.value}
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                {stat.label}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Apps Grid Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
          <div>
            <h2 className="text-3xl font-bold text-gray-900 dark:text-white">
              All Applications
            </h2>
            <p className="text-gray-600 dark:text-gray-400 mt-2">
              Choose from our powerful suite of tools
            </p>
          </div>
          <div className="flex gap-2">
            <button
              className="px-4 py-2 text-sm bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700 transition-all duration-200"
              aria-label="Show all apps"
            >
              All
            </button>
            <button
              className="px-4 py-2 text-sm text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-all duration-200"
              aria-label="Show recent apps"
            >
              Recent
            </button>
            <button
              className="px-4 py-2 text-sm text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-all duration-200"
              aria-label="Show popular apps"
            >
              Popular
            </button>
          </div>
        </div>

        {filteredApps.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-500 dark:text-gray-400">
              {noResultsMessage}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredApps.map((app) => {
              const Icon = app.icon;
              return (
                <Link
                  key={app.name}
                  href={app.href}
                  className="group relative bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-6 hover:shadow-xl transition-all duration-300 hover:-translate-y-1"
                >
                  <div
                    className={`w-14 h-14 ${app.lightBg} ${app.darkBg} rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300`}
                  >
                    <Icon className={`w-7 h-7 ${app.iconColor}`} aria-hidden="true" />
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                    {app.name}
                  </h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                    {app.description}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-500 mb-4">
                    {app.stats}
                  </p>
                  <div className="flex items-center text-sm font-medium text-gray-500 dark:text-gray-400 group-hover:text-gray-900 dark:group-hover:text-white transition-colors duration-200">
                    Launch
                    <ChevronRight className="w-4 h-4 ml-1 group-hover:translate-x-1 transition-transform duration-200" aria-hidden="true" />
                  </div>
                  {app.popular && (
                    <div className="absolute top-4 right-4 bg-gradient-to-r from-amber-400 to-orange-500 text-white text-xs px-2 py-1 rounded-full flex items-center gap-1 shadow-md">
                      <Star className="w-3 h-3" aria-hidden="true" />
                      Popular
                    </div>
                  )}
                  <div
                    className={`absolute inset-0 rounded-2xl bg-gradient-to-r ${app.gradient} opacity-0 group-hover:opacity-5 transition-opacity duration-300`}
                    aria-hidden="true"
                  />
                </Link>
              );
            })}
          </div>
        )}
      </div>

      {/* Featured Section */}
      <div className="bg-gradient-to-br from-gray-50 to-white dark:from-gray-800 dark:to-gray-900 border-t border-gray-200 dark:border-gray-800 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div>
              <div className="inline-flex items-center gap-2 bg-white dark:bg-gray-800 px-3 py-1 rounded-full border border-gray-200 dark:border-gray-700 mb-4">
                <TrendingUp className="w-4 h-4 text-blue-500" aria-hidden="true" />
                <span className="text-sm text-gray-600 dark:text-gray-400">
                  Featured
                </span>
              </div>
              <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">
                AI-Powered Voice Recognition
              </h2>
              <p className="text-gray-600 dark:text-gray-400 mb-6 leading-relaxed">
                Experience cutting-edge voice technology with our advanced AI
                assistant. Control apps, transcribe audio, and interact
                naturally with your device.
              </p>
              <div className="flex gap-3">
                <div className="flex -space-x-2">
                  {[1, 2, 3, 4].map((i) => (
                    <div
                      key={i}
                      className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 border-2 border-white dark:border-gray-800"
                      aria-hidden="true"
                    />
                  ))}
                </div>
                <span className="text-sm text-gray-600 dark:text-gray-400">
                  Trusted by 10,000+ users
                </span>
              </div>
            </div>
            <div className="relative">
              <div className="bg-gradient-to-br from-blue-500 to-purple-600 rounded-2xl p-8 text-white shadow-2xl">
                <div className="flex items-center gap-3 mb-4">
                  <Mic className="w-6 h-6" aria-hidden="true" />
                  <span className="font-semibold">
                    Voice Assistant Active
                  </span>
                </div>
                <p className="text-lg leading-relaxed mb-4">
                  &quot;Hey assistant, open PDF viewer and search for
                  documents&quot;
                </p>
                <div className="flex gap-2">
                  <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse" aria-hidden="true" />
                  <span className="text-sm opacity-90">
                    Listening for commands...
                  </span>
                </div>
              </div>
              <div className="absolute -top-4 -right-4 w-24 h-24 bg-blue-500 rounded-full opacity-20 blur-2xl" aria-hidden="true" />
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-800 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-blue-500" aria-hidden="true" />
              <span className="text-gray-700 dark:text-gray-300 font-medium">
                Voice Assistant
              </span>
              <span className="text-gray-400 text-sm">© 2024</span>
            </div>
            <div className="flex gap-6">
              <Link
                href="/"
                className="text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 text-sm transition-colors duration-200"
              >
                Home
              </Link>
              <Link
                href="/chat"
                className="text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 text-sm transition-colors duration-200"
              >
                Chat
              </Link>
              <Link
                href="/settings"
                className="text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 text-sm transition-colors duration-200"
              >
                Settings
              </Link>
              <Link
                href="/files"
                className="text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 text-sm transition-colors duration-200"
              >
                Files
              </Link>
            </div>
            <div className="flex gap-2">
              <Clock className="w-4 h-4 text-gray-400" aria-hidden="true" />
              <span className="text-sm text-gray-500 dark:text-gray-400">
                Real-time sync enabled
              </span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}