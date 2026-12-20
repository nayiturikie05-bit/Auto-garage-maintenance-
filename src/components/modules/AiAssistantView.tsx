import React, { useRef, useState } from 'react';
import { Send, Upload, X, Loader2, ShieldAlert, Car } from 'lucide-react';
import { useGarage } from '../../context/GarageContext';
import { AI_LANGUAGE_NAME, LANGUAGE_LABELS } from '../../lib/i18n';
import { PageHeader, Surface, inputCls, labelCls, primaryBtnCls, secondaryBtnCls } from '../ui/Primitives';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  imagePreview?: string;
}

const STARTER_PROMPTS = [
  'Explain what causes P0401 EGR insufficient flow on a diesel SUV and list inspection checks.',
  'Estimate the cost of replacing front brake pads and rotors on a Toyota Land Cruiser Prado.',
  'Create a service checklist for a commercial truck running highland heavy-haul routes.',
  'Write a clear handover summary explaining why a battery failed load testing.',
];

export function AiAssistantView() {
  const { state } = useGarage();
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: `Hello — I am your automotive diagnostic and maintenance assistant for AUTO GARAGE & MAINTENANCE PRO. Select a vehicle if helpful, upload a fault photograph (engine bay, tire tread, brake wear, dashboard warning), or ask about OBD-II codes, maintenance intervals, repair documentation, and regional cost estimates in ${state.settings.currency}.`,
    },
  ]);
  const [prompt, setPrompt] = useState('');
  const [vehicleId, setVehicleId] = useState(state.vehicles[0]?.id || '');
  const [imageData, setImageData] = useState<{ base64: string; mime: string; name: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const endRef = useRef<HTMLDivElement>(null);

  const handleImagePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Please upload a JPG, PNG, or WebP photograph.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageData({ base64: reader.result, mime: file.type, name: file.name });
        setError('');
      }
    };
    reader.readAsDataURL(file);
  };

  const sendMessage = async (overridePrompt?: string) => {
    const text = (overridePrompt ?? prompt).trim();
    if (!text || loading) return;

    setError('');
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text,
      imagePreview: imageData?.base64,
    };
    setMessages((prev) => [...prev, userMsg]);
    setPrompt('');
    const attached = imageData;
    setImageData(null);
    setLoading(true);

    const veh = state.vehicles.find((v) => v.id === vehicleId);
    const vehicleContext = veh
      ? `${veh.year} ${veh.brand} ${veh.model}, ${veh.engineType}, ${veh.fuelType}, ${veh.transmission}, ${veh.mileageKm.toLocaleString()} km, Operating condition: ${veh.operatingCondition}`
      : '';

    try {
      const res = await fetch('/api/ai/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: text,
          language: AI_LANGUAGE_NAME[state.settings.language],
          currency: state.settings.currency,
          region: state.settings.activeRegion,
          vehicleContext,
          imageBase64: attached?.base64,
          imageMimeType: attached?.mime,
          history: messages.slice(-6).map((m) => ({ role: m.role, text: m.text })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'AI service returned an error.');

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: `${data.reply}\n\n—\n${data.disclaimer || ''}`,
        },
      ]);
      setTimeout(() => endRef.current?.scrollIntoView({ behavior: 'smooth' }), 60);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach AI Assistant.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="AI Automotive Assistant"
        subtitle={`Multilingual diagnostic explanations, fault image review, repair documentation, and regional cost estimates in ${LANGUAGE_LABELS[state.settings.language]} (${state.settings.currency}).`}
      />

      <div className="flex items-start gap-2.5 p-3.5 rounded-lg border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/20 text-xs text-amber-900 dark:text-amber-200">
        <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
        <span>
          Safety Notice: AI recommendations, image observations, and estimated repair costs are advisory only and must not replace professional hands-on inspections, calibrated OBD-II testing, or safety-critical certification.
        </span>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Conversation Area */}
        <Surface className="xl:col-span-8 flex flex-col min-h-[540px] max-h-[70vh] overflow-hidden">
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {messages.map((msg) => (
              <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[85%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-slate-900 dark:bg-blue-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800/80 text-slate-900 dark:text-slate-100'
                  }`}
                >
                  {msg.imagePreview && (
                    <img
                      src={msg.imagePreview}
                      alt="Uploaded vehicle fault inspection"
                      className="max-h-48 rounded-lg mb-2.5 object-cover border border-white/15"
                    />
                  )}
                  {msg.text}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="inline-flex items-center gap-2 rounded-xl px-4 py-3 bg-slate-100 dark:bg-slate-800/80 text-xs text-slate-600 dark:text-slate-300">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Analyzing vehicle details...</span>
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          {error && (
            <div className="mx-5 mb-2 px-3 py-2 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          {/* Composer */}
          <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-2.5 bg-white dark:bg-slate-900">
            {imageData && (
              <div className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs text-slate-700 dark:text-slate-200">
                <span className="truncate max-w-[200px]">{imageData.name}</span>
                <button type="button" onClick={() => setImageData(null)} aria-label="Remove image" className="text-slate-500 hover:text-red-600">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage();
              }}
              className="flex flex-col sm:flex-row gap-2"
            >
              <label className={secondaryBtnCls + ' !px-3 cursor-pointer'} title="Upload fault photo">
                <Upload className="w-4 h-4" />
                <span className="sm:hidden">Attach Photo</span>
                <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleImagePick} className="hidden" />
              </label>
              <input
                className={inputCls + ' flex-1'}
                placeholder="Describe symptoms, paste an OBD-II code, or ask for a repair cost estimate..."
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
              />
              <button type="submit" disabled={loading || !prompt.trim()} className={primaryBtnCls}>
                <Send className="w-4 h-4" />
                <span>Send</span>
              </button>
            </form>
          </div>
        </Surface>

        {/* Right Rail: Vehicle Context & Quick Prompts */}
        <div className="xl:col-span-4 space-y-4">
          <Surface className="p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold font-display text-slate-900 dark:text-slate-50">
              <Car className="w-4 h-4 text-slate-400" />
              <span>Linked Vehicle Context</span>
            </div>
            <div>
              <label className={labelCls}>Select Vehicle</label>
              <select className={inputCls} value={vehicleId} onChange={(e) => setVehicleId(e.target.value)}>
                <option value="">General Inquiry (No Vehicle)</option>
                {state.vehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.plateNumber} — {v.brand} {v.model}
                  </option>
                ))}
              </select>
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Region: <span className="font-medium text-slate-800 dark:text-slate-200">{state.settings.activeRegion}</span> · Language:{' '}
              <span className="font-medium text-slate-800 dark:text-slate-200">{LANGUAGE_LABELS[state.settings.language]}</span>
            </div>
          </Surface>

          <Surface className="p-5 space-y-3">
            <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-50">Quick Diagnostic Prompts</h3>
            <div className="space-y-2">
              {STARTER_PROMPTS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => sendMessage(q)}
                  disabled={loading}
                  className="w-full text-left p-3 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60 text-xs text-slate-700 dark:text-slate-300 leading-relaxed transition-colors cursor-pointer"
                >
                  {q}
                </button>
              ))}
            </div>
          </Surface>
        </div>
      </div>
    </div>
  );
}
