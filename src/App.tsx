import React, { useState, useEffect } from 'react';
import { 
  Video, 
  FileText, 
  Plus, 
  Trash2, 
  Play, 
  Download, 
  BookOpen, 
  GraduationCap,
  X,
  Search,
  MessageSquare,
  Send,
  Loader2,
  CheckCircle2,
  Circle,
  ChevronRight,
  Home,
  Layout,
  HelpCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Material, Question, Course } from './types';
import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export default function App() {
  const [materials, setMaterials] = useState<Material[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [completedIds, setCompletedIds] = useState<number[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [isAddingCourse, setIsAddingCourse] = useState(false);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'home' | 'video' | 'document'>('home');
  const [isTeacher, setIsTeacher] = useState(false);
  
  // Q&A State
  const [selectedMaterial, setSelectedMaterial] = useState<Material | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [isAsking, setIsAsking] = useState(false);
  const [isAnswering, setIsAnswering] = useState<number | null>(null);

  // AI Chat state
  const [chatOpen, setChatOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState<{ role: 'user' | 'model', text: string }[]>([]);
  const [userInput, setUserInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);

  useEffect(() => {
    fetchMaterials();
    fetchCourses();
    fetchProgress();
  }, []);

  const fetchMaterials = async () => {
    try {
      const res = await fetch('/api/materials');
      const data = await res.json();
      setMaterials(data);
    } catch (err) {
      console.error('Failed to fetch materials', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchCourses = async () => {
    try {
      const res = await fetch('/api/courses');
      const data = await res.json();
      setCourses(data);
    } catch (err) {
      console.error('Failed to fetch courses', err);
    }
  };

  const fetchProgress = async () => {
    try {
      const res = await fetch('/api/progress');
      const data = await res.json();
      setCompletedIds(data);
    } catch (err) {
      console.error('Failed to fetch progress', err);
    }
  };

  const fetchQuestions = async (materialId: number) => {
    try {
      const res = await fetch(`/api/questions/${materialId}`);
      const data = await res.json();
      setQuestions(data);
    } catch (err) {
      console.error('Failed to fetch questions', err);
    }
  };

  const handleToggleProgress = async (id: number) => {
    try {
      await fetch(`/api/progress/${id}/toggle`, { method: 'POST' });
      fetchProgress();
    } catch (err) {
      console.error('Failed to toggle progress', err);
    }
  };

  const handleAddMaterial = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const newMaterial = {
      type: formData.get('type') as string,
      title: formData.get('title') as string,
      description: formData.get('description') as string,
      url: formData.get('url') as string,
      course_id: formData.get('course_id') ? Number(formData.get('course_id')) : null,
    };

    try {
      const res = await fetch('/api/materials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newMaterial),
      });
      if (res.ok) {
        setIsAdding(false);
        fetchMaterials();
      }
    } catch (err) {
      console.error('Failed to add material', err);
    }
  };

  const handleAddCourse = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const newCourse = {
      name: formData.get('name') as string,
      description: formData.get('description') as string,
    };

    try {
      const res = await fetch('/api/courses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newCourse),
      });
      if (res.ok) {
        setIsAddingCourse(false);
        fetchCourses();
      }
    } catch (err) {
      console.error('Failed to add course', err);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this?')) return;
    try {
      await fetch('/api/materials/' + id, { method: 'DELETE' });
      fetchMaterials();
    } catch (err) {
      console.error('Failed to delete material', err);
    }
  };

  const handleDeleteCourse = async (id: number) => {
    if (!confirm('Are you sure? This will un-link all materials from this course.')) return;
    try {
      await fetch('/api/courses/' + id, { method: 'DELETE' });
      fetchCourses();
      fetchMaterials();
    } catch (err) {
      console.error('Failed to delete course', err);
    }
  };

  const handleAskQuestion = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedMaterial) return;
    const formData = new FormData(e.currentTarget);
    const question_text = formData.get('question_text') as string;

    try {
      const res = await fetch('/api/questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ material_id: selectedMaterial.id, question_text }),
      });
      if (res.ok) {
        setIsAsking(false);
        fetchQuestions(selectedMaterial.id);
      }
    } catch (err) {
      console.error('Failed to ask question', err);
    }
  };

  const handleAnswerQuestion = async (questionId: number, answer_text: string) => {
    try {
      const res = await fetch(`/api/questions/${questionId}/answer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answer_text }),
      });
      if (res.ok) {
        setIsAnswering(null);
        if (selectedMaterial) fetchQuestions(selectedMaterial.id);
      }
    } catch (err) {
      console.error('Failed to answer question', err);
    }
  };

  const handleChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userInput.trim()) return;

    const userMsg = userInput;
    setUserInput('');
    setChatMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setIsTyping(true);

    try {
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: userMsg,
        config: {
          systemInstruction: "You are a helpful NEET exam preparation assistant. Answer student questions about biology, physics, and chemistry clearly and concisely. If they ask about materials, refer to the ones uploaded in the platform.",
        }
      });
      
      setChatMessages(prev => [...prev, { role: 'model', text: response.text || "I'm sorry, I couldn't process that." }]);
    } catch (err) {
      console.error('AI error', err);
      setChatMessages(prev => [...prev, { role: 'model', text: "Error connecting to AI assistant." }]);
    } finally {
      setIsTyping(false);
    }
  };

  const filteredMaterials = materials.filter(m => {
    const matchesSearch = m.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                         m.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesTab = activeTab === 'home' || m.type === activeTab;
    return matchesSearch && matchesTab;
  });

  const progressPercentage = materials.length > 0 
    ? Math.round((completedIds.length / materials.length) * 100) 
    : 0;

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Navigation */}
      <nav className="sticky top-0 z-40 w-full glass border-b border-slate-200 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="bg-indigo-600 p-2 rounded-lg text-white">
            <GraduationCap size={24} />
          </div>
          <h1 className="text-2xl font-display font-bold text-slate-900">Neet Verse</h1>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="hidden md:flex items-center bg-slate-100 rounded-full px-4 py-2 gap-2 border border-slate-200">
            <Search size={18} className="text-slate-400" />
            <input 
              type="text" 
              placeholder="Search materials..." 
              className="bg-transparent border-none focus:ring-0 text-sm w-64"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          
          <button 
            onClick={() => setIsTeacher(!isTeacher)}
            className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
              isTeacher ? 'bg-indigo-600 text-white' : 'bg-slate-200 text-slate-700'
            }`}
          >
            {isTeacher ? 'Teacher Mode' : 'Student Mode'}
          </button>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* Progress Tracker (Student Only) */}
        {!isTeacher && (
          <div className="bg-white p-6 rounded-3xl border border-slate-200 mb-10 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-display font-bold text-slate-900">Your Learning Progress</h3>
                <p className="text-sm text-slate-500">{completedIds.length} of {materials.length} materials completed</p>
              </div>
              <div className="text-2xl font-display font-bold text-indigo-600">{progressPercentage}%</div>
            </div>
            <div className="w-full bg-slate-100 h-3 rounded-full overflow-hidden">
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: `${progressPercentage}%` }}
                className="bg-indigo-600 h-full rounded-full"
              />
            </div>
          </div>
        )}

        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <h2 className="text-3xl font-display font-bold text-slate-900 mb-2">
              {activeTab === 'home' ? 'Home Dashboard' : activeTab === 'video' ? 'Video Lectures' : 'Study Materials'}
            </h2>
            <p className="text-slate-500">
              {isTeacher 
                ? 'Manage your curriculum and interact with students.' 
                : 'Stay focused and complete your daily NEET goals.'}
            </p>
          </div>
          
          {isTeacher && (
            <div className="flex gap-3">
              <button 
                onClick={() => setIsAddingCourse(true)}
                className="flex items-center gap-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 px-6 py-3 rounded-xl font-medium transition-all"
              >
                <Layout size={20} />
                New Course
              </button>
              <button 
                onClick={() => setIsAdding(true)}
                className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-xl font-medium transition-all shadow-lg shadow-indigo-200"
              >
                <Plus size={20} />
                Add Material
              </button>
            </div>
          )}
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-8 overflow-x-auto pb-2">
          <button
            onClick={() => setActiveTab('home')}
            className={`flex items-center gap-2 px-6 py-2 rounded-full text-sm font-medium transition-all ${
              activeTab === 'home' 
                ? 'bg-slate-900 text-white shadow-md' 
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <Home size={16} />
            Home
          </button>
          <button
            onClick={() => setActiveTab('video')}
            className={`flex items-center gap-2 px-6 py-2 rounded-full text-sm font-medium transition-all ${
              activeTab === 'video' 
                ? 'bg-slate-900 text-white shadow-md' 
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <Video size={16} />
            Videos
          </button>
          <button
            onClick={() => setActiveTab('document')}
            className={`flex items-center gap-2 px-6 py-2 rounded-full text-sm font-medium transition-all ${
              activeTab === 'document' 
                ? 'bg-slate-900 text-white shadow-md' 
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <FileText size={16} />
            Notes
          </button>
        </div>

        {/* Content Grid */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <Loader2 className="animate-spin text-indigo-600 mb-4" size={40} />
            <p className="text-slate-500">Loading content...</p>
          </div>
        ) : activeTab === 'home' ? (
          <div className="space-y-12">
            {courses.length === 0 && (
              <div className="bg-white rounded-3xl border-2 border-dashed border-slate-200 py-12 flex flex-col items-center justify-center text-center px-6">
                <Layout size={40} className="text-slate-300 mb-4" />
                <h3 className="text-xl font-display font-bold text-slate-900 mb-2">No courses yet</h3>
                <p className="text-slate-500 max-w-md">
                  {isTeacher ? "Create your first course to organize your materials." : "Your teacher hasn't created any courses yet."}
                </p>
              </div>
            )}
            {courses.map(course => {
              const courseMaterials = materials.filter(m => m.course_id === course.id);
              const courseCompleted = courseMaterials.filter(m => completedIds.includes(m.id)).length;
              const courseProgress = courseMaterials.length > 0 ? Math.round((courseCompleted / courseMaterials.length) * 100) : 0;

              return (
                <div key={course.id} className="space-y-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-2xl font-display font-bold text-slate-900 flex items-center gap-3">
                        {course.name}
                        {!isTeacher && courseMaterials.length > 0 && (
                          <span className="text-sm font-sans font-medium text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full">
                            {courseProgress}% Done
                          </span>
                        )}
                      </h3>
                      <p className="text-slate-500 mt-1">{course.description}</p>
                    </div>
                    {isTeacher && (
                      <button 
                        onClick={() => handleDeleteCourse(course.id)}
                        className="text-slate-400 hover:text-red-500 transition-colors"
                      >
                        <Trash2 size={20} />
                      </button>
                    )}
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {courseMaterials.length === 0 ? (
                      <div className="col-span-full py-8 text-slate-400 text-sm italic">
                        No materials added to this course yet.
                      </div>
                    ) : (
                      courseMaterials.map(material => (
                        <MaterialCard 
                          key={material.id} 
                          material={material} 
                          isTeacher={isTeacher} 
                          completedIds={completedIds}
                          onDelete={handleDelete}
                          onToggleProgress={handleToggleProgress}
                          onOpenQA={(m) => {
                            setSelectedMaterial(m);
                            fetchQuestions(m.id);
                          }}
                        />
                      ))
                    )}
                  </div>
                </div>
              );
            })}

            {/* Uncategorized Materials */}
            {materials.filter(m => !m.course_id).length > 0 && (
              <div className="space-y-6 pt-8 border-t border-slate-200">
                <h3 className="text-2xl font-display font-bold text-slate-900">General Materials</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {materials.filter(m => !m.course_id).map(material => (
                    <MaterialCard 
                      key={material.id} 
                      material={material} 
                      isTeacher={isTeacher} 
                      completedIds={completedIds}
                      onDelete={handleDelete}
                      onToggleProgress={handleToggleProgress}
                      onOpenQA={(m) => {
                        setSelectedMaterial(m);
                        fetchQuestions(m.id);
                      }}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : filteredMaterials.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <AnimatePresence mode="popLayout">
              {filteredMaterials.map((material) => (
                <MaterialCard 
                  key={material.id} 
                  material={material} 
                  isTeacher={isTeacher} 
                  completedIds={completedIds}
                  onDelete={handleDelete}
                  onToggleProgress={handleToggleProgress}
                  onOpenQA={(m) => {
                    setSelectedMaterial(m);
                    fetchQuestions(m.id);
                  }}
                />
              ))}
            </AnimatePresence>
          </div>
        ) : (
          <div className="bg-white rounded-3xl border-2 border-dashed border-slate-200 py-20 flex flex-col items-center justify-center text-center px-6">
            <div className="bg-slate-50 p-4 rounded-full mb-4">
              <BookOpen size={40} className="text-slate-300" />
            </div>
            <h3 className="text-xl font-display font-bold text-slate-900 mb-2">No materials found</h3>
            <p className="text-slate-500 max-w-md">
              Try a different search or check another tab.
            </p>
          </div>
        )}
      </main>

      {/* Q&A Modal */}
      <AnimatePresence>
        {selectedMaterial && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedMaterial(null)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-2xl h-[80vh] bg-white rounded-3xl shadow-2xl overflow-hidden flex flex-col"
            >
              <div className="p-6 border-b border-slate-100 flex justify-between items-center">
                <div>
                  <h3 className="text-xl font-display font-bold text-slate-900">Q&A: {selectedMaterial.title}</h3>
                  <p className="text-xs text-slate-500">Ask questions and get answers from your teacher</p>
                </div>
                <button onClick={() => setSelectedMaterial(null)} className="text-slate-400 hover:text-slate-600">
                  <X size={24} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-slate-50">
                {questions.length === 0 ? (
                  <div className="text-center py-10">
                    <p className="text-slate-400">No questions yet. Be the first to ask!</p>
                  </div>
                ) : (
                  questions.map((q) => (
                    <div key={q.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                      <div className="flex items-start gap-3 mb-4">
                        <div className="bg-indigo-100 text-indigo-600 p-2 rounded-lg">
                          <HelpCircle size={18} />
                        </div>
                        <div className="flex-1">
                          <p className="text-slate-800 font-medium">{q.question_text}</p>
                          <p className="text-[10px] text-slate-400 mt-1">
                            {new Date(q.created_at).toLocaleDateString()}
                          </p>
                        </div>
                      </div>

                      {q.answer_text ? (
                        <div className="bg-emerald-50 p-4 rounded-xl border border-emerald-100 flex items-start gap-3">
                          <div className="bg-emerald-100 text-emerald-600 p-1.5 rounded-lg">
                            <GraduationCap size={16} />
                          </div>
                          <div>
                            <p className="text-emerald-900 text-sm font-medium">Teacher's Answer:</p>
                            <p className="text-emerald-800 text-sm mt-1">{q.answer_text}</p>
                          </div>
                        </div>
                      ) : isTeacher ? (
                        <div className="mt-4">
                          {isAnswering === q.id ? (
                            <div className="space-y-2">
                              <textarea 
                                id={`answer-${q.id}`}
                                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                                placeholder="Type your answer..."
                              />
                              <div className="flex gap-2">
                                <button 
                                  onClick={() => {
                                    const val = (document.getElementById(`answer-${q.id}`) as HTMLTextAreaElement).value;
                                    handleAnswerQuestion(q.id, val);
                                  }}
                                  className="bg-indigo-600 text-white px-4 py-1.5 rounded-lg text-xs font-medium"
                                >
                                  Submit Answer
                                </button>
                                <button 
                                  onClick={() => setIsAnswering(null)}
                                  className="bg-slate-100 text-slate-600 px-4 py-1.5 rounded-lg text-xs font-medium"
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          ) : (
                            <button 
                              onClick={() => setIsAnswering(q.id)}
                              className="text-indigo-600 text-xs font-bold hover:underline"
                            >
                              Answer this question
                            </button>
                          )}
                        </div>
                      ) : (
                        <div className="mt-2 text-slate-400 text-xs italic flex items-center gap-1">
                          <Loader2 size={12} className="animate-spin" />
                          Waiting for teacher's response...
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>

              {!isTeacher && (
                <div className="p-6 border-t border-slate-100 bg-white">
                  {isAsking ? (
                    <form onSubmit={handleAskQuestion} className="space-y-3">
                      <textarea 
                        name="question_text"
                        required
                        placeholder="What is your question about this material?"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                      />
                      <div className="flex gap-2">
                        <button type="submit" className="bg-indigo-600 text-white px-6 py-2 rounded-xl text-sm font-medium">
                          Post Question
                        </button>
                        <button type="button" onClick={() => setIsAsking(false)} className="bg-slate-100 text-slate-600 px-6 py-2 rounded-xl text-sm font-medium">
                          Cancel
                        </button>
                      </div>
                    </form>
                  ) : (
                    <button 
                      onClick={() => setIsAsking(true)}
                      className="w-full py-3 rounded-xl border-2 border-dashed border-indigo-200 text-indigo-600 font-medium hover:bg-indigo-50 transition-colors flex items-center justify-center gap-2"
                    >
                      <Plus size={18} />
                      Ask a Question
                    </button>
                  )}
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* AI Assistant Button */}
      <button 
        onClick={() => setChatOpen(true)}
        className="fixed bottom-8 right-8 bg-slate-900 text-white p-4 rounded-2xl shadow-2xl hover:scale-110 transition-transform z-50 flex items-center gap-2"
      >
        <MessageSquare size={24} />
        <span className="font-medium pr-2">Study Help</span>
      </button>

      {/* AI Chat Modal */}
      <AnimatePresence>
        {chatOpen && (
          <motion.div 
            initial={{ opacity: 0, y: 100, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 100, scale: 0.9 }}
            className="fixed bottom-24 right-8 w-[400px] h-[600px] bg-white rounded-3xl shadow-2xl z-50 flex flex-col overflow-hidden border border-slate-200"
          >
            <div className="bg-slate-900 p-6 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="bg-indigo-500 p-2 rounded-lg">
                  <GraduationCap size={20} />
                </div>
                <div>
                  <h3 className="font-display font-bold">NEET Assistant</h3>
                  <p className="text-xs text-indigo-300">Powered by Gemini AI</p>
                </div>
              </div>
              <button onClick={() => setChatOpen(false)} className="hover:bg-white/10 p-1 rounded-lg transition-colors">
                <X size={20} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-slate-50">
              {chatMessages.length === 0 && (
                <div className="text-center py-10">
                  <p className="text-slate-400 text-sm">Ask me anything about your NEET preparation!</p>
                </div>
              )}
              {chatMessages.map((msg, i) => (
                <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[85%] p-4 rounded-2xl text-sm ${
                    msg.role === 'user' 
                      ? 'bg-indigo-600 text-white rounded-tr-none' 
                      : 'bg-white text-slate-800 shadow-sm border border-slate-200 rounded-tl-none'
                  }`}>
                    {msg.text}
                  </div>
                </div>
              ))}
              {isTyping && (
                <div className="flex justify-start">
                  <div className="bg-white p-4 rounded-2xl rounded-tl-none shadow-sm border border-slate-200">
                    <div className="flex gap-1">
                      <div className="w-1.5 h-1.5 bg-slate-300 rounded-full animate-bounce" />
                      <div className="w-1.5 h-1.5 bg-slate-300 rounded-full animate-bounce [animation-delay:0.2s]" />
                      <div className="w-1.5 h-1.5 bg-slate-300 rounded-full animate-bounce [animation-delay:0.4s]" />
                    </div>
                  </div>
                </div>
              )}
            </div>

            <form onSubmit={handleChat} className="p-4 bg-white border-t border-slate-100 flex gap-2">
              <input 
                type="text" 
                placeholder="Type your question..." 
                className="flex-1 bg-slate-100 border-none rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-indigo-500"
                value={userInput}
                onChange={(e) => setUserInput(e.target.value)}
              />
              <button 
                type="submit"
                disabled={!userInput.trim() || isTyping}
                className="bg-indigo-600 text-white p-3 rounded-xl hover:bg-indigo-700 disabled:opacity-50 transition-colors"
              >
                <Send size={20} />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Add Material Modal */}
      <AnimatePresence>
        {isAdding && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsAdding(false)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl overflow-hidden"
            >
              <div className="p-8">
                <div className="flex justify-between items-center mb-6">
                  <h3 className="text-2xl font-display font-bold text-slate-900">Add New Material</h3>
                  <button onClick={() => setIsAdding(false)} className="text-slate-400 hover:text-slate-600">
                    <X size={24} />
                  </button>
                </div>
                
                <form onSubmit={handleAddMaterial} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Course (Optional)</label>
                    <select 
                      name="course_id" 
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-indigo-500 outline-none"
                    >
                      <option value="">No Course (General)</option>
                      {courses.map(c => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Type</label>
                    <select 
                      name="type" 
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-indigo-500 outline-none"
                    >
                      <option value="video">Video</option>
                      <option value="document">Document / PDF</option>
                    </select>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Title</label>
                    <input 
                      required
                      name="title" 
                      type="text" 
                      placeholder="e.g. Organic Chemistry Basics"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-indigo-500 outline-none"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
                    <textarea 
                      name="description" 
                      rows={3}
                      placeholder="Briefly describe what this material covers..."
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-indigo-500 outline-none"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">URL (Video Link or Document Link)</label>
                    <input 
                      required
                      name="url" 
                      type="url" 
                      placeholder="https://..."
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-indigo-500 outline-none"
                    />
                  </div>
                  
                  <div className="pt-4 flex gap-3">
                    <button 
                      type="button"
                      onClick={() => setIsAdding(false)}
                      className="flex-1 py-3 rounded-xl font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors"
                    >
                      Cancel
                    </button>
                    <button 
                      type="submit"
                      className="flex-1 py-3 rounded-xl font-medium text-white bg-indigo-600 hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-100"
                    >
                      Upload Material
                    </button>
                  </div>
                </form>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Add Course Modal */}
      <AnimatePresence>
        {isAddingCourse && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsAddingCourse(false)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl overflow-hidden"
            >
              <div className="p-8">
                <div className="flex justify-between items-center mb-6">
                  <h3 className="text-2xl font-display font-bold text-slate-900">Create New Course</h3>
                  <button onClick={() => setIsAddingCourse(false)} className="text-slate-400 hover:text-slate-600">
                    <X size={24} />
                  </button>
                </div>
                
                <form onSubmit={handleAddCourse} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Course Name</label>
                    <input 
                      required
                      name="name" 
                      type="text" 
                      placeholder="e.g. Biology 101"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-indigo-500 outline-none"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
                    <textarea 
                      name="description" 
                      rows={3}
                      placeholder="What will students learn in this course?"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-indigo-500 outline-none"
                    />
                  </div>
                  
                  <div className="pt-4 flex gap-3">
                    <button 
                      type="button"
                      onClick={() => setIsAddingCourse(false)}
                      className="flex-1 py-3 rounded-xl font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors"
                    >
                      Cancel
                    </button>
                    <button 
                      type="submit"
                      className="flex-1 py-3 rounded-xl font-medium text-white bg-indigo-600 hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-100"
                    >
                      Create Course
                    </button>
                  </div>
                </form>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

function MaterialCard({ 
  material, 
  isTeacher, 
  completedIds, 
  onDelete, 
  onToggleProgress, 
  onOpenQA 
}: { 
  material: Material, 
  isTeacher: boolean, 
  completedIds: number[], 
  onDelete: (id: number) => void,
  onToggleProgress: (id: number) => void,
  onOpenQA: (m: Material) => void
}) {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="group bg-white rounded-2xl border border-slate-200 overflow-hidden hover:shadow-xl transition-all duration-300 flex flex-col"
    >
      <div className="relative aspect-video bg-slate-100 flex items-center justify-center overflow-hidden">
        {material.type === 'video' ? (
          <>
            <div className="absolute inset-0 bg-slate-900/20 group-hover:bg-slate-900/40 transition-colors" />
            <Video size={48} className="text-white/80 z-10" />
            <div className="absolute bottom-4 right-4 bg-black/60 backdrop-blur-md text-white text-xs px-2 py-1 rounded">
              Video
            </div>
          </>
        ) : (
          <>
            <FileText size={48} className="text-slate-300" />
            <div className="absolute bottom-4 right-4 bg-indigo-600/80 backdrop-blur-md text-white text-xs px-2 py-1 rounded">
              PDF / Notes
            </div>
          </>
        )}
        
        {!isTeacher && (
          <button 
            onClick={(e) => {
              e.stopPropagation();
              onToggleProgress(material.id);
            }}
            className="absolute top-4 right-4 z-20"
          >
            {completedIds.includes(material.id) ? (
              <CheckCircle2 className="text-emerald-500 bg-white rounded-full" size={28} />
            ) : (
              <Circle className="text-white/50 hover:text-white transition-colors" size={28} />
            )}
          </button>
        )}
      </div>
      
      <div className="p-5 flex-1 flex flex-col">
        <div className="flex justify-between items-start mb-2">
          <h3 className="font-display font-bold text-lg text-slate-900 line-clamp-1">
            {material.title}
          </h3>
          {isTeacher && (
            <button 
              onClick={() => onDelete(material.id)}
              className="text-slate-400 hover:text-red-500 transition-colors p-1"
            >
              <Trash2 size={18} />
            </button>
          )}
        </div>
        <p className="text-slate-500 text-sm mb-6 line-clamp-2 flex-1">
          {material.description || 'No description provided.'}
        </p>
        
        <div className="flex gap-2">
          <a 
            href={material.url} 
            target="_blank" 
            rel="noopener noreferrer"
            className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl font-medium transition-all bg-slate-100 hover:bg-indigo-50 hover:text-indigo-600 text-slate-700"
          >
            {material.type === 'video' ? <Play size={18} /> : <Download size={18} />}
            {material.type === 'video' ? 'Watch' : 'View'}
          </a>
          <button 
            onClick={() => onOpenQA(material)}
            className="px-4 py-3 rounded-xl bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-600 transition-all flex items-center gap-2"
          >
            <HelpCircle size={18} />
            Q&A
          </button>
        </div>
      </div>
    </motion.div>
  );
}
