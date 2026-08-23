import React, { useRef, TextareaHTMLAttributes } from 'react';
import DOMPurify from 'dompurify';

export interface HighlightRule {
  words: string[];
  colorClass: string;
}

interface HighlightedTextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  value: string;
  onValueChange: (val: string) => void;
  rules: HighlightRule[];
}

export const HighlightedTextarea: React.FC<HighlightedTextareaProps> = ({ 
  value, 
  onValueChange, 
  rules, 
  className = '', 
  ...props 
}) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  
  const handleScroll = () => {
    if (textareaRef.current && backdropRef.current) {
      backdropRef.current.scrollTop = textareaRef.current.scrollTop;
      backdropRef.current.scrollLeft = textareaRef.current.scrollLeft;
    }
  };
  const getHighlightedText = () => {
    let highlighted = value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/\n$/g, '\n\n'); // Fix last newline scrolling bug in some browsers

    if (rules && rules.length > 0) {
      // Create a massive regex OR combining all words, sorted by length descending so long-tails match first
      const allWords: { word: string, rule: HighlightRule }[] = [];
      rules.forEach(rule => {
        rule.words.forEach(w => allWords.push({ word: w.toLowerCase(), rule }));
      });
      
      allWords.sort((a, b) => b.word.length - a.word.length);
      
      if (allWords.length > 0) {
        const pattern = allWords.map(w => w.word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
        const regex = new RegExp(`\\b(${pattern})\\b`, 'gi');
        
        highlighted = highlighted.replace(regex, (match) => {
          const lowerMatch = match.toLowerCase();
          const ruleMatch = allWords.find(w => w.word === lowerMatch);
          if (ruleMatch) {
            return `<mark class="${ruleMatch.rule.colorClass} rounded px-0.5 text-transparent">${match}</mark>`;
          }
          return match;
        });
      }
    }
    
    // Rule 50: Security - Ensure sanitized HTML
    const cleanHtml = DOMPurify.sanitize(highlighted, { ALLOWED_TAGS: ['mark'], ALLOWED_ATTR: ['class'] });
    return { __html: cleanHtml };
  };

  return (
    <div className={`relative w-full h-full font-mono text-sm ${className}`}>
      <div 
        ref={backdropRef}
        className="absolute inset-0 z-0 w-full h-full p-3 whitespace-pre-wrap break-words overflow-auto bg-white pointer-events-none"
        dangerouslySetInnerHTML={getHighlightedText()}
      />
      <textarea
        ref={textareaRef}
        value={value}
        onChange={e => onValueChange(e.target.value)}
        onScroll={handleScroll}
        className="absolute inset-0 z-10 w-full h-full p-3 m-0 bg-transparent text-gray-900 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 outline-none resize-none overflow-auto whitespace-pre-wrap break-words caret-black"
        spellCheck={false}
        {...props}
      />
    </div>
  );
};
