import React, { useState, useEffect, useRef } from 'react';
import { BrowserRouter as Router, Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import './App.css';
import { Button } from './components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './components/ui/tabs';
import { Input } from './components/ui/input';
import { Textarea } from './components/ui/textarea';
import { Badge } from './components/ui/badge';
import { Progress } from './components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './components/ui/select';
import { Switch } from './components/ui/switch';
import { Separator } from './components/ui/separator';
import { toast, Toaster } from 'sonner';
import { 
  Home, 
  Heart, 
  Mic, 
  Wind, 
  BookOpen, 
  Edit3, 
  User, 
  Users,
  CreditCard,
  Play, 
  Pause, 
  RotateCcw, 
  Calendar,
  Trophy,
  Sparkles,
  Globe,
  Settings,
  Volume2,
  VolumeX,
  ChevronRight,
  Plus,
  Check
} from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

const i18n = {
  id: {
    appName: 'Abundance Circle',
    tagline: 'Latih syukur, kuatkan niat, tumbuhkan rezeki yang bermanfaat.',
    home: 'Beranda',
    practice: 'Latihan',
    learn: 'Belajar',
    studio: 'Studio',
    me: 'Saya',
    affirmations: 'Afirmasi',
    gratitude: 'Syukur',
    breathCoach: 'Pelatih Napas',
    challenges: 'Tantangan',
    todayPractice: 'Latihan Hari Ini',
    createAffirmation: 'Buat Afirmasi',
    recordVoice: 'Rekam Suara',
    stopRecording: 'Berhenti Merekam',
    playRecording: 'Putar Rekaman',
    saveAffirmation: 'Simpan Afirmasi',
    gratitudeJournal: 'Jurnal Syukur',
    howAreYouFeeling: 'Bagaimana perasaanmu hari ini?',
    writeGratitude: 'Tuliskan hal yang kamu syukuri...',
    saveGratitude: 'Simpan Syukur',
    breathingExercise: 'Latihan Pernapasan',
    selectBreathType: 'Pilih Jenis Pernapasan',
    fourSevenEight: '4-7-8 Pernapasan',
    boxBreathing: 'Pernapasan Kotak',
    selectDuration: 'Pilih Durasi',
    startBreathing: 'Mulai Bernapas',
    inhale: 'Tarik Napas',
    hold: 'Tahan',
    exhale: 'Buang Napas',
    breathingComplete: 'Latihan Pernapasan Selesai!',
    availableChallenges: 'Tantangan Tersedia',
    joinChallenge: 'Ikuti Tantangan',
    completeDay: 'Selesaikan Hari',
    dayComplete: 'Hari Selesai!',
    challengeCompleted: 'Tantangan Selesai!',
    settings: 'Pengaturan',
    language: 'Bahasa',
    indonesian: 'Bahasa Indonesia',
    english: 'English',
    categories: {
      Finance: 'Keuangan',
      Health: 'Kesehatan', 
      Peace: 'Kedamaian',
      Leadership: 'Kepemimpinan',
      Gratitude: 'Syukur'
    },
    moods: {
      1: '😢 Sedih',
      2: '😐 Biasa',
      3: '😊 Senang',
      4: '😄 Gembira', 
      5: '🤩 Luar Biasa'
    }
  },
  en: {
    appName: 'Abundance Circle',
    tagline: 'Train gratitude, align intent, grow meaningful prosperity.',
    home: 'Home',
    practice: 'Practice',
    learn: 'Learn',
    studio: 'Studio',
    me: 'Me',
    affirmations: 'Affirmations',
    gratitude: 'Gratitude',
    breathCoach: 'Breath Coach',
    challenges: 'Challenges',
    todayPractice: 'Today\'s Practice',
    createAffirmation: 'Create Affirmation',
    recordVoice: 'Record Voice',
    stopRecording: 'Stop Recording',
    playRecording: 'Play Recording',
    saveAffirmation: 'Save Affirmation',
    gratitudeJournal: 'Gratitude Journal',
    howAreYouFeeling: 'How are you feeling today?',
    writeGratitude: 'Write what you\'re grateful for...',
    saveGratitude: 'Save Gratitude',
    breathingExercise: 'Breathing Exercise',
    selectBreathType: 'Select Breathing Type',
    fourSevenEight: '4-7-8 Breathing',
    boxBreathing: 'Box Breathing',
    selectDuration: 'Select Duration',
    startBreathing: 'Start Breathing',
    inhale: 'Inhale',
    hold: 'Hold',
    exhale: 'Exhale',
    breathingComplete: 'Breathing Exercise Complete!',
    availableChallenges: 'Available Challenges',
    joinChallenge: 'Join Challenge',
    completeDay: 'Complete Day',
    dayComplete: 'Day Complete!',
    challengeCompleted: 'Challenge Completed!',
    settings: 'Settings',
    language: 'Language',
    indonesian: 'Bahasa Indonesia',
    english: 'English',
    categories: {
      Finance: 'Finance',
      Health: 'Health',
      Peace: 'Peace',
      Leadership: 'Leadership',
      Gratitude: 'Gratitude'
    },
    moods: {
      1: '😢 Sad',
      2: '😐 Neutral',
      3: '😊 Happy',
      4: '😄 Joyful',
      5: '🤩 Amazing'
    }
  }
};

function useApi() {
  const makeRequest = async (endpoint, options = {}) => {
    try {
      const response = await fetch(`${BACKEND_URL}${endpoint}`, {
        headers: {
          'Content-Type': 'application/json',
          ...options.headers,
        },
        ...options,
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('API Error:', error);
      throw error;
    }
  };

  return { makeRequest };
}

function VoiceRecorder({ onRecordingComplete, isRecording, setIsRecording }) {
  const [audioBlob, setAudioBlob] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const mediaRecorderRef = useRef(null);
  const audioRef = useRef(null);
  const chunksRef = useRef([]);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorderRef.current = new MediaRecorder(stream);
      chunksRef.current = [];

      mediaRecorderRef.current.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      mediaRecorderRef.current.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm;codecs=opus' });
        setAudioBlob(blob);
        onRecordingComplete?.(blob);
        
        // Stop all tracks
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorderRef.current.start();
      setIsRecording(true);
    } catch (error) {
      console.error('Error starting recording:', error);
      toast.error('Failed to start recording. Please check microphone permissions.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const playRecording = () => {
    if (audioBlob && !isPlaying) {
      const audioUrl = URL.createObjectURL(audioBlob);
      audioRef.current = new Audio(audioUrl);
      audioRef.current.onended = () => setIsPlaying(false);
      audioRef.current.play();
      setIsPlaying(true);
    }
  };

  const stopPlaying = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      setIsPlaying(false);
    }
  };

  return (
    <div className="flex flex-col items-center space-y-4">
      <div className="flex space-x-2">
        {!isRecording ? (
          <Button onClick={startRecording} className="bg-emerald-500 hover:bg-emerald-600">
            <Mic className="w-4 h-4 mr-2" />
            Record Voice
          </Button>
        ) : (
          <Button onClick={stopRecording} variant="destructive">
            <RotateCcw className="w-4 h-4 mr-2" />
            Stop Recording
          </Button>
        )}
        
        {audioBlob && (
          <Button 
            onClick={isPlaying ? stopPlaying : playRecording}
            variant="outline"
          >
            {isPlaying ? (
              <><Pause className="w-4 h-4 mr-2" /> Stop</>
            ) : (
              <><Play className="w-4 h-4 mr-2" /> Play</>
            )}
          </Button>
        )}
      </div>

      {isRecording && (
        <div className="flex items-center space-x-2 text-red-500">
          <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
          <span className="text-sm">Recording...</span>
        </div>
      )}
    </div>
  );
}

function BreathingCoach({ language }) {
  const [isActive, setIsActive] = useState(false);
  const [breathType, setBreathType] = useState('4-7-8');
  const [duration, setDuration] = useState(2);
  const [currentPhase, setCurrentPhase] = useState('inhale');
  const [timeLeft, setTimeLeft] = useState(4);
  const [cyclesCompleted, setCyclesCompleted] = useState(0);
  const intervalRef = useRef(null);

  const t = i18n[language];

  const breathPatterns = {
    '4-7-8': [
      { phase: 'inhale', duration: 4 },
      { phase: 'hold', duration: 7 },
      { phase: 'exhale', duration: 8 }
    ],
    'box': [
      { phase: 'inhale', duration: 4 },
      { phase: 'hold', duration: 4 },
      { phase: 'exhale', duration: 4 },
      { phase: 'hold', duration: 4 }
    ]
  };

  const startBreathing = () => {
    setIsActive(true);
    setCyclesCompleted(0);
    setCurrentPhase('inhale');
    setTimeLeft(breathPatterns[breathType][0].duration);
    
    let phaseIndex = 0;
    let currentTime = breathPatterns[breathType][0].duration;
    
    intervalRef.current = setInterval(() => {
      currentTime -= 1;
      setTimeLeft(currentTime);
      
      if (currentTime <= 0) {
        phaseIndex = (phaseIndex + 1) % breathPatterns[breathType].length;
        
        if (phaseIndex === 0) {
          setCyclesCompleted(prev => {
            const newCount = prev + 1;
            const totalCycles = duration * 60 / breathPatterns[breathType].reduce((acc, p) => acc + p.duration, 0);
            
            if (newCount >= totalCycles) {
              setIsActive(false);
              toast.success(t.breathingComplete);
              return newCount;
            }
            return newCount;
          });
        }
        
        setCurrentPhase(breathPatterns[breathType][phaseIndex].phase);
        currentTime = breathPatterns[breathType][phaseIndex].duration;
        setTimeLeft(currentTime);
      }
    }, 1000);
  };

  const stopBreathing = () => {
    setIsActive(false);
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }
  };

  useEffect(() => {
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, []);

  const phaseTexts = {
    inhale: t.inhale,
    hold: t.hold,
    exhale: t.exhale
  };

  return (
    <div className="space-y-6">
      {!isActive ? (
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">{t.selectBreathType}</label>
            <Select value={breathType} onValueChange={setBreathType}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="4-7-8">{t.fourSevenEight}</SelectItem>
                <SelectItem value="box">{t.boxBreathing}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">{t.selectDuration}</label>
            <Select value={duration.toString()} onValueChange={(value) => setDuration(parseInt(value))}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="1">1 minute</SelectItem>
                <SelectItem value="2">2 minutes</SelectItem>
                <SelectItem value="3">3 minutes</SelectItem>
                <SelectItem value="5">5 minutes</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Button onClick={startBreathing} className="w-full bg-indigo-700 hover:bg-indigo-800">
            <Wind className="w-4 h-4 mr-2" />
            {t.startBreathing}
          </Button>
        </div>
      ) : (
        <div className="text-center space-y-8">
          <div className="space-y-4">
            <div className={`mx-auto w-32 h-32 rounded-full border-4 flex items-center justify-center transition-all duration-1000 ${
              currentPhase === 'inhale' ? 'bg-emerald-100 border-emerald-500 scale-110' :
              currentPhase === 'exhale' ? 'bg-blue-100 border-blue-500 scale-90' :
              'bg-amber-100 border-amber-500 scale-100'
            }`}>
              <div className="text-center">
                <div className="text-2xl font-bold">{timeLeft}</div>
                <div className="text-sm">{phaseTexts[currentPhase]}</div>
              </div>
            </div>
            
            <div className="text-lg font-medium text-slate-700">
              Cycles: {cyclesCompleted}
            </div>
          </div>

          <Button onClick={stopBreathing} variant="outline">
            Stop
          </Button>
        </div>
      )}
    </div>
  );
}

function PracticeTab({ language }) {
  const [activeSection, setActiveSection] = useState('affirmations');
  const { makeRequest } = useApi();
  const t = i18n[language];

  // Affirmations state
  const [affirmations, setAffirmations] = useState([]);
  const [newAffirmation, setNewAffirmation] = useState('');
  const [affirmationCategory, setAffirmationCategory] = useState('Gratitude');
  const [isRecording, setIsRecording] = useState(false);
  const [voiceBlob, setVoiceBlob] = useState(null);

  // Gratitude Journal state
  const [journalEntries, setJournalEntries] = useState([]);
  const [gratitudeText, setGratitudeText] = useState('');
  const [mood, setMood] = useState(3);

  // Challenges state
  const [challenges, setChallenges] = useState([]);
  const [userChallenges, setUserChallenges] = useState([]);

  useEffect(() => {
    loadAffirmations();
    loadJournalEntries();
    loadChallenges();
  }, [language]);

  const loadAffirmations = async () => {
    try {
      const data = await makeRequest(`/api/affirmations?language=${language}`);
      setAffirmations(data);
    } catch (error) {
      console.error('Failed to load affirmations:', error);
    }
  };

  const loadJournalEntries = async () => {
    try {
      const data = await makeRequest('/api/journal');
      setJournalEntries(data);
    } catch (error) {
      console.error('Failed to load journal entries:', error);
    }
  };

  const loadChallenges = async () => {
    try {
      const data = await makeRequest('/api/challenges');
      setChallenges(data);
    } catch (error) {
      console.error('Failed to load challenges:', error);
    }
  };

  const saveAffirmation = async () => {
    if (!newAffirmation.trim()) return;

    try {
      const affirmationData = {
        text: newAffirmation,
        category: affirmationCategory,
        language: language,
        voice_blob_url: voiceBlob ? URL.createObjectURL(voiceBlob) : null
      };

      await makeRequest('/api/affirmations', {
        method: 'POST',
        body: JSON.stringify(affirmationData),
      });

      toast.success('Affirmation saved successfully!');
      setNewAffirmation('');
      setVoiceBlob(null);
      loadAffirmations();
    } catch (error) {
      toast.error('Failed to save affirmation');
    }
  };

  const saveGratitudeEntry = async () => {
    if (!gratitudeText.trim()) return;

    try {
      const entryData = {
        text: gratitudeText,
        mood: mood,
        language: language
      };

      await makeRequest('/api/journal', {
        method: 'POST',
        body: JSON.stringify(entryData),
      });

      toast.success('Gratitude entry saved!');
      setGratitudeText('');
      setMood(3);
      loadJournalEntries();
    } catch (error) {
      toast.error('Failed to save gratitude entry');
    }
  };

  const joinChallenge = async (challengeId) => {
    try {
      await makeRequest(`/api/challenges/${challengeId}/join`, {
        method: 'POST'
      });
      toast.success('Challenge joined successfully!');
    } catch (error) {
      toast.error('Failed to join challenge');
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {[
          { key: 'affirmations', icon: Sparkles, label: t.affirmations },
          { key: 'gratitude', icon: Heart, label: t.gratitude },
          { key: 'breath', icon: Wind, label: t.breathCoach },
          { key: 'challenges', icon: Trophy, label: t.challenges }
        ].map(({ key, icon: Icon, label }) => (
          <Button
            key={key}
            variant={activeSection === key ? "default" : "outline"}
            className={`h-16 flex flex-col ${activeSection === key ? 'bg-indigo-700' : ''}`}
            onClick={() => setActiveSection(key)}
          >
            <Icon className="w-5 h-5 mb-1" />
            <span className="text-xs">{label}</span>
          </Button>
        ))}
      </div>

      <Card>
        <CardContent className="p-6">
          {activeSection === 'affirmations' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold mb-4">{t.createAffirmation}</h3>
                <div className="space-y-4">
                  <Select value={affirmationCategory} onValueChange={setAffirmationCategory}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(t.categories).map(([key, value]) => (
                        <SelectItem key={key} value={key}>{value}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <Textarea
                    placeholder="Enter your affirmation..."
                    value={newAffirmation}
                    onChange={(e) => setNewAffirmation(e.target.value)}
                    className="min-h-[100px]"
                  />

                  <VoiceRecorder 
                    onRecordingComplete={setVoiceBlob}
                    isRecording={isRecording}
                    setIsRecording={setIsRecording}
                  />

                  <Button onClick={saveAffirmation} className="w-full bg-emerald-500 hover:bg-emerald-600">
                    {t.saveAffirmation}
                  </Button>
                </div>
              </div>

              <Separator />

              <div>
                <h3 className="text-lg font-semibold mb-4">Your Affirmations</h3>
                <div className="space-y-3">
                  {affirmations.map((affirmation) => (
                    <Card key={affirmation.id} className="p-4">
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <Badge variant="outline" className="mb-2">
                            {t.categories[affirmation.category] || affirmation.category}
                          </Badge>
                          <p className="text-sm">{affirmation.text}</p>
                        </div>
                        {affirmation.voice_blob_url && (
                          <Button size="sm" variant="outline">
                            <Volume2 className="w-4 h-4" />
                          </Button>
                        )}
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeSection === 'gratitude' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold mb-4">{t.gratitudeJournal}</h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">{t.howAreYouFeeling}</label>
                    <div className="flex space-x-2">
                      {[1, 2, 3, 4, 5].map((value) => (
                        <Button
                          key={value}
                          variant={mood === value ? "default" : "outline"}
                          className="flex-1 h-12 text-xs"
                          onClick={() => setMood(value)}
                        >
                          {t.moods[value]}
                        </Button>
                      ))}
                    </div>
                  </div>

                  <Textarea
                    placeholder={t.writeGratitude}
                    value={gratitudeText}
                    onChange={(e) => setGratitudeText(e.target.value)}
                    className="min-h-[120px]"
                  />

                  <Button onClick={saveGratitudeEntry} className="w-full bg-emerald-500 hover:bg-emerald-600">
                    {t.saveGratitude}
                  </Button>
                </div>
              </div>

              <Separator />

              <div>
                <h3 className="text-lg font-semibold mb-4">Recent Entries</h3>
                <div className="space-y-3">
                  {journalEntries.slice(0, 5).map((entry) => (
                    <Card key={entry.id} className="p-4">
                      <div className="flex justify-between items-start mb-2">
                        <span className="text-xs text-slate-500">{entry.date}</span>
                        <span className="text-lg">{t.moods[entry.mood]?.split(' ')[0]}</span>
                      </div>
                      <p className="text-sm">{entry.text}</p>
                    </Card>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeSection === 'breath' && (
            <div>
              <h3 className="text-lg font-semibold mb-4">{t.breathingExercise}</h3>
              <BreathingCoach language={language} />
            </div>
          )}

          {activeSection === 'challenges' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold mb-4">{t.availableChallenges}</h3>
                <div className="space-y-4">
                  {challenges.map((challenge) => (
                    <Card key={challenge.id} className="p-4">
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <h4 className="font-medium">{challenge[`title_${language}`]}</h4>
                          <p className="text-sm text-slate-600 mt-1">{challenge[`description_${language}`]}</p>
                          <Badge variant="outline" className="mt-2">
                            {challenge.days} days
                          </Badge>
                        </div>
                        <Button 
                          onClick={() => joinChallenge(challenge.id)}
                          className="bg-indigo-700 hover:bg-indigo-800"
                        >
                          {t.joinChallenge}
                        </Button>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function HomeTab({ language }) {
  const t = i18n[language];
  
  const todayCards = [
    {
      title: t.affirmations,
      description: "3 minutes",
      icon: Sparkles,
      color: "bg-emerald-500",
      action: "Create"
    },
    {
      title: t.breathCoach,
      description: "2 minutes",
      icon: Wind,
      color: "bg-indigo-700",
      action: "Practice"
    },
    {
      title: t.gratitude,
      description: "Write daily entry",
      icon: Heart,
      color: "bg-amber-400 text-slate-900",
      action: "Write"
    },
    {
      title: t.challenges,
      description: "Continue challenge",
      icon: Trophy,
      color: "bg-slate-700",
      action: "Continue"
    }
  ];

  return (
    <div className="space-y-6">
      <div className="text-center py-8">
        <h1 className="text-3xl font-bold text-slate-900 mb-2">{t.appName}</h1>
        <p className="text-slate-600">{t.tagline}</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Calendar className="w-5 h-5 mr-2" />
            {t.todayPractice}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4">
            {todayCards.map((card, index) => (
              <Card key={index} className={`p-4 ${card.color} text-white cursor-pointer hover:shadow-lg transition-shadow`}>
                <div className="flex flex-col items-center text-center space-y-2">
                  <card.icon className="w-8 h-8" />
                  <h3 className="font-medium text-sm">{card.title}</h3>
                  <p className="text-xs opacity-90">{card.description}</p>
                  <Button 
                    size="sm" 
                    variant="secondary" 
                    className="w-full mt-2"
                  >
                    {card.action}
                    <ChevronRight className="w-3 h-3 ml-1" />
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Progress Overview</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <div className="flex justify-between text-sm mb-1">
              <span>Daily Streak</span>
              <span>7 days</span>
            </div>
            <Progress value={70} className="h-2" />
          </div>
          
          <div>
            <div className="flex justify-between text-sm mb-1">
              <span>Weekly Goal</span>
              <span>5/7 completed</span>
            </div>
            <Progress value={71} className="h-2" />
          </div>

          <div className="grid grid-cols-3 gap-4 pt-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-emerald-500">12</div>
              <div className="text-xs text-slate-600">Affirmations</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-indigo-700">8</div>
              <div className="text-xs text-slate-600">Breath Sessions</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-amber-500">15</div>
              <div className="text-xs text-slate-600">Journal Entries</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function MeTab({ language, onLanguageChange }) {
  const [prosumerMode, setProsumerMode] = useState(false);
  const t = i18n[language];

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <User className="w-5 h-5 mr-2" />
            Profile
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="text-center py-6">
            <div className="w-20 h-20 bg-emerald-500 rounded-full flex items-center justify-center mx-auto mb-3">
              <User className="w-10 h-10 text-white" />
            </div>
            <h3 className="font-semibold">Guest User</h3>
            <p className="text-sm text-slate-600">Using offline mode</p>
          </div>

          <Separator />

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <Globe className="w-4 h-4 mr-3 text-slate-600" />
                <span>{t.language}</span>
              </div>
              <Select value={language} onValueChange={onLanguageChange}>
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="id">{t.indonesian}</SelectItem>
                  <SelectItem value="en">{t.english}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <Settings className="w-4 h-4 mr-3 text-slate-600" />
                <div>
                  <div className="font-medium">Prosumer Mode</div>
                  <div className="text-xs text-slate-600">Enable business features</div>
                </div>
              </div>
              <Switch 
                checked={prosumerMode}
                onCheckedChange={setProsumerMode}
              />
            </div>
          </div>

          {prosumerMode && (
            <>
              <Separator />
              <div className="space-y-3">
                <h4 className="font-medium text-slate-900">Business Features</h4>
                <div className="space-y-2">
                  <Button variant="outline" className="w-full justify-start">
                    <Edit3 className="w-4 h-4 mr-3" />
                    Prospect CRM
                  </Button>
                  <Button variant="outline" className="w-full justify-start">
                    <Users className="w-4 h-4 mr-3" />
                    Team Hub
                  </Button>
                  <Button variant="outline" className="w-full justify-start">
                    <CreditCard className="w-4 h-4 mr-3" />
                    Payment Profile
                  </Button>
                </div>
                
                <div className="text-xs text-slate-500 mt-4 p-3 bg-slate-50 rounded">
                  <strong>Disclaimer:</strong> This app provides educational content only. No income guarantees are made. Success depends on individual effort and market conditions.
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function App() {
  const [activeTab, setActiveTab] = useState('home');
  const [language, setLanguage] = useState('id');
  const { makeRequest } = useApi();

  useEffect(() => {
    // Initialize seed data on first load
    const initializeApp = async () => {
      try {
        await makeRequest('/api/seed-data', { method: 'POST' });
        console.log('Seed data initialized');
      } catch (error) {
        console.error('Failed to initialize seed data:', error);
      }
    };

    initializeApp();
  }, []);

  const t = i18n[language];

  const tabs = [
    { key: 'home', icon: Home, label: t.home },
    { key: 'practice', icon: Heart, label: t.practice },
    { key: 'learn', icon: BookOpen, label: t.learn },
    { key: 'studio', icon: Edit3, label: t.studio },
    { key: 'me', icon: User, label: t.me },
  ];

  const renderTabContent = () => {
    switch (activeTab) {
      case 'home':
        return <HomeTab language={language} />;
      case 'practice':
        return <PracticeTab language={language} />;
      case 'learn':
        return (
          <div className="text-center py-12">
            <BookOpen className="w-12 h-12 mx-auto text-slate-400 mb-4" />
            <h3 className="text-lg font-medium text-slate-900 mb-2">Learning Hub</h3>
            <p className="text-slate-600">Coming soon - Quantum Ma'rifat, Wadah Rezeki, and more tracks</p>
          </div>
        );
      case 'studio':
        return (
          <div className="text-center py-12">
            <Edit3 className="w-12 h-12 mx-auto text-slate-400 mb-4" />
            <h3 className="text-lg font-medium text-slate-900 mb-2">Content Studio</h3>
            <p className="text-slate-600">Coming soon - Caption generator and content planner</p>
          </div>
        );
      case 'me':
        return <MeTab language={language} onLanguageChange={setLanguage} />;
      default:
        return <HomeTab language={language} />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-md mx-auto bg-white min-h-screen flex flex-col">
        <main className="flex-1 p-4 pb-20">
          {renderTabContent()}
        </main>

        {/* Bottom Navigation */}
        <div className="fixed bottom-0 left-1/2 transform -translate-x-1/2 w-full max-w-md bg-white border-t border-slate-200">
          <div className="grid grid-cols-5">
            {tabs.map(({ key, icon: Icon, label }) => (
              <button
                key={key}
                className={`p-3 flex flex-col items-center justify-center space-y-1 ${
                  activeTab === key
                    ? 'text-indigo-700 bg-indigo-50'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
                onClick={() => setActiveTab(key)}
              >
                <Icon className="w-5 h-5" />
                <span className="text-xs font-medium">{label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
      
      <Toaster position="top-center" />
    </div>
  );
}

export default App;