'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Plus, Trash2, CircleAlert as AlertCircle } from 'lucide-react';

interface Question {
  id: string;
  question: string;
  display_order: number;
}

interface AnswerInput {
  question: string;
  answer: string;
}

export default function AddLegendPage() {
  const router = useRouter();
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const [form, setForm] = useState({
    first_name: '',
    last_name: '',
    title: '',
    email: '',
    phone: '',
    company: '',
    source: '',
    sourceOther: '',
    linkedin: '',
    whatsapp: false,
    agreed: true,
    image_url: '',
    quote: '',
    type: 'tech',
    date: '',
    active: true,
  });

  const [answers, setAnswers] = useState<AnswerInput[]>([]);

  useEffect(() => {
    fetchQuestions();
  }, []);

  const fetchQuestions = async () => {
    try {
      const res = await fetch('/api/admin/questions');
      const data = await res.json();
      if (data.success) {
        setQuestions(data.data);
        setAnswers(
          data.data.map((q: Question) => ({
            question: q.question,
            answer: '',
          }))
        );
      }
    } catch (err) {
      console.error('Error fetching questions:', err);
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleAnswerChange = (questionText: string, value: string) => {
    setAnswers((prev) =>
      prev.map((a) => (a.question === questionText ? { ...a, answer: value } : a))
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    let url = "";
    try {
      // If an image file is selected, upload it first and set `image_url`
      if (selectedFile && !form.image_url) {
        url = await uploadImageAndSetUrl();
        if (url) {
          // image_url already set in form by uploadImageAndSetUrl
        }
      }

      const submitData = {
        ...form,
        image_url: url,
        source: form.source === 'Others' ? form.sourceOther : form.source,
        questionnaire: answers,
        organic: false,
      };

      const res = await fetch('/api/admin/legends', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(submitData),
      });
      const data = await res.json();

      if (data.success) {
        setSuccess(true);
        setTimeout(() => router.push('/admin/legends/manage'), 1500);
      } else {
        setError(data.error || 'Failed to create legend');
      }
    } catch (err) {
      setError('An error occurred');
    } finally {
      setLoading(false);
    }
  };

  // Image upload handling
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>('');

  useEffect(() => {
    if (!selectedFile) {
      setPreviewUrl('');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setPreviewUrl(reader.result as string);
    };
    reader.readAsDataURL(selectedFile);
  }, [selectedFile]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setSelectedFile(file);
  };

  const removeSelectedFile = () => {
    setSelectedFile(null);
    setPreviewUrl('');
    setForm((prev) => ({ ...prev, image_url: '' }));
  };

  const uploadImageAndSetUrl = async () => {
    if (!selectedFile) return null;

    // convert to base64
    const b64 = await new Promise<string>((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => {
        const res = r.result as string;
        // remove prefix
        const idx = res.indexOf(',');
        resolve(res.slice(idx + 1));
      };
      r.onerror = reject;
      r.readAsDataURL(selectedFile);
    });

    const res = await fetch('/api/admin/uploads', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ filename: selectedFile.name, data: b64 }),
    });
    const data = await res.json();
    if (data.success && data.url) {
      setForm((prev) => ({ ...prev, image_url: data.url }));
      return data.url;
    }
    return null;
  };

  if (success) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <div className="w-16 h-16 rounded-full bg-emerald-500/20 flex items-center justify-center mb-4">
          <svg className="w-8 h-8 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h2 className="text-xl font-bold mb-2">Legend Added!</h2>
        <p className="text-white/50 text-sm">Redirecting to Legends Management...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        {/* <button
          onClick={() => router.push('/admin/legends/manage')}
          className="p-2 rounded-lg bg-white/5 hover:bg-white/10 transition-colors"
        >
          <ArrowLeft size={18} />
        </button> */}
        <div>
          <h1 className="text-2xl font-bold mb-1">Add Legend</h1>
          <p className="text-white/50 text-sm">Create a new legend profile with conversation Q&A</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="rounded-2xl sm:rounded-3xl border border-white/10 bg-white/[0.03] p-5 sm:p-8 md:p-10 space-y-6">
        {error && (
          <div className="flex items-center gap-2 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
            <AlertCircle size={16} />
            {error}
          </div>
        )}

        {/* Basic Info */}
        <div className="bg-[#0a0e1a]/80 backdrop-blur-md rounded-2xl border border-white/10 p-6 space-y-5">
          <h2 className="text-lg font-semibold">Basic Information</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-white/60 text-xs font-semibold uppercase tracking-wide mb-2">
                First Name *
              </label>
              <input
                type="text"
                name="first_name"
                value={form.first_name}
                onChange={handleChange}
                required
                placeholder="John Doe"
                className="w-full bg-white/[0.05] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder-white/30 focus:outline-none focus:border-[#D2A679] transition-colors"
              />
            </div>
            <div>
              <label className="block text-white/60 text-xs font-semibold uppercase tracking-wide mb-2">
                Last Name *
              </label>
              <input
                type="text"
                name="last_name"
                value={form.last_name}
                onChange={handleChange}
                required
                placeholder="John Doe"
                className="w-full bg-white/[0.05] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder-white/30 focus:outline-none focus:border-[#D2A679] transition-colors"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-white/60 text-xs font-semibold uppercase tracking-wide mb-2">
                Designation
              </label>
              <input
                type="text"
                name="title"
                value={form.title}
                onChange={handleChange}
                placeholder="VP Engineering & Site Leader"
                className="w-full bg-white/[0.05] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder-white/30 focus:outline-none focus:border-[#D2A679] transition-colors"
              />
            </div>
            <div>
              <label className="block text-white/60 text-xs font-semibold uppercase tracking-wide mb-2">Email</label>
              <input
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                // required
                placeholder="john@company.com"
                className="w-full bg-white/[0.05] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder-white/30 focus:outline-none focus:border-[#D2A679] transition-colors"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-white/60 text-xs font-semibold uppercase tracking-wide mb-2">Mobile (India)</label>
              <div className="flex gap-2">
                <span className="bg-white/[0.05] border border-white/15 rounded-xl px-3 py-3 text-sm text-white/50 flex-shrink-0">+91</span>
                <input
                  type="tel"
                  maxLength={10}
                  name="phone"
                  value={form.phone}
                  onChange={handleChange}
                  // required
                  placeholder="9876543210"
                  className="flex-1 bg-white/[0.05] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder-white/30 focus:outline-none focus:border-[#D2A679] transition-colors"
                />
              </div>
            </div>
            <div>
              <label className="block text-white/60 text-xs font-semibold uppercase tracking-wide mb-2">
                Company
              </label>
              <input
                type="text"
                name="company"
                value={form.company}
                onChange={handleChange}
                placeholder="Acme GCC India"
                className="w-full bg-white/[0.05] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder-white/30 focus:outline-none focus:border-[#D2A679] transition-colors"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-white/60 text-xs font-semibold uppercase tracking-wide mb-2">
                How did you hear about us?
              </label>
              <select
                name="source"
                value={form.source}
                onChange={handleChange}
                className="w-full bg-white/[0.05] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#D2A679] transition-colors appearance-none"
              >
                <option value="" className="bg-[#0a0e1a]">Select...</option>
                <option value="LinkedIn" className="bg-[#0a0e1a]">LinkedIn</option>
                <option value="Email" className="bg-[#0a0e1a]">Email</option>
                <option value="Whatsapp" className="bg-[#0a0e1a]">Whatsapp</option>
                <option value="Colleague / Friend" className="bg-[#0a0e1a]">Colleague / Friend</option>
                <option value="Talentiser Team" className="bg-[#0a0e1a]">Talentiser Team</option>
                <option value="GCC Circle Event" className="bg-[#0a0e1a]">GCC Circle Event</option>
                <option value="Google Search" className="bg-[#0a0e1a]">Google Search</option>
                <option value="Partner (JLL, CII, etc.)" className="bg-[#0a0e1a]">Partner (JLL, CII, etc.)</option>
                <option value="Social Media (Other than LinkedIn)" className="bg-[#0a0e1a]">Social Media (Other than LinkedIn)</option>
                <option value="Others" className="bg-[#0a0e1a]">Others</option>
              </select>
              {form.source === 'Others' && (
                <input
                  type="text"
                  name="sourceOther"
                  value={form.sourceOther}
                  onChange={handleChange}
                  placeholder="Please specify..."
                  className="w-full bg-white/[0.05] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder-white/30 focus:outline-none focus:border-[#D2A679] transition-colors mt-3"
                />
              )}
            </div>
            <div>
              <label className="block text-white/60 text-xs font-semibold uppercase tracking-wide mb-2">
                LinkedIn URL
              </label>
              <input
                type="url"
                name="linkedin"
                value={form.linkedin}
                onChange={handleChange}
                placeholder="https://linkedin.com/in/yourname"
                className="w-full bg-white/[0.05] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder-white/30 focus:outline-none focus:border-[#D2A679] transition-colors"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-white/60 text-xs font-semibold uppercase tracking-wide mb-2">
                Image URL
              </label>
              {previewUrl ? (
                <div className="relative inline-block">
                  <img src={previewUrl} alt="preview" className="w-40 h-40 object-cover rounded-lg" />
                  <button
                    type="button"
                    onClick={removeSelectedFile}
                    className="absolute -top-2 -right-2 bg-red-600 rounded-full p-1 text-white"
                    aria-label="Remove image"
                  >
                    ×
                  </button>
                </div>
              ) : (
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="w-full bg-white/[0.05] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder-white/30 focus:outline-none focus:border-[#D2A679] transition-colors"
                />
              )}
            </div>
            <div>
              <label className="block text-white/60 text-xs font-semibold uppercase tracking-wide mb-2">
                Type
              </label>
              <select
                name="type"
                value={form.type}
                onChange={handleChange}
                className="w-full bg-white/[0.05] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#D2A679] transition-colors appearance-none"
              >
                <option value="tech" className="bg-[#0a0e1a]">Tech Leader</option>
                <option value="hr" className="bg-[#0a0e1a]">HR Leader</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-white/60 text-xs font-semibold uppercase tracking-wide mb-2">
                Date *
              </label>
              <input
                type="date"
                name="date"
                value={form.date}
                onChange={handleChange}
                placeholder="e.g. 15th March"
                className="w-full bg-white/[0.05] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder-white/30 focus:outline-none focus:border-[#D2A679] transition-colors"
                required
              />
            </div>
            <div className="flex flex-col justify-end">
              <div className="flex items-start gap-3">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    name="whatsapp"
                    checked={form.whatsapp}
                    onChange={(e) => setForm((prev) => ({ ...prev, whatsapp: e.target.checked }))}
                    className="h-4 w-4 rounded border-white/15 bg-white/[0.05] text-[#D2A679] focus:ring-0"
                  />
                  <span className="text-white/70 text-sm">Send me a link to join the WhatsApp community</span>
                </label>
              </div>
              <div className="mt-3">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    name="agreed"
                    checked={form.agreed}
                    onChange={(e) => setForm((prev) => ({ ...prev, agreed: e.target.checked }))}
                    className="h-4 w-4 rounded border-white/15 bg-white/[0.05] text-[#D2A679] focus:ring-0"
                  />
                  <span className="text-white/70 text-sm">Agreed to terms</span>
                </label>
              </div>
            </div>
          </div>

          
          

          <div className="flex items-center gap-3">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                name="active"
                checked={form.active}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, active: e.target.checked }))
                }
                className="h-4 w-4 rounded border-white/15 bg-white/[0.05] text-[#D2A679] focus:ring-0"
              />
              <span className="text-white/70 text-sm">Active</span>
            </label>
          </div>

          <div>
            <label className="block text-white/60 text-xs font-semibold uppercase tracking-wide mb-2">
              Quote
            </label>
            <textarea
              name="quote"
              value={form.quote}
              onChange={handleChange}
              rows={3}
              placeholder="A short inspirational quote from the leader..."
              className="w-full bg-white/[0.05] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder-white/30 focus:outline-none focus:border-[#D2A679] transition-colors resize-none"
            />
          </div>
        </div>

        {/* Q&A Section */}
        <div className="bg-[#0a0e1a]/80 backdrop-blur-md rounded-2xl border border-white/10 p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Conversation Q&A</h2>
            <span className="text-white/40 text-xs">
              {questions.length} questions available
            </span>
          </div>

          {questions.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-white/40 text-sm mb-3">
                No questions found. Add questions in Conversation Management first.
              </p>
              <button
                type="button"
                onClick={() => router.push('/admin/legends/conversations')}
                className="text-[#D2A679] text-sm font-medium hover:underline"
              >
                Go to Conversation Management
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {questions.map((q, idx) => (
                <div
                  key={q.id}
                  className="rounded-xl border border-white/10 bg-white/[0.02] p-4 space-y-2"
                >
                  <div className="flex items-start gap-3">
                    <span className="flex-shrink-0 w-6 h-6 rounded-full bg-[#D2A679]/20 text-[#D2A679] text-xs font-bold flex items-center justify-center mt-0.5">
                      {idx + 1}
                    </span>
                    <p className="text-sm text-white/80 font-medium">{q.question}</p>
                  </div>
                  <textarea
                    value={answers[idx]?.answer || ''}
                    onChange={(e) => handleAnswerChange(q.question, e.target.value)}
                    rows={3}
                    placeholder="Enter the answer..."
                    className="w-full bg-white/[0.05] border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-white/30 focus:outline-none focus:border-[#D2A679] transition-colors resize-none"
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Submit */}
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => router.push('/admin/legends/manage')}
            className="flex-1 py-3 border border-white/10 hover:bg-white/5 rounded-xl transition-colors text-sm font-medium"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className="flex-1 py-3 bg-[#D2A679] hover:bg-[#B87333] disabled:opacity-50 rounded-xl transition-colors text-sm font-semibold flex items-center justify-center gap-2"
          >
            {loading ? (
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <>
                <Plus size={16} />
                Create Legend
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
