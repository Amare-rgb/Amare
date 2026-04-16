import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatTimeAgo(date: Date | string): string {
  const now = new Date();
  const past = new Date(date);
  const diffMs = now.getTime() - past.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins} min ago`;
  if (diffMins < 1440) return `${Math.floor(diffMins / 60)} hours ago`;
  return `${Math.floor(diffMins / 1440)} days ago`;
}

export const commandsList = [
  { command: "open google", action: "Opens Google search", icon: "🌐" },
  { command: "open youtube", action: "Opens YouTube", icon: "📺" },
  { command: "open chat", action: "Opens AI Chat", icon: "💬" },
  { command: "show images", action: "Opens Image Gallery", icon: "🖼️" },
  { command: "record voice", action: "Starts voice recording", icon: "🎙️" },
  { command: "open camera", action: "Opens Camera", icon: "📸" },
  { command: "capture photo", action: "Takes a photo", icon: "📷" },
  { command: "live discussion", action: "Opens Live Chat", icon: "🎥" },
  { command: "open pdf", action: "Opens PDF Viewer", icon: "📄" },
  { command: "play audio", action: "Opens Audio Player", icon: "🎵" },
  { command: "open files", action: "Opens File Manager", icon: "📁" },
  { command: "open settings", action: "Opens Settings", icon: "⚙️" },
];