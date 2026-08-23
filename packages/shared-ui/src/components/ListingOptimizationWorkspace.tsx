import React, { useState, useEffect, useMemo } from 'react';
import { HighlightedTextarea, HighlightRule } from './HighlightedTextarea';
import { useUndoRedo } from '../hooks/useUndoRedo';
import { UnifiedListing } from '@marketrank/types';
import { 
  analyzeListingWeaknesses, 
  calculateSeoScore,
  generateRule22Recommendations, 
  SeoRecommendation
} from '@marketrank/seo-engine';

export interface ListingOptimizationWorkspaceProps {
  originalListing: UnifiedListing;
  targetMarketplace?: string;
  keywordIntelligence?: {
    primary: string[];
    secondary: string[];
    longTail: string[];
    overused: string[];
  };
}

interface WorkspaceState {
  title: string;
  description: string;
  keywords: string;
}

export const ListingOptimizationWorkspace: React.FC<ListingOptimizationWorkspaceProps> = ({
  originalListing,
  targetMarketplace = 'amazon',
  keywordIntelligence = { primary: [], secondary: [], longTail: [], overused: [] }
}) => {
  const initialState: WorkspaceState = {
    title: originalListing.title || '',
    description: originalListing.description || '',
    keywords: (originalListing.tags || []).join(', ')
  };

  const { state, set: setState, undo, redo, canUndo, canRedo } = useUndoRedo<WorkspaceState>(initialState);
  
  const [score, setScore] = useState<number>(0);
  const [recommendations, setRecommendations] = useState<SeoRecommendation[]>([]);
  const [isSaved, setIsSaved] = useState(false);

  // Autosave
  useEffect(() => {
    const timer = setTimeout(() => {
      localStorage.setItem(`marketrank_workspace_${originalListing.id || 'new'}`, JSON.stringify(state));
      setIsSaved(true);
      setTimeout(() => setIsSaved(false), 2000);
    }, 1500);
    return () => clearTimeout(timer);
  }, [state, originalListing.id]);

  // Load from autosave on mount
  useEffect(() => {
    const saved = localStorage.getItem(`marketrank_workspace_${originalListing.id || 'new'}`);
    if (saved) {
      try {
        const parsed = JSON.parse(saved) as WorkspaceState;
        if (parsed.title !== initialState.title || parsed.description !== initialState.description) {
          setState(parsed);
        }
      } catch (e) {
        console.error('Failed to parse autosave', e);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Debounced Scoring Engine
  useEffect(() => {
    const timer = setTimeout(() => {
      const mockListing: UnifiedListing = {
        ...originalListing,
        title: state.title,
        description: state.description,
        tags: state.keywords.split(',').map(s => s.trim()).filter(Boolean)
      };

      const weaknesses = analyzeListingWeaknesses(mockListing);
      const seoScore = calculateSeoScore(mockListing);
      
      setScore(seoScore.total);
      setRecommendations(generateRule22Recommendations(weaknesses, targetMarketplace));
    }, 500);

    return () => clearTimeout(timer);
  }, [state, originalListing, targetMarketplace]);

  const handleChange = (field: keyof WorkspaceState, val: string) => {
    setState({ ...state, [field]: val });
  };

  // Generate highlight rules
  const highlightRules = useMemo<HighlightRule[]>(() => {
    return [
      { words: keywordIntelligence.primary, colorClass: 'bg-green-200' }, // Primary = Green
      { words: keywordIntelligence.secondary, colorClass: 'bg-blue-200' }, // Secondary = Blue
      { words: keywordIntelligence.longTail, colorClass: 'bg-purple-200' }, // LongTail = Purple
      { words: keywordIntelligence.overused, colorClass: 'bg-red-300' } // Stuffing = Red
    ];
  }, [keywordIntelligence]);

  return (
    <div className="flex flex-col h-full bg-gray-50 border border-gray-200 rounded-lg overflow-hidden font-sans">
      
      {/* HEADER */}
      <div className="bg-white border-b border-gray-200 p-4 flex justify-between items-center">
        <div>
          <h2 className="text-lg font-bold text-gray-900">Optimization Workspace</h2>
          <div className="text-sm text-gray-500 flex items-center gap-3 mt-1">
            <span className="flex items-center gap-1">
              <span className={`w-2 h-2 rounded-full ${isSaved ? 'bg-green-500' : 'bg-yellow-400'}`}></span>
              {isSaved ? 'Saved locally' : 'Unsaved changes...'}
            </span>
            <span className="text-gray-300">|</span>
            <span className="font-semibold text-gray-700">SEO Score:</span>
            <span className={`font-bold ${score >= 80 ? 'text-green-600' : score >= 60 ? 'text-yellow-600' : 'text-red-600'}`}>
              {Math.round(score)}/100
            </span>
          </div>
        </div>

        <div className="flex gap-2">
          <button 
            onClick={undo} 
            disabled={!canUndo}
            className="px-3 py-1.5 text-sm bg-gray-100 hover:bg-gray-200 disabled:opacity-50 rounded border border-gray-300"
          >
            Undo
          </button>
          <button 
            onClick={redo} 
            disabled={!canRedo}
            className="px-3 py-1.5 text-sm bg-gray-100 hover:bg-gray-200 disabled:opacity-50 rounded border border-gray-300"
          >
            Redo
          </button>
        </div>
      </div>

      {/* WORKSPACE AREA */}
      <div className="flex flex-col md:flex-row flex-1 min-h-0">
        
        {/* LEFT COLUMN: EDITORS */}
        <div className="flex-1 border-r border-gray-200 p-4 flex flex-col gap-6 overflow-y-auto">
          
          <div className="flex flex-col h-32">
            <div className="flex justify-between items-end mb-2">
              <label className="text-sm font-semibold text-gray-800">Optimized Title</label>
              <span className="text-xs text-gray-500">{state.title.length} chars</span>
            </div>
            <HighlightedTextarea 
              value={state.title} 
              onValueChange={(val) => handleChange('title', val)}
              rules={highlightRules}
              placeholder="Enter product title..."
            />
            <div className="text-xs text-gray-400 mt-1 truncate">Original: {initialState.title}</div>
          </div>

          <div className="flex flex-col h-64">
            <label className="text-sm font-semibold text-gray-800 mb-2">Optimized Description</label>
            <HighlightedTextarea 
              value={state.description} 
              onValueChange={(val) => handleChange('description', val)}
              rules={highlightRules}
              placeholder="Enter product description..."
            />
            <div className="text-xs text-gray-400 mt-1 truncate">Original: {initialState.description.substring(0, 100)}...</div>
          </div>

          <div className="flex flex-col h-32">
            <label className="text-sm font-semibold text-gray-800 mb-2">Targeted Keywords (Comma separated)</label>
            <HighlightedTextarea 
              value={state.keywords} 
              onValueChange={(val) => handleChange('keywords', val)}
              rules={highlightRules}
              placeholder="keyword 1, keyword 2..."
            />
          </div>
          
        </div>

        {/* RIGHT COLUMN: RECOMMENDATIONS & LEGEND */}
        <div className="w-full md:w-80 bg-white p-4 overflow-y-auto flex flex-col gap-6">
          
          <div>
            <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider mb-3">Highlight Legend</h3>
            <div className="flex flex-col gap-2 text-sm">
              <div className="flex items-center gap-2"><span className="w-4 h-4 rounded bg-green-200 border border-green-300"></span> Primary Keyword</div>
              <div className="flex items-center gap-2"><span className="w-4 h-4 rounded bg-blue-200 border border-blue-300"></span> Secondary Keyword</div>
              <div className="flex items-center gap-2"><span className="w-4 h-4 rounded bg-purple-200 border border-purple-300"></span> Long-Tail Keyword</div>
              <div className="flex items-center gap-2"><span className="w-4 h-4 rounded bg-red-300 border border-red-400"></span> Keyword Stuffing / Overused</div>
            </div>
          </div>

          <hr className="border-gray-200" />

          <div>
            <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider mb-3">Live Recommendations</h3>
            {recommendations.length === 0 ? (
              <p className="text-sm text-green-600 font-medium">Looks good! No major issues detected.</p>
            ) : (
              <div className="flex flex-col gap-3">
                {recommendations.map((rec, i) => (
                  <div key={i} className={`p-3 rounded border text-sm ${rec.priority === 'CRITICAL' ? 'bg-red-50 border-red-200 text-red-900' : rec.priority === 'HIGH' ? 'bg-orange-50 border-orange-200 text-orange-900' : 'bg-gray-50 border-gray-200 text-gray-800'}`}>
                    <div className="font-semibold mb-1">[{rec.priority}] {rec.issue}</div>
                    <div className="text-xs opacity-90">{rec.recommendedFix}</div>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>

      </div>
    </div>
  );
};
