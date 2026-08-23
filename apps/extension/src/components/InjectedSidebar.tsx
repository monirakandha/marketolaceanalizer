import React, { useEffect } from 'react';
import { useExtensionStore } from '../content-scripts/store';

export const InjectedSidebar: React.FC = () => {
    const { isOpen, setIsOpen, diagnostics, seoScore, loading } = useExtensionStore();

    if (!isOpen) {
        return (
            <div style={{
                position: 'fixed', right: '0', top: '20%', background: '#2563eb', color: 'white', padding: '10px',
                cursor: 'pointer', borderTopLeftRadius: '8px', borderBottomLeftRadius: '8px', zIndex: 999999
            }} onClick={() => setIsOpen(true)}>
                MarketRank
            </div>
        );
    }

    const missingAttributes = seoScore?.breakdown?.missingAttributes || [];
    const score = seoScore ? seoScore.score : '...';

    const handleViewInDashboard = async () => {
        if (!diagnostics?.listing) return;
        
        await browser.storage.local.set({ pending_import: diagnostics.listing });
        window.open('http://localhost:3000/', '_blank');
    };

    return (
        <div style={{
            position: 'fixed', right: '0', top: '10%', height: '80%', width: '350px', 
            background: 'white', borderLeft: '1px solid #ccc', boxShadow: '-2px 0 10px rgba(0,0,0,0.1)',
            zIndex: 999999, display: 'flex', flexDirection: 'column', fontFamily: 'sans-serif'
        }}>
            <div style={{ padding: '15px', background: '#f8fafc', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2 style={{ margin: 0, fontSize: '16px', color: '#1e40af' }}>MarketRank Analysis</h2>
                <button onClick={() => setIsOpen(false)} style={{ border: 'none', background: 'none', cursor: 'pointer', fontSize: '18px' }}>✕</button>
            </div>
            <div style={{ padding: '15px', flex: 1, overflowY: 'auto' }}>
                {loading ? (
                    <div style={{ textAlign: 'center', padding: '20px', color: '#64748b' }}>
                        Analyzing Listing...
                    </div>
                ) : (
                    <>
                        <div style={{ marginBottom: '15px' }}>
                            <strong style={{ display: 'block', fontSize: '12px', color: '#64748b' }}>Overall Score</strong>
                            <div style={{ fontSize: '24px', color: '#0f172a', fontWeight: 'bold' }}>{score} {seoScore && '/ 100'}</div>
                        </div>
                        
                        <div style={{ marginBottom: '15px' }}>
                            <strong style={{ display: 'block', fontSize: '12px', color: '#64748b', marginBottom: '5px' }}>Missing Attributes</strong>
                            {missingAttributes.length > 0 ? (
                                <ul style={{ margin: 0, paddingLeft: '20px', fontSize: '13px', color: '#b91c1c' }}>
                                    {missingAttributes.map((attr: string, idx: number) => (
                                        <li key={idx}>{attr}</li>
                                    ))}
                                </ul>
                            ) : (
                                <div style={{ fontSize: '13px', color: '#16a34a' }}>All critical attributes present</div>
                            )}
                        </div>

                        {seoScore?.weaknesses?.length > 0 && (
                            <div style={{ marginBottom: '15px' }}>
                                <strong style={{ display: 'block', fontSize: '12px', color: '#64748b', marginBottom: '5px' }}>Optimization Opportunities</strong>
                                <ul style={{ margin: 0, paddingLeft: '20px', fontSize: '13px', color: '#b45309' }}>
                                    {seoScore.weaknesses.map((w: any, idx: number) => (
                                        <li key={idx} style={{ marginBottom: '4px' }}>
                                            <strong>{w.field || w.category}</strong>: {w.issue || w.message}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}

                        {seoScore?.keywords?.length > 0 && (
                            <div style={{ marginBottom: '15px' }}>
                                <strong style={{ display: 'block', fontSize: '12px', color: '#64748b', marginBottom: '5px' }}>Top Keyword Insights</strong>
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                                    {seoScore.keywords.slice(0, 8).map((kw: any, idx: number) => (
                                        <span key={idx} style={{ 
                                            background: '#e0e7ff', color: '#3730a3', fontSize: '11px', 
                                            padding: '3px 8px', borderRadius: '12px', fontWeight: 'bold' 
                                        }}>
                                            {kw.keyword}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        )}
                        
                        <button 
                            onClick={handleViewInDashboard}
                            style={{ width: '100%', padding: '8px', background: '#2563eb', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', marginTop: '10px' }}
                        >
                            View in Dashboard
                        </button>
                    </>
                )}
            </div>
        </div>
    );
};
