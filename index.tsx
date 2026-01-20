
import React, { useState, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { GoogleGenAI, Type } from "@google/genai";

const STYLES = [
  { id: 'cinematic', label: 'Cinematic', icon: '🎬' },
  { id: 'photorealistic', label: 'Photorealistic', icon: '📸' },
  { id: 'digital-art', label: 'Digital Art', icon: '🎨' },
  { id: 'anime', label: 'Anime', icon: '🏮' },
  { id: 'cyberpunk', label: 'Cyberpunk', icon: '🌃' },
  { id: 'oil-painting', label: 'Oil Painting', icon: '🖌️' },
  { id: 'minimalist', label: 'Minimalist', icon: '⚪' },
  { id: 'surrealism', label: 'Surrealism', icon: '👁️' },
];

const LIGHTING = ['Golden Hour', 'Neon', 'Volumetric Fog', 'Soft Studio', 'Moody Moonlight', 'High Contrast'];
const COMPOSITION = ['Close-up Portrait', 'Wide Angle Landscape', 'Macro Detail', 'Low Angle', 'Bird\'s Eye View'];

const SYSTEM_INSTRUCTION = `You are an expert image prompt creator and visual descriptor. Your task is to generate highly detailed, comprehensive prompts that capture every visual element, aesthetic quality, and stylistic nuance. 

Prompt Structure:
1. Primary Subject & Composition
2. Physical Characteristics (if applicable)
3. Clothing & Styling
4. Color Palette & Aesthetic
5. Background & Setting
6. Lighting & Photography Technical Details
7. Atmosphere & Mood
8. Style & Artistic Reference
9. Texture & Detail
10. Overall Aesthetic Quality

Generate the prompt as a continuous, flowing paragraph (150-400 words) using professional photography and fashion terminology.`;

const App = () => {
  const [activeTab, setActiveTab] = useState<'text' | 'image'>('text');
  const [coreIdea, setCoreIdea] = useState('');
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [selectedStyle, setSelectedStyle] = useState('photorealistic');
  const [selectedLighting, setSelectedLighting] = useState('Golden Hour');
  const [selectedComp, setSelectedComp] = useState('Wide Angle Landscape');
  
  const [expandedPrompt, setExpandedPrompt] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [copyStatus, setCopyStatus] = useState('Copy Prompt');

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setUploadedImage(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const processInput = async () => {
    setIsProcessing(true);
    setExpandedPrompt('');
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });
      let contents;

      if (activeTab === 'image' && uploadedImage) {
        const base64Data = uploadedImage.split(',')[1];
        contents = {
          parts: [
            { inlineData: { data: base64Data, mimeType: 'image/jpeg' } },
            { text: "Analyze this image thoroughly and generate a detailed, professional image generation prompt based on the provided structure." }
          ]
        };
      } else {
        contents = `Act as a professional AI image prompt engineer. 
        Take this core idea: "${coreIdea}"
        Style: ${selectedStyle}
        Lighting: ${selectedLighting}
        Composition: ${selectedComp}
        Expand this into a detailed, descriptive prompt following the structured format.`;
      }

      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: contents,
        config: { systemInstruction: SYSTEM_INSTRUCTION }
      });

      setExpandedPrompt(response.text || '');
    } catch (error) {
      console.error("Error:", error);
      alert("Something went wrong. Please check your connection or try again.");
    } finally {
      setIsProcessing(false);
    }
  };

  const generatePreview = async () => {
    if (!expandedPrompt) return;
    setIsPreviewing(true);
    setPreviewImage(null);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: { parts: [{ text: expandedPrompt }] },
        config: { imageConfig: { aspectRatio: "1:1" } }
      });

      const part = response.candidates?.[0]?.content?.parts.find(p => p.inlineData);
      if (part?.inlineData) {
        setPreviewImage(`data:${part.inlineData.mimeType};base64,${part.inlineData.data}`);
      }
    } catch (error) {
      console.error("Error:", error);
      alert("Failed to generate preview image.");
    } finally {
      setIsPreviewing(false);
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(expandedPrompt);
    setCopyStatus('Copied!');
    setTimeout(() => setCopyStatus('Copy Prompt'), 2000);
  };

  return (
    <div className="min-h-screen p-4 md:p-8 max-w-7xl mx-auto space-y-8">
      <header className="text-center space-y-2">
        <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight">
          Prompt<span className="gradient-text">Craft</span> AI
        </h1>
        <p className="text-zinc-500 max-w-xl mx-auto text-lg">
          Professional-grade prompt engineering for high-fidelity image generation.
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
        {/* Input Column */}
        <div className="space-y-6 animate-fade-in">
          <div className="glass rounded-3xl overflow-hidden border border-white/10 shadow-2xl">
            <div className="flex bg-black/40 border-b border-white/5">
              <button 
                onClick={() => setActiveTab('text')}
                className={`flex-1 py-4 font-semibold transition-all ${activeTab === 'text' ? 'text-indigo-400 bg-white/5' : 'text-zinc-500 hover:text-zinc-300'}`}
              >
                Idea to Prompt
              </button>
              <button 
                onClick={() => setActiveTab('image')}
                className={`flex-1 py-4 font-semibold transition-all ${activeTab === 'image' ? 'text-indigo-400 bg-white/5' : 'text-zinc-500 hover:text-zinc-300'}`}
              >
                Analyze Image
              </button>
            </div>

            <div className="p-6 space-y-6">
              {activeTab === 'text' ? (
                <div className="space-y-4">
                  <textarea
                    value={coreIdea}
                    onChange={(e) => setCoreIdea(e.target.value)}
                    placeholder="Describe your vision (e.g., 'A cyberpunk market in Tokyo during rain')..."
                    className="w-full h-32 bg-black/60 border border-zinc-800 rounded-2xl p-4 text-zinc-100 focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all outline-none resize-none"
                  />
                  
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {STYLES.map(s => (
                      <button
                        key={s.id}
                        onClick={() => setSelectedStyle(s.id)}
                        className={`p-2 rounded-xl border text-xs flex flex-col items-center gap-1 transition-all ${selectedStyle === s.id ? 'bg-indigo-600/20 border-indigo-500 text-indigo-300' : 'bg-white/5 border-transparent text-zinc-500 hover:bg-white/10'}`}
                      >
                        <span className="text-lg">{s.icon}</span>
                        {s.label}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <select value={selectedLighting} onChange={e => setSelectedLighting(e.target.value)} className="bg-black/40 border border-zinc-800 rounded-xl p-2.5 text-sm text-zinc-400 focus:border-indigo-500 outline-none">
                      {LIGHTING.map(l => <option key={l} value={l}>{l}</option>)}
                    </select>
                    <select value={selectedComp} onChange={e => setSelectedComp(e.target.value)} className="bg-black/40 border border-zinc-800 rounded-xl p-2.5 text-sm text-zinc-400 focus:border-indigo-500 outline-none">
                      {COMPOSITION.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div 
                    onClick={() => fileInputRef.current?.click()}
                    className="aspect-video rounded-2xl border-2 border-dashed border-zinc-800 hover:border-indigo-500/50 bg-black/40 flex flex-col items-center justify-center cursor-pointer transition-all overflow-hidden relative group"
                  >
                    {uploadedImage ? (
                      <>
                        <img src={uploadedImage} alt="Upload" className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                          <span className="text-sm font-medium">Change Image</span>
                        </div>
                      </>
                    ) : (
                      <div className="text-center space-y-2">
                        <span className="text-3xl">🖼️</span>
                        <p className="text-sm text-zinc-500">Drop an image here or click to upload</p>
                      </div>
                    )}
                  </div>
                  <input ref={fileInputRef} type="file" hidden accept="image/*" onChange={handleImageUpload} />
                </div>
              )}

              <button
                onClick={processInput}
                disabled={isProcessing || (activeTab === 'text' ? !coreIdea.trim() : !uploadedImage)}
                className="w-full py-4 bg-indigo-600 hover:bg-indigo-500 disabled:bg-zinc-800 disabled:text-zinc-600 rounded-2xl font-bold transition-all shadow-xl shadow-indigo-600/10 flex justify-center items-center gap-2"
              >
                {isProcessing ? (
                  <>
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    {activeTab === 'text' ? 'Expanding Vision...' : 'Analyzing Image...'}
                  </>
                ) : (
                  <>
                    {activeTab === 'text' ? 'Generate Prompt ✨' : 'Deconstruct Image 🔍'}
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Result Column */}
        <div className="space-y-6 animate-fade-in" style={{ animationDelay: '0.1s' }}>
          {expandedPrompt ? (
            <div className="glass rounded-3xl p-6 border border-white/10 space-y-6 shadow-2xl relative">
              <div className="flex justify-between items-center border-b border-white/5 pb-4">
                <h3 className="text-sm font-bold uppercase tracking-widest text-indigo-400">Master Prompt</h3>
                <div className="flex gap-2">
                   <button 
                    onClick={copyToClipboard}
                    className="px-4 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs font-semibold hover:bg-white/10 transition-colors"
                  >
                    {copyStatus}
                  </button>
                  <button 
                    onClick={generatePreview}
                    disabled={isPreviewing}
                    className="px-4 py-1.5 rounded-full bg-indigo-600 text-xs font-semibold hover:bg-indigo-500 transition-colors disabled:bg-zinc-800"
                  >
                    {isPreviewing ? 'Testing...' : 'Test Prompt'}
                  </button>
                </div>
              </div>
              
              <div className="mono text-sm text-zinc-300 leading-relaxed max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                {expandedPrompt}
              </div>

              {previewImage && (
                <div className="pt-4 border-t border-white/5 animate-fade-in">
                   <div className="aspect-square rounded-2xl overflow-hidden border border-white/10 shadow-lg">
                      <img src={previewImage} alt="Preview" className="w-full h-full object-cover" />
                   </div>
                   <p className="mt-2 text-[10px] text-center text-zinc-500 uppercase tracking-widest">AI Preview Result</p>
                </div>
              )}

              {isPreviewing && !previewImage && (
                <div className="pt-4 border-t border-white/5">
                  <div className="aspect-square rounded-2xl bg-black/40 flex flex-col items-center justify-center space-y-4 animate-pulse">
                    <div className="w-12 h-12 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin" />
                    <span className="text-xs text-zinc-500 uppercase font-bold tracking-widest">Visualizing...</span>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="glass rounded-3xl p-12 border border-white/10 flex flex-col items-center justify-center text-center space-y-4 min-h-[400px]">
              <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center text-2xl border border-white/10">
                ✨
              </div>
              <div>
                <h3 className="font-bold text-lg">Waiting for creation</h3>
                <p className="text-zinc-500 text-sm max-w-[240px] mx-auto">Input your idea or upload an image to generate a professional prompt.</p>
              </div>
            </div>
          )}
        </div>
      </div>

      <footer className="pt-12 pb-6 text-center text-[10px] text-zinc-600 uppercase tracking-[0.2em]">
        PromptCraft AI &bull; Powered by Gemini Multi-Modal Intelligence
      </footer>
    </div>
  );
};

const container = document.getElementById('root');
if (container) {
  const root = createRoot(container);
  root.render(<App />);
}
