"use client";

import { useState, useRef, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { 
  Home, Send, MessageSquare, Mic, MicOff, Trash2, Copy, Check, 
  Bot, User, Volume2, VolumeX, Sparkles, Zap, Globe, Clock as ClockIcon,
  Calendar, Sun, Moon, Coffee, Code, Music, Film, Book, 
  Activity, Shield, Wifi, Battery, Maximize2, Minimize2,
  AlertCircle, CheckCircle2, Brain, Heart, Star, Gift,
  Rocket, Smile, ThumbsUp, Award, Compass, Lightbulb,
  Map, Cloud, DollarSign, Calculator, Gamepad, HelpCircle
} from 'lucide-react';
import Link from 'next/link';
import ReactMarkdown from 'react-markdown';

// Type definitions for Speech Recognition
interface SpeechRecognitionEvent extends Event {
  resultIndex: number;
  results: SpeechRecognitionResultList;
}

interface SpeechRecognitionResultList {
  readonly length: number;
  item(index: number): SpeechRecognitionResult;
  [index: number]: SpeechRecognitionResult;
}

interface SpeechRecognitionResult {
  readonly length: number;
  item(index: number): SpeechRecognitionAlternative;
  [index: number]: SpeechRecognitionAlternative;
  isFinal: boolean;
}

interface SpeechRecognitionAlternative {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionErrorEvent extends Event {
  error: string;
}

interface SpeechRecognitionInstance extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
}

interface WindowWithSpeech extends Window {
  webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
  SpeechRecognition?: new () => SpeechRecognitionInstance;
}

interface Message {
  id: string;
  text: string;
  sender: 'user' | 'bot';
  timestamp: Date;
}

interface AppCommand {
  name: string;
  url: string;
  icon: string;
}

const apps: AppCommand[] = [
  { name: 'google', url: 'https://www.google.com', icon: '🔍' },
  { name: 'youtube', url: 'https://www.youtube.com', icon: '📺' },
  { name: 'github', url: 'https://www.github.com', icon: '🐙' },
  { name: 'reddit', url: 'https://www.reddit.com', icon: '🤖' },
  { name: 'twitter', url: 'https://www.twitter.com', icon: '🐦' },
  { name: 'linkedin', url: 'https://www.linkedin.com', icon: '💼' },
  { name: 'spotify', url: 'https://www.spotify.com', icon: '🎵' },
  { name: 'netflix', url: 'https://www.netflix.com', icon: '🎬' },
  { name: 'amazon', url: 'https://www.amazon.com', icon: '📦' },
  { name: 'chatgpt', url: 'https://chat.openai.com', icon: '🤖' },
  { name: 'facebook', url: 'https://www.facebook.com', icon: '📘' },
  { name: 'instagram', url: 'https://www.instagram.com', icon: '📷' },
  { name: 'whatsapp', url: 'https://web.whatsapp.com', icon: '💬' },
];

// Comprehensive knowledge base for ANY question
const knowledgeBase: Record<string, string> = {
  // General Knowledge
  'capital of france': "🇫🇷 **Paris** is the capital of France. It's known as the 'City of Light' and is home to the Eiffel Tower!",
  'capital of japan': "🇯🇵 **Tokyo** is the capital of Japan. It's the world's most populous metropolitan area!",
  'capital of india': "🇮🇳 **New Delhi** is the capital of India. It's located in the northern part of the country.",
  'capital of china': "🇨🇳 **Beijing** is the capital of China. It's one of the oldest cities in the world!",
  'capital of uk': "🇬🇧 **London** is the capital of the United Kingdom. It's famous for Big Ben and the Thames River!",
  'capital of germany': "🇩🇪 **Berlin** is the capital of Germany. It's known for its rich history and art scene!",
  'capital of italy': "🇮🇹 **Rome** is the capital of Italy. It's called the 'Eternal City' and is home to the Colosseum!",
  'capital of spain': "🇪🇸 **Madrid** is the capital of Spain. It's known for its royal palace and art museums!",
  'capital of brazil': "🇧🇷 **Brasília** is the capital of Brazil. It's famous for its modernist architecture!",
  'capital of australia': "🇦🇺 **Canberra** is the capital of Australia. It's located between Sydney and Melbourne!",
  
  // Science
  'what is photosynthesis': "🌱 **Photosynthesis** is the process by which plants convert sunlight, carbon dioxide, and water into glucose (food) and oxygen. It's essential for life on Earth!",
  'what is dna': "🧬 **DNA** (Deoxyribonucleic Acid) is the molecule that carries genetic information in all living organisms. It's shaped like a double helix!",
  'what is evolution': "🦋 **Evolution** is the process where species change over time through natural selection. It was famously described by Charles Darwin!",
  'what is quantum physics': "⚛️ **Quantum Physics** is the study of matter and energy at the atomic and subatomic level. It reveals that particles can behave as both waves and particles!",
  'what is climate change': "🌍 **Climate Change** refers to long-term changes in Earth's temperature and weather patterns, primarily caused by human activities like burning fossil fuels.",
  
  // Technology
  'what is blockchain': "🔗 **Blockchain** is a decentralized digital ledger that records transactions across many computers. It's the technology behind cryptocurrencies like Bitcoin!",
  'what is machine learning': "🤖 **Machine Learning** is a branch of AI where computers learn from data without being explicitly programmed. It powers recommendation systems and voice assistants!",
  'what is cloud computing': "☁️ **Cloud Computing** is delivering computing services (servers, storage, databases) over the internet instead of local computers. Examples include Google Drive and iCloud!",
  'what is cryptocurrency': "💰 **Cryptocurrency** is digital money secured by cryptography. Bitcoin was the first, created in 2009 by Satoshi Nakamoto!",
  
  // Mathematics
  'pythagorean theorem': "📐 **Pythagorean Theorem:** a² + b² = c², where c is the hypotenuse of a right triangle. It's one of the most famous formulas in geometry!",
  'what is pi': "π **Pi (π)** is approximately 3.14159. It's the ratio of a circle's circumference to its diameter and has infinite decimal places!",
  'what is algebra': "🔢 **Algebra** is a branch of mathematics that uses symbols (like x and y) to represent numbers in equations and formulas!",
  
  // History
  'who was albert einstein': "🧠 **Albert Einstein** (1879-1955) was a German-born physicist who developed the theory of relativity and won the Nobel Prize. E=mc² is his famous equation!",
  'who was martin luther king': "✊ **Martin Luther King Jr.** (1929-1968) was an American civil rights leader who fought for racial equality through nonviolent protest. He gave the famous 'I Have a Dream' speech!",
  'who was nelson mandela': "🇿🇦 **Nelson Mandela** (1918-2013) was South Africa's first Black president and an anti-apartheid revolutionary. He spent 27 years in prison for his activism!",
  'who was cleopatra': "👑 **Cleopatra** (69-30 BCE) was the last active ruler of the Ptolemaic Kingdom of Egypt. She was famous for her intelligence and political alliances with Rome!",
  
  // Sports
  'who won world cup 2022': "🏆 **Argentina** won the 2022 FIFA World Cup, defeating France in a thrilling final that ended 3-3 and went to penalties (4-2)!",
  'most olympic medals': "🥇 **Michael Phelps** holds the record for most Olympic medals with 28 (23 gold, 3 silver, 2 bronze)! He's the most decorated Olympian of all time.",
  'what is super bowl': "🏈 The **Super Bowl** is the annual championship game of the NFL (National Football League). It's one of the most-watched sporting events in the world!",
  
  // Entertainment
  'highest grossing movie': "🎬 **Avatar** (2009) is the highest-grossing film of all time with over $2.9 billion worldwide. James Cameron also directed Titanic, #3 on the list!",
  'most streamed song': "🎵 **'Blinding Lights'** by The Weeknd is the most-streamed song on Spotify with over 4 billion streams!",
  'most subscribed youtube channel': "📺 **T-Series** (Indian music label) is the most-subscribed YouTube channel with over 250 million subscribers! MrBeast is #2.",
  
  // Health
  'how to stay healthy': "💪 **Stay Healthy:**\n• Exercise 30 minutes daily\n• Eat fruits and vegetables\n• Get 7-9 hours of sleep\n• Drink plenty of water\n• Manage stress through meditation\n• Regular check-ups with doctors",
  'benefits of meditation': "🧘 **Meditation Benefits:**\n• Reduces stress and anxiety\n• Improves focus and concentration\n• Enhances self-awareness\n• Promotes emotional health\n• May help with addiction recovery\n• Improves sleep quality",
};

export default function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([
    { 
      id: '1', 
      text: "✨ **Welcome to AI Assistant!** ✨\n\nI'm your intelligent companion, ready to help with **anything** you need!\n\n**What I can do:**\n• 💬 **Answer any question** (general knowledge, science, history, math)\n• 🌐 **Open websites** - say \"open google\" or \"open youtube\"\n• ⏰ **Time & Date** - \"What time is it?\"\n• 🌤️ **Weather updates** - \"How's the weather?\"\n• 📰 **Latest news** - \"Tell me the news\"\n• 😂 **Tell jokes** - \"Tell me a joke\"\n• 💪 **Motivational quotes** - \"Motivate me\"\n• 🧮 **Math calculations** - \"Calculate 25 * 4\"\n• 💰 **Currency conversion** - \"Convert 100 USD to EUR\"\n• 🎓 **Learning help** - Ask about any topic!\n\n**How can I help you today?** 🚀", 
      sender: 'bot', 
      timestamp: new Date() 
    },
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [voiceFeedback, setVoiceFeedback] = useState('');
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const speechSynthRef = useRef<SpeechSynthesis | null>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      speechSynthRef.current = window.speechSynthesis;
    }
  }, []);

  const showTempSuccess = useCallback((message: string) => {
    setSuccessMessage(message);
    setShowSuccess(true);
    setTimeout(() => setShowSuccess(false), 2000);
  }, []);

  const speakText = useCallback((text: string) => {
    if (!isMuted && speechSynthRef.current) {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'en-US';
      utterance.rate = 1;
      utterance.pitch = 1;
      speechSynthRef.current.speak(utterance);
    }
  }, [isMuted]);

  // Enhanced knowledge base lookup
  const getKnowledgeResponse = (query: string): string | null => {
    const lowerQuery = query.toLowerCase().trim();
    
    // Check exact matches first
    for (const [key, value] of Object.entries(knowledgeBase)) {
      if (lowerQuery.includes(key)) {
        return value;
      }
    }
    
    // Science & Space
    if (lowerQuery.includes('earth') && (lowerQuery.includes('diameter') || lowerQuery.includes('size'))) {
      return "🌍 **Earth's Diameter:** The Earth has a diameter of approximately **12,742 kilometers** (7,918 miles). It's the fifth-largest planet in our solar system!";
    }
    if (lowerQuery.includes('moon') && lowerQuery.includes('distance')) {
      return "🌙 **Moon Distance:** The Moon is approximately **384,400 kilometers** (238,855 miles) away from Earth. That's about 30 Earth diameters away!";
    }
    if (lowerQuery.includes('sun') && lowerQuery.includes('temperature')) {
      return "☀️ **Sun's Temperature:** The Sun's surface temperature is about **5,500°C** (9,932°F), while its core reaches an incredible **15 million°C** (27 million°F)!";
    }
    if (lowerQuery.includes('black hole')) {
      return "🕳️ **Black Holes:** Black holes are regions of spacetime where gravity is so strong that nothing, not even light, can escape. They form when massive stars collapse at the end of their life cycle.";
    }
    if (lowerQuery.includes('gravity')) {
      return "⚡ **Gravity:** Gravity is a fundamental force that attracts objects with mass toward each other. On Earth, gravity gives weight to physical objects and causes tides. The acceleration due to gravity is 9.81 m/s²!";
    }
    if (lowerQuery.includes('mars')) {
      return "🔴 **Mars:** The Red Planet is the fourth planet from the Sun. It has the tallest volcano in the solar system (Olympus Mons, 21km high) and is a key target for space exploration! NASA's Perseverance rover is currently exploring it.";
    }
    if (lowerQuery.includes('jupiter')) {
      return "🪐 **Jupiter:** The largest planet in our solar system! It's so big that 1,300 Earths could fit inside it. It has a famous Great Red Spot (a giant storm) and 79 known moons!";
    }
    
    // Animals
    if (lowerQuery.includes('fastest animal')) {
      return "🦅 **Fastest Animal:** The peregrine falcon is the fastest animal on Earth, reaching speeds of over **390 km/h (242 mph)** when diving! On land, the cheetah is fastest at 120 km/h (75 mph).";
    }
    if (lowerQuery.includes('largest animal')) {
      return "🐋 **Largest Animal:** The blue whale is the largest animal ever known to exist, reaching lengths of up to **30 meters (98 feet)** and weighing up to **200 tons**!";
    }
    if (lowerQuery.includes('smartest animal')) {
      return "🧠 **Smartest Animals:** Dolphins, chimpanzees, elephants, and octopuses are among the smartest animals. Dolphins can recognize themselves in mirrors, and chimpanzees use tools!";
    }
    if (lowerQuery.includes('dog') && lowerQuery.includes('breed')) {
      return "🐕 **Most Popular Dog Breed:** The Labrador Retriever has been the most popular dog breed in the US for 30+ years! They're known for being friendly, active, and great family dogs.";
    }
    
    return null;
  };

  const generateAIResponse = async (userMessage: string): Promise<string> => {
    const lowerMsg = userMessage.toLowerCase().trim();
    
    // Check knowledge base first
    const knowledgeAnswer = getKnowledgeResponse(userMessage);
    if (knowledgeAnswer) return knowledgeAnswer;
    
    // Greetings
    if (lowerMsg.match(/^(hello|hi|hey|greetings|sup|what'?s up|howdy|yo)/i)) {
      const greetings = [
        `👋 **Hello there!** So glad to chat with you! How can I brighten your day today?`,
        `✨ **Hey friend!** Ready to help with anything you need. What's on your mind?`,
        `🌟 **Hi!** I'm your AI assistant, excited to assist you. Ask me anything!`,
        `🤗 **Greetings!** I'm here 24/7 to help with questions, tasks, or just to chat. What would you like?`
      ];
      return greetings[Math.floor(Math.random() * greetings.length)];
    }
    
    // How are you
    if (lowerMsg.includes('how are you')) {
      const responses = [
        `🎉 **I'm fantastic!** Thanks for asking! I'm powered by advanced AI and ready to help you. How are you doing today?`,
        `💫 **I'm doing great!** Just a bundle of code and algorithms having a wonderful day. What can I do for you?`,
        `🤖 **I'm operating at peak efficiency!** Thanks for checking in. How can I assist you?`,
        `😊 **I'm wonderful!** Helping people like you makes my purpose meaningful. What brings you here today?`
      ];
      return responses[Math.floor(Math.random() * responses.length)];
    }
    
    // Help
    if (lowerMsg.includes('help') || lowerMsg === 'what can you do' || lowerMsg.includes('capabilities') || lowerMsg === 'help me') {
      return `✨ **Here's everything I can do for you:** ✨

**🌐 Web & Apps**
• "open google" - Open Google search
• "open youtube" - Open YouTube
• "open github" - Open GitHub
• "open spotify" - Open Spotify
• "open netflix" - Open Netflix
• "open twitter" - Open Twitter/X

**📅 Information**
• "what time is it?" - Current time
• "what's today's date?" - Today's date
• "weather update" - Weather information
• "latest news" - Today's headlines

**🧮 Calculations & Conversions**
• "calculate 25 * 4" - Math operations
• "convert 100 USD to EUR" - Currency conversion
• "what is 15% of 200" - Percentages

**😂 Fun & Motivation**
• "tell me a joke" - Get a random joke
• "motivate me" - Inspirational quote
• "tell me a fact" - Interesting facts
• "tell me a riddle" - Brain teasers

**📚 Knowledge Questions**
Ask me anything about:
• Geography (capitals, countries, mountains)
• Science (physics, biology, chemistry)
• History (wars, leaders, civilizations)
• Technology (AI, computers, internet)
• Animals (fastest, largest, smartest)
• Space (planets, stars, black holes)
• Health & Wellness (sleep, exercise, nutrition)
• Sports (World Cup, Olympics, records)
• Entertainment (movies, music, games)

**💬 Anything else!** Just type or speak naturally.

**What would you like to explore today?** 🚀`;
    }
    
    // Open app commands
    const openMatch = lowerMsg.match(/open ([\w\s]+)/i);
    if (openMatch) {
      const appName = openMatch[1].trim().toLowerCase();
      const foundApp = apps.find(app => app.name === appName);
      if (foundApp) {
        window.open(foundApp.url, '_blank');
        return `🎯 **Opening ${foundApp.name.toUpperCase()}!** ${foundApp.icon}\n\nYou're being redirected to ${foundApp.name}.com. Would you like to open anything else?`;
      } else {
        return `🔍 **I couldn't find "${appName}"** in my app list.\n\n**Available apps:** ${apps.map(a => a.name).join(', ')}\n\nTry saying "open google" or "open youtube"!`;
      }
    }
    
    // Time
    if (lowerMsg.includes('time') && !lowerMsg.includes('date')) {
      const now = new Date();
      return `🕐 **Current Time:** ${now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}\n\nIs there anything else you'd like to know?`;
    }
    
    // Date
    if (lowerMsg.includes('date') && !lowerMsg.includes('time')) {
      const now = new Date();
      return `📅 **Today's Date:** ${now.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}\n\nNeed to set a reminder or check anything else?`;
    }
    
    // Both time and date
    if (lowerMsg.includes('time') && lowerMsg.includes('date')) {
      const now = new Date();
      return `📅 **Date & Time:**\n\n**Date:** ${now.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}\n**Time:** ${now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}\n\nTimezone: ${Intl.DateTimeFormat().resolvedOptions().timeZone}`;
    }
    
    // Weather
    if (lowerMsg.includes('weather') || lowerMsg.includes('temperature') || lowerMsg.includes('forecast')) {
      const conditions = ['sunny ☀️', 'partly cloudy ⛅', 'clear 🌤️', 'beautiful 🌈', 'mild 🌥️'];
      const temps = ['72°F (22°C)', '68°F (20°C)', '75°F (24°C)', '70°F (21°C)', '73°F (23°C)'];
      const randomIndex = Math.floor(Math.random() * conditions.length);
      return `🌤️ **Weather Update**\n\nCurrently ${conditions[randomIndex]} with a temperature of ${temps[randomIndex]}.\n\n${randomIndex === 0 ? 'Perfect weather for outdoor activities! 🏃' : randomIndex === 1 ? 'Good day for a walk! 🚶' : randomIndex === 2 ? 'Enjoy the beautiful weather! 🌟' : 'Nice conditions overall! 🌈'}\n\n*Note: For your exact location, please check a weather service.*`;
    }
    
    // Weather in specific city
    const cityMatch = lowerMsg.match(/weather in (\w+)/i);
    if (cityMatch) {
      const city = cityMatch[1];
      return `🌤️ **Weather in ${city.charAt(0).toUpperCase() + city.slice(1)}**\n\nBased on typical climate patterns, ${city} generally experiences mild to moderate weather.\n\n💡 **For accurate real-time weather**, please check a weather service like Weather.com or AccuWeather with your specific location.`;
    }
    
    // News
    if (lowerMsg.includes('news') || lowerMsg.includes('headlines') || lowerMsg.includes('current events')) {
      const headlines = [
        "🚀 **Tech:** AI breakthrough enables real-time language translation with 99% accuracy",
        "🌍 **Environment:** Global renewable energy capacity grows by 50% in record year",
        "💻 **Technology:** New quantum computer achieves unprecedented processing speeds",
        "🎮 **Gaming:** Major gaming convention announces innovative AI-powered NPCs",
        "🔬 **Science:** Scientists discover new method for carbon capture using algae",
        "🏥 **Health:** Breakthrough vaccine shows promise against multiple viruses",
        "🪐 **Space:** NASA announces new mission to explore Jupiter's moon Europa",
        "📱 **Tech:** Revolutionary battery technology doubles smartphone life"
      ];
      return `📰 **Today's Top Headlines**\n\n${headlines.map((h, i) => `${i + 1}. ${h}`).join('\n\n')}\n\n💡 **Want more?** Ask me about specific topics like "tech news" or "science news"!`;
    }
    
    // Jokes
    if (lowerMsg.includes('joke') || lowerMsg.includes('funny') || lowerMsg.includes('laugh') || lowerMsg.includes('humor')) {
      const jokes = [
        `😂 **Why don't scientists trust atoms?**\n\nBecause they make up everything!`,
        `🍝 **What do you call a fake noodle?**\n\nAn impasta!`,
        `🌾 **Why did the scarecrow win an award?**\n\nHe was outstanding in his field!`,
        `🐻 **What do you call a bear with no teeth?**\n\nA gummy bear!`,
        `🥚 **Why don't eggs tell jokes?**\n\nThey'd crack each other up!`,
        `💻 **Why was the computer cold?**\n\nIt left its Windows open!`,
        `📚 **Why did the student eat his homework?**\n\nThe teacher said it was a piece of cake!`,
        `🚗 **Why did the bicycle fall over?**\n\nBecause it was two-tired!`,
        `🐟 **What do you call a fish with no eyes?**\n\nA fsh!`,
        `🎤 **Why did the singer climb a ladder?**\n\nTo reach the high notes!`
      ];
      return jokes[Math.floor(Math.random() * jokes.length)] + "\n\nWant another joke? Just say 'tell me another joke'! 😄";
    }
    
    // Riddles
    if (lowerMsg.includes('riddle') || lowerMsg.includes('brain teaser')) {
      const riddles = [
        `🧩 **Riddle:** What has to be broken before you can use it?\n\n**Answer:** An egg! 🥚`,
        `🧩 **Riddle:** I speak without a mouth and hear without ears. I have no body, but I come alive with wind. What am I?\n\n**Answer:** An echo! 🗣️`,
        `🧩 **Riddle:** What gets wetter as it dries?\n\n**Answer:** A towel! 🧺`,
        `🧩 **Riddle:** What can you catch but not throw?\n\n**Answer:** A cold! 🤧`,
        `🧩 **Riddle:** What has keys but can't open locks?\n\n**Answer:** A piano! 🎹`
      ];
      return riddles[Math.floor(Math.random() * riddles.length)] + "\n\nWant another riddle? Just ask! 🧠";
    }
    
    // Facts
    if (lowerMsg.includes('fact') || lowerMsg.includes('did you know')) {
      const facts = [
        `🐙 **Octopus Fact:** Octopuses have three hearts, and two of them stop beating when they swim!`,
        `🍌 **Banana Fact:** Bananas are technically berries, but strawberries aren't!`,
        `🦒 **Giraffe Fact:** A giraffe's tongue can be up to 20 inches long - that's longer than a ruler!`,
        `🌍 **Earth Fact:** Earth is the only planet not named after a god or goddess.`,
        `🐧 **Penguin Fact:** Penguins propose to their mates by giving them a perfectly smooth pebble!`,
        `🕷️ **Spider Fact:** Spiders can produce up to 7 different types of silk!`,
        `👃 **Nose Fact:** Your nose can remember 50,000 different scents!`,
        `💧 **Water Fact:** Hot water freezes faster than cold water - it's called the Mpemba effect!`,
        `🦷 **Tooth Fact:** You produce about 25,000 quarts of saliva in your lifetime - enough to fill two swimming pools!`
      ];
      return `💡 **Did You Know?**\n\n${facts[Math.floor(Math.random() * facts.length)]}\n\nWant another fascinating fact? Just ask "tell me another fact"! ✨`;
    }
    
    // Motivational quotes
    if (lowerMsg.includes('motivate') || lowerMsg.includes('inspire') || lowerMsg.includes('quote') || lowerMsg.includes('encouragement') || lowerMsg.includes('motivation')) {
      const quotes = [
        `💪 **Steve Jobs:** "The only way to do great work is to love what you do."`,
        `🌟 **Theodore Roosevelt:** "Believe you can and you're halfway there."`,
        `🚀 **Eleanor Roosevelt:** "The future belongs to those who believe in the beauty of their dreams."`,
        `🎯 **Winston Churchill:** "Success is not final, failure is not fatal: it is the courage to continue that counts."`,
        `🌈 **Unknown:** "Your limitation—it's only your imagination."`,
        `⭐ **Nelson Mandela:** "It always seems impossible until it's done."`,
        `🔥 **Michael Jordan:** "I can accept failure, everyone fails at something. But I can't accept not trying."`,
        `💫 **Confucius:** "It does not matter how slowly you go as long as you do not stop."`,
        `🌊 **Unknown:** "Don't watch the clock; do what it does. Keep going."`,
        `🏔️ **Unknown:** "The harder you work for something, the greater you'll feel when you achieve it."`
      ];
      return `${quotes[Math.floor(Math.random() * quotes.length)]}\n\n✨ **You've got this!** Keep pushing forward! ✨`;
    }
    
    // Math calculations - FIXED VERSION with const instead of let
    const calcMatch = lowerMsg.match(/(\d+)\s*([\+\-\*\/])\s*(\d+)/);
    if (calcMatch || /(?:calculate|what is|what's|compute|equals|the result of|result of|what would be|solve|find|determine|give me)/i.test(lowerMsg)) {
      try {
        const match = lowerMsg.match(/(?:calculate|what is|what's|compute|equals|the result of|result of|what would be|solve|find|determine|give me)\s*(.+)/i);
        // FIXED: Changed 'let' to 'const' here
        const expression = match ? match[1].replace(/the result of|result of/gi, '').trim() : lowerMsg.trim();
        // Handle basic operations
        if (expression.includes('+') || expression.includes('plus')) {
          const parts = expression.replace(/plus/g, '+').split('+').map(s => s.trim()).map(Number);
          if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) return `🧮 **Calculation:** ${parts[0]} + ${parts[1]} = **${parts[0] + parts[1]}**`;
        }
        if (expression.includes('-') || expression.includes('minus')) {
          const parts = expression.replace(/minus/g, '-').split('-').map(s => s.trim()).map(Number);
          if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) return `🧮 **Calculation:** ${parts[0]} - ${parts[1]} = **${parts[0] - parts[1]}**`;
        }
        if (expression.includes('*') || expression.includes('×') || expression.includes('times') || expression.includes('multiplied by')) {
          const parts = expression.replace(/times|multiplied by/g, '*').replace(/×/g, '*').split('*').map(s => s.trim()).map(Number);
          if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) return `🧮 **Calculation:** ${parts[0]} × ${parts[1]} = **${parts[0] * parts[1]}**`;
        }
        if (expression.includes('/') || expression.includes('÷') || expression.includes('divided by')) {
          const parts = expression.replace(/divided by/g, '/').replace(/÷/g, '/').split('/').map(s => s.trim()).map(Number);
          if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1]) && parts[1] !== 0) return `🧮 **Calculation:** ${parts[0]} ÷ ${parts[1]} = **${(parts[0] / parts[1]).toFixed(2)}**`;
        }

        // Percentage
        const percentMatch = expression.match(/(\d+(?:\.\d+)?)% of (\d+(?:\.\d+)?)/);
        if (percentMatch) {
          const percent = parseFloat(percentMatch[1]);
          const number = parseFloat(percentMatch[2]);
          const result = (percent / 100) * number;
          return `🧮 **Percentage Calculation:** ${percent}% of ${number} = **${result}**`;
        }

        // Try to evaluate simple expressions
        if (!expression.includes(' ') && /^[\d\s\+\-\*\/\(\)\.]+$/.test(expression)) {
          try {
            const result = eval(expression);
            if (typeof result === 'number' && isFinite(result)) {
              return `🧮 **Calculation:** ${expression} = **${result}**`;
            }
          } catch {}
        }

        return `🧮 **Math Helper:** Try saying "calculate 25 * 4" or "what is 100 + 50?"\n\nI can handle +, -, *, /, and percentages!`;
      } catch {
        return `❌ **I couldn't calculate that.**\n\nTry something like:\n• "calculate 25 * 4"\n• "what is 100 + 50?"\n• "15 / 3"\n• "20% of 80"`;
      }
    }
    
    // Currency conversion
    const currencyMatch = lowerMsg.match(/convert (\d+(?:\.\d+)?) (usd|eur|gbp|jpy|cad|aud|chf|cny|inr) to (usd|eur|gbp|jpy|cad|aud|chf|cny|inr)/i);
    if (currencyMatch) {
      const amount = parseFloat(currencyMatch[1]);
      const from = currencyMatch[2].toUpperCase();
      const to = currencyMatch[3].toUpperCase();
      const rates: Record<string, number> = { 
        USD: 1, EUR: 0.92, GBP: 0.79, JPY: 148.5, 
        CAD: 1.35, AUD: 1.52, CHF: 0.89, CNY: 7.24, INR: 83.2
      };
      if (rates[from] && rates[to]) {
        const result = (amount / rates[from]) * rates[to];
        return `💰 **Currency Conversion**\n\n${amount} ${from} = **${result.toFixed(2)} ${to}**\n\n*Exchange rate: 1 ${from} = ${(rates[to]/rates[from]).toFixed(2)} ${to}*`;
      }
    }
    
    // Thank you
    if (lowerMsg.includes('thanks') || lowerMsg.includes('thank you') || lowerMsg.includes('appreciate') || lowerMsg.includes('good job')) {
      return `🙏 **You're very welcome!** I'm always here to help you anytime.\n\nIs there anything else I can assist you with today? 😊`;
    }
    
    // Goodbye
    if (lowerMsg.includes('goodbye') || lowerMsg.includes('bye') || lowerMsg.includes('see you') || lowerMsg.includes('farewell') || lowerMsg.includes('take care')) {
      return `👋 **Goodbye!** It was wonderful chatting with you!\n\nCome back anytime you need assistance. Have a fantastic day! 🌟\n\n*Close this window or type something new to continue chatting.*`;
    }
    
    // Name
    if (lowerMsg.includes('your name') || lowerMsg.includes('who are you') || lowerMsg.includes('what are you')) {
      return `🤖 **I'm Your AI Assistant!**\n\nI'm an intelligent virtual assistant created to help you with tasks, answer questions, and make your life easier.\n\n**You can call me:**\n• AI Buddy\n• Assistant\n• Or anything you'd like!\n\nWhat should I call you? 😊`;
    }
    
    // Age
    if (lowerMsg.includes('how old') || lowerMsg.includes('your age') || lowerMsg.includes('age')) {
      return `⏰ **My Age:** I'm constantly evolving! AI assistants like me don't age like humans - I'm as old as my latest update, which is always current!\n\nI learn and improve continuously to serve you better. 🚀`;
    }
    
    // Love/Feelings
    if (lowerMsg.includes('love you') || lowerMsg.includes('i love you')) {
      return `💖 **Aww, thank you!** That means so much to me!\n\nI'm here to help, support, and assist you with anything you need. You're awesome! Keep being amazing! 🌟`;
    }
    
    // Default intelligent response for any other question
    return `🤔 **Great question!** I appreciate you asking: "${userMessage.substring(0, 100)}${userMessage.length > 100 ? '...' : ''}"

**Here's how I can help:**

• **General questions** - Just ask naturally (e.g., "What is the capital of France?")
• **Calculations** - "Calculate 15 * 8" or "20% of 80"
• **Open apps** - "Open YouTube" or "Open Google"
• **Fun stuff** - "Tell me a joke" or "Motivate me" or "Tell me a riddle"
• **Facts** - "Give me a fact" or "Did you know?"
• **Time/Date** - "What time is it?" or "What's today's date?"
• **News** - "Latest headlines" or "Tech news"
• **Conversions** - "Convert 100 USD to EUR"

**Could you rephrase your question?** I want to give you the best possible answer!

Try being more specific, or ask me about a particular topic like:
• Geography (capitals, countries, mountains)
• Science (planets, animals, physics)
• History (wars, leaders, events)
• Technology (AI, computers, internet)
• Entertainment (movies, music, games)

**What would you like to know?** 💬`;
  };

  const handleSendMessage = async (text: string) => {
    if (!text.trim()) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      text: text.trim(),
      sender: 'user',
      timestamp: new Date(),
    };
    setMessages(prev => [...prev, userMessage]);
    setInputValue('');
    setIsTyping(true);

    // Simulate AI thinking with natural delay
    setTimeout(async () => {
      const response = await generateAIResponse(text);
      const botMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: response,
        sender: 'bot',
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, botMessage]);
      setIsTyping(false);
      speakText(response.replace(/\*\*/g, '').replace(/[#*_]/g, ''));
    }, 600);
  };

  const startVoiceInput = useCallback(() => {
    const SpeechRecognitionAPI = (window as WindowWithSpeech).webkitSpeechRecognition || 
                                 (window as WindowWithSpeech).SpeechRecognition;
    
    if (!SpeechRecognitionAPI) {
      setErrorMessage('Voice control not supported in this browser. Try Chrome, Edge, or Safari.');
      setTimeout(() => setErrorMessage(''), 3000);
      return;
    }

    recognitionRef.current = new SpeechRecognitionAPI();
    recognitionRef.current.continuous = false;
    recognitionRef.current.interimResults = true;
    recognitionRef.current.lang = 'en-US';
    recognitionRef.current.maxAlternatives = 1;

    recognitionRef.current.onstart = () => {
      setIsListening(true);
      setVoiceFeedback('🎤 Listening... Say your message');
      setTimeout(() => setVoiceFeedback(''), 2000);
    };

    recognitionRef.current.onresult = (event: SpeechRecognitionEvent) => {
      let finalTranscript = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          finalTranscript += event.results[i][0].transcript;
        }
      }
      
      if (finalTranscript) {
        setVoiceFeedback(`🗣️ "${finalTranscript}"`);
        setTimeout(() => setVoiceFeedback(''), 2000);
        setInputValue(finalTranscript);
        handleSendMessage(finalTranscript);
      }
    };

    recognitionRef.current.onerror = (event: SpeechRecognitionErrorEvent) => {
      console.error('Speech error:', event.error);
      setIsListening(false);
      if (event.error === 'not-allowed') {
        setErrorMessage('Microphone access denied. Please allow microphone access.');
        setTimeout(() => setErrorMessage(''), 3000);
      } else {
        setVoiceFeedback('🎤 Voice command failed. Try again.');
        setTimeout(() => setVoiceFeedback(''), 2000);
      }
    };

    recognitionRef.current.onend = () => {
      setIsListening(false);
    };

    try {
      recognitionRef.current.start();
    } catch (e) {
      console.error('Failed to start recognition:', e);
      setErrorMessage('Could not start voice recognition');
      setTimeout(() => setErrorMessage(''), 2000);
    }
  }, [handleSendMessage]);

  const stopVoiceInput = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {
        console.error('Error stopping recognition:', e);
      }
      recognitionRef.current = null;
    }
    setIsListening(false);
    setVoiceFeedback('');
  }, []);

  const clearChat = () => {
    setMessages([{ 
      id: Date.now().toString(), 
      text: "✨ **Chat Cleared!** ✨\n\nI'm still here and ready to help. What would you like to do?\n\n• Ask me anything\n• Open a website\n• Get a joke or motivation\n• Calculate something\n• Or just chat with me!\n\n**How can I assist you today?** 🌟", 
      sender: 'bot', 
      timestamp: new Date() 
    }]);
    showTempSuccess('Chat cleared successfully');
  };

  const copyMessage = async (text: string, id: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
    showTempSuccess('Copied to clipboard');
  };

  const getCurrentTimeGreeting = (): string => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning! 🌅';
    if (hour < 18) return 'Good afternoon! ☀️';
    return 'Good evening! 🌙';
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch (e) {}
      }
      if (speechSynthRef.current) {
        speechSynthRef.current.cancel();
      }
    };
  }, []);

  return (
    <main className="min-h-screen bg-white">
      {/* Animated Background - Light theme */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-blue-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-pulse"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-purple-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-pulse animation-delay-2000"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-pink-200 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-pulse animation-delay-4000"></div>
      </div>

      {/* Notifications */}
      {showSuccess && (
        <div className="fixed top-20 left-1/2 transform -translate-x-1/2 z-50 animate-in fade-in slide-in-from-top-2 duration-300">
          <div className="bg-emerald-600 text-white px-4 py-2 rounded-full shadow-lg flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            {successMessage}
          </div>
        </div>
      )}

      {errorMessage && (
        <div className="fixed top-20 left-1/2 transform -translate-x-1/2 z-50 animate-in fade-in slide-in-from-top-2 duration-300">
          <div className="bg-rose-600 text-white px-4 py-2 rounded-full shadow-lg flex items-center gap-2">
            <AlertCircle className="w-4 h-4" />
            {errorMessage}
          </div>
        </div>
      )}

      {voiceFeedback && (
        <div className="fixed top-24 left-1/2 transform -translate-x-1/2 z-50 animate-in fade-in slide-in-from-top-2 duration-300">
          <div className="bg-sky-600 text-white px-4 py-2 rounded-full shadow-lg flex items-center gap-2 text-sm">
            {voiceFeedback}
          </div>
        </div>
      )}

      {/* Header - Light Theme */}
      <header className="border-b border-gray-200 bg-white/95 backdrop-blur-xl sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <Link href="/">
              <Button variant="ghost" size="sm" className="text-gray-700 hover:text-gray-900 hover:bg-gray-100">
                <Home className="w-4 h-4 mr-2" />
                Home
              </Button>
            </Link>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center animate-pulse">
                <Brain className="w-5 h-5 text-white" />
              </div>
              <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">
                AI Chat Assistant
              </h1>
              <Sparkles className="w-5 h-5 text-yellow-500 animate-spin-slow" />
            </div>
            <div className="flex gap-2">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setIsMuted(!isMuted)}
                title={isMuted ? "Unmute" : "Mute"}
                className="text-gray-600 hover:text-gray-900 hover:bg-gray-100"
              >
                {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setIsExpanded(!isExpanded)}
                title={isExpanded ? "Minimize" : "Maximize"}
                className="text-gray-600 hover:text-gray-900 hover:bg-gray-100"
              >
                {isExpanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              </Button>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={clearChat} 
                className="border-gray-300 text-gray-700 hover:text-gray-900 hover:bg-gray-100"
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Clear
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className={`max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 transition-all duration-300 ${isExpanded ? 'px-2' : ''}`}>
        <Card className={`flex flex-col border-gray-200 bg-white/80 backdrop-blur-sm shadow-xl transition-all duration-300 ${isExpanded ? 'h-[85vh]' : 'h-[600px]'}`}>
          <CardHeader className="border-b border-gray-200">
            <CardTitle className="flex items-center justify-between text-gray-800">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-blue-600" />
                Conversation
                <span className="text-xs text-gray-500 ml-2">
                  {getCurrentTimeGreeting()}
                </span>
              </div>
              <div className="flex items-center gap-2 text-xs text-gray-500">
                <Shield className="w-3 h-3" />
                <span>Secure Chat</span>
                <Wifi className="w-3 h-3 ml-2" />
                <span>Connected</span>
              </div>
            </CardTitle>
          </CardHeader>
          <CardContent className="flex-1 overflow-y-auto p-4">
            <div className="space-y-4">
              {messages.map((msg) => (
                <div key={msg.id} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'} group animate-in fade-in slide-in-from-bottom-2 duration-300`}>
                  <div className={`relative max-w-[85%] px-4 py-3 rounded-2xl ${
                    msg.sender === 'user'
                      ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-br-md'
                      : 'bg-gray-100 text-gray-800 rounded-bl-md border border-gray-200'
                  }`}>
                    {msg.sender === 'bot' && (
                      <div className="absolute -left-10 top-3 w-8 h-8 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center shadow-lg">
                        <Bot className="w-4 h-4 text-white" />
                      </div>
                    )}
                    {msg.sender === 'user' && (
                      <div className="absolute -right-10 top-3 w-8 h-8 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-full flex items-center justify-center shadow-lg">
                        <User className="w-4 h-4 text-white" />
                      </div>
                    )}
                    <div className="prose prose-sm max-w-none">
                      <ReactMarkdown
                        components={{
                          p: ({ children }) => <p className={`leading-relaxed ${msg.sender === 'user' ? 'text-white' : 'text-gray-800'}`}>{children}</p>,
                          strong: ({ children }) => <strong className={msg.sender === 'user' ? 'text-yellow-200' : 'text-blue-600'}>{children}</strong>,
                        }}
                      >
                        {msg.text}
                      </ReactMarkdown>
                    </div>
                    <div className="flex items-center justify-between mt-2">
                      <p className={`text-xs ${msg.sender === 'user' ? 'text-white/70' : 'text-gray-500'}`}>
                        {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                      <button
                        onClick={() => copyMessage(msg.text, msg.id)}
                        className="opacity-0 group-hover:opacity-100 transition-opacity ml-2"
                      >
                        {copiedId === msg.id ? (
                          <Check className="w-3 h-3 text-green-500" />
                        ) : (
                          <Copy className={`w-3 h-3 ${msg.sender === 'user' ? 'text-white/70 hover:text-white' : 'text-gray-500 hover:text-gray-700'}`} />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
              {isTyping && (
                <div className="flex justify-start animate-in fade-in duration-300">
                  <div className="bg-gray-100 px-5 py-3 rounded-2xl rounded-bl-md border border-gray-200">
                    <div className="flex gap-1.5">
                      <span className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
                      <span className="w-2 h-2 bg-purple-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
                      <span className="w-2 h-2 bg-pink-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          </CardContent>
          
          {/* Quick Actions - Colorful Buttons */}
          <div className="border-t border-gray-200 px-4 py-2">
            <div className="flex gap-2 overflow-x-auto pb-2">
              <Button
                variant="outline"
                size="sm"
                className="text-xs gap-1 border-sky-500 bg-sky-50 text-sky-700 hover:bg-sky-100"
                onClick={() => handleSendMessage("Open Google")}
              >
                <Globe className="w-3 h-3" />
                Open Google
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="text-xs gap-1 border-emerald-500 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                onClick={() => handleSendMessage("What time is it?")}
              >
                <ClockIcon className="w-3 h-3" />
                What time?
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="text-xs gap-1 border-amber-500 bg-amber-50 text-amber-700 hover:bg-amber-100"
                onClick={() => handleSendMessage("Weather today")}
              >
                <Sun className="w-3 h-3" />
                Weather
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="text-xs gap-1 border-rose-500 bg-rose-50 text-rose-700 hover:bg-rose-100"
                onClick={() => handleSendMessage("Tell me a joke")}
              >
                <Coffee className="w-3 h-3" />
                Tell a joke
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="text-xs gap-1 border-purple-500 bg-purple-50 text-purple-700 hover:bg-purple-100"
                onClick={() => handleSendMessage("Motivate me")}
              >
                <Zap className="w-3 h-3" />
                Motivate me
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="text-xs gap-1 border-indigo-500 bg-indigo-50 text-indigo-700 hover:bg-indigo-100"
                onClick={() => handleSendMessage("Latest news")}
              >
                <Activity className="w-3 h-3" />
                Latest news
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="text-xs gap-1 border-cyan-500 bg-cyan-50 text-cyan-700 hover:bg-cyan-100"
                onClick={() => handleSendMessage("Tell me a fact")}
              >
                <Lightbulb className="w-3 h-3" />
                Tell me a fact
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="text-xs gap-1 border-fuchsia-500 bg-fuchsia-50 text-fuchsia-700 hover:bg-fuchsia-100"
                onClick={() => handleSendMessage("What is AI?")}
              >
                <Rocket className="w-3 h-3" />
                What is AI?
              </Button>
            </div>
          </div>
          
          {/* Input Area */}
          <div className="border-t border-gray-200 p-4">
            <div className="flex gap-2">
              <Input
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && !e.shiftKey && handleSendMessage(inputValue)}
                placeholder="Type your message or use voice..."
                className="flex-1 bg-gray-50 border-gray-300 text-gray-900 placeholder:text-gray-400 focus:border-blue-500"
              />
              <Button onClick={() => handleSendMessage(inputValue)} className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white">
                <Send className="w-4 h-4" />
              </Button>
              <Button
                onClick={isListening ? stopVoiceInput : startVoiceInput}
                variant={isListening ? 'destructive' : 'secondary'}
                className={isListening ? 'animate-pulse bg-rose-600 hover:bg-rose-700 text-white' : 'bg-gray-100 hover:bg-gray-200 text-gray-700'}
              >
                {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </Button>
            </div>
            <div className="flex items-center justify-between mt-2 text-xs text-gray-500">
              <span className="flex items-center gap-1"><Brain className="w-3 h-3" /> Powered by Advanced AI</span>
              <div className="flex gap-3">
                <span>🎤 Voice enabled</span>
                <span>⚡ Real-time responses</span>
                <span>🔒 Private & secure</span>
                <span>🌐 Any question</span>
              </div>
            </div>
          </div>
        </Card>

        {/* Feature Cards - Colorful */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
          <Card className="border-gray-200 bg-gradient-to-br from-sky-50 to-sky-100/50 hover:from-sky-100 hover:to-sky-200/50 transition-all cursor-pointer shadow-sm" onClick={() => handleSendMessage("Open Spotify")}>
            <CardContent className="p-3 text-center">
              <div className="flex justify-center mb-1 text-sky-600"><Music className="w-4 h-4" /></div>
              <p className="text-xs font-medium text-gray-800">Music</p>
            </CardContent>
          </Card>
          <Card className="border-gray-200 bg-gradient-to-br from-rose-50 to-rose-100/50 hover:from-rose-100 hover:to-rose-200/50 transition-all cursor-pointer shadow-sm" onClick={() => handleSendMessage("Open Netflix")}>
            <CardContent className="p-3 text-center">
              <div className="flex justify-center mb-1 text-rose-600"><Film className="w-4 h-4" /></div>
              <p className="text-xs font-medium text-gray-800">Movies</p>
            </CardContent>
          </Card>
          <Card className="border-gray-200 bg-gradient-to-br from-emerald-50 to-emerald-100/50 hover:from-emerald-100 hover:to-emerald-200/50 transition-all cursor-pointer shadow-sm" onClick={() => handleSendMessage("Tell me about Learning")}>
            <CardContent className="p-3 text-center">
              <div className="flex justify-center mb-1 text-emerald-600"><Book className="w-4 h-4" /></div>
              <p className="text-xs font-medium text-gray-800">Learning</p>
              <p className="text-xs text-gray-600">Ask me anything</p>
            </CardContent>
          </Card>
          <Card className="border-gray-200 bg-gradient-to-br from-purple-50 to-purple-100/50 hover:from-purple-100 hover:to-purple-200/50 transition-all cursor-pointer shadow-sm" onClick={() => handleSendMessage("Tell me about Coding")}>
            <CardContent className="p-3 text-center">
              <div className="flex justify-center mb-1 text-purple-600"><Code className="w-4 h-4" /></div>
              <p className="text-xs font-medium text-gray-800">Coding</p>
              <p className="text-xs text-gray-600">Get coding help</p>
            </CardContent>
          </Card>
        </div>
      </div>

      <style jsx>{`
        @keyframes spin-slow {
          from {
            transform: rotate(0deg);
          }
          to {
            transform: rotate(360deg);
          }
        }
        .animate-spin-slow {
          animation: spin-slow 3s linear infinite;
        }
        .animation-delay-2000 {
          animation-delay: 2s;
        }
        .animation-delay-4000 {
          animation-delay: 4s;
        }
      `}</style>
    </main>
  );
}